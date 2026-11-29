
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using MurMur.API.Data;
using MurMur.API.Helpers;
using MurMur.API.Hubs;
using MurMur.API.Middleware;
using MurMur.API.Models;
using MurMur.API.Options;
using MurMur.API.Services;
using MurMur.API.Services.Interfaces;
using System.Text;
using System.Threading.RateLimiting;

var boXayDung = WebApplication.CreateBuilder(args);

// =============================================
// 1. OPTIONS
// =============================================

boXayDung.Services.Configure<CauHinhBrevo>(
    boXayDung.Configuration.GetSection("Brevo")
);

boXayDung.Services.Configure<CauHinhJwt>(
    boXayDung.Configuration.GetSection("Jwt")
);

boXayDung.Services.Configure<CauHinhOtp>(
    boXayDung.Configuration.GetSection("Otp")
);

boXayDung.Services.Configure<CauHinhSupabase>(
    boXayDung.Configuration.GetSection("Supabase")
);

var cauHinhSupabase = boXayDung.Configuration
    .GetSection("Supabase")
    .Get<CauHinhSupabase>()
    ?? throw new InvalidOperationException(
        "Thieu cau hinh Supabase."
    );
    
var thieuSupabase = new List<string>();

if (string.IsNullOrWhiteSpace(cauHinhSupabase.Url))
    thieuSupabase.Add("Supabase__Url");
if (string.IsNullOrWhiteSpace(cauHinhSupabase.ServiceRoleKey))
    thieuSupabase.Add("Supabase__ServiceRoleKey");
if (string.IsNullOrWhiteSpace(cauHinhSupabase.BucketName))
    thieuSupabase.Add("Supabase__BucketName");

if (thieuSupabase.Count > 0)
{
    throw new InvalidOperationException(
        "Cau hinh Supabase khong hop le. Thieu: "
        + string.Join(", ", thieuSupabase)
    );
}

// =============================================
// 2. KIEM TRA CAU HINH JWT
// =============================================

var cauHinhJwt = boXayDung.Configuration
    .GetSection("Jwt")
    .Get<CauHinhJwt>()
    ?? throw new InvalidOperationException(
        "Thieu cau hinh Jwt."
    );

if (string.IsNullOrWhiteSpace(cauHinhJwt.Secret) ||
    Encoding.UTF8.GetByteCount(cauHinhJwt.Secret) < 32)
{
    throw new InvalidOperationException(
        "Jwt:Secret phai co toi thieu 32 byte."
    );
}

if (string.IsNullOrWhiteSpace(cauHinhJwt.Issuer) ||
    string.IsNullOrWhiteSpace(cauHinhJwt.Audience) ||
    cauHinhJwt.ExpiryMinutes <= 0)
{
    throw new InvalidOperationException(
        "Cau hinh JWT khong hop le."
    );
}

// =============================================
// 3. KIEM TRA CAU HINH OTP
// =============================================

var khoaBiMatOtp = boXayDung.Configuration["Otp:Secret"];

if (string.IsNullOrWhiteSpace(khoaBiMatOtp) ||
    Encoding.UTF8.GetByteCount(khoaBiMatOtp) < 32)
{
    throw new InvalidOperationException(
        "Otp:Secret phai co toi thieu 32 byte."
    );
}

if (khoaBiMatOtp == cauHinhJwt.Secret)
{
    throw new InvalidOperationException(
        "Otp:Secret va Jwt:Secret phai khac nhau."
    );
}

// =============================================
// 4. KIEM TRA BREVO
// =============================================

var khoaApiBrevo = boXayDung.Configuration["Brevo:ApiKey"];
var emailGuiBrevo = boXayDung.Configuration["Brevo:SenderEmail"];

if (string.IsNullOrWhiteSpace(khoaApiBrevo) ||
    string.IsNullOrWhiteSpace(emailGuiBrevo))
{
    throw new InvalidOperationException(
        "Thieu cau hinh Brevo."
    );
}

// =============================================
// 5. DATABASE - POSTGRESQL
// =============================================

var chuoiKetNoi = boXayDung.Configuration
    .GetConnectionString("KetNoiPostgreSQL");

if (string.IsNullOrWhiteSpace(chuoiKetNoi))
{
    throw new InvalidOperationException(
        "Chua cau hinh KetNoiPostgreSQL."
    );
}

boXayDung.Services.AddDbContext<AppDbContext>(
    tuyChon =>
    {
        tuyChon.UseNpgsql(chuoiKetNoi);
    }
);

// =============================================
// 6. HTTP CLIENT - BREVO
// =============================================

boXayDung.Services.AddHttpClient<
    IDichVuGuiEmail,
    DichVuBrevoEmail
>(
    cauHinh =>
    {
        cauHinh.Timeout = TimeSpan.FromSeconds(20);
    }
);

// =============================================
// 7. DEPENDENCY INJECTION
// =============================================

// Ma hoa va kiem tra mat khau.
boXayDung.Services.AddScoped<IPasswordHasher<NguoiDung>, PasswordHasher<NguoiDung>>();

// Authentication Services.
boXayDung.Services.AddScoped<IDichVuToken, DichVuToken>();

boXayDung.Services.AddScoped<IDichVuXacThuc, DichVuXacThuc>();

boXayDung.Services.AddHttpClient<IDichVuLuuTru, DichVuSupabaseStorage>(cauHinh =>
{
    cauHinh.Timeout = TimeSpan.FromSeconds(60);
});

boXayDung.Services.AddScoped<IDichVuNguoiDung, DichVuNguoiDung>();

boXayDung.Services.AddScoped<IDichVuBaiViet, DichVuBaiViet>();

boXayDung.Services.AddScoped<IDichVuTuongTacBaiViet, DichVuTuongTacBaiViet>();

boXayDung.Services.AddScoped<IDichVuTheoDoi, DichVuTheoDoi>();

boXayDung.Services.AddScoped<IDichVuCuocTroChuyen, DichVuCuocTroChuyen>();

boXayDung.Services.AddScoped<IDichVuThongBao, DichVuThongBao>();

boXayDung.Services.AddScoped<IDichVuTinNhan, DichVuTinNhan>();

boXayDung.Services.AddSignalR();

boXayDung.Services.AddProblemDetails();

// SignalR cần biết chính xác ma_nguoi_dung trong JWT để gửi event
// đến tất cả kết nối của cùng một tài khoản.
boXayDung.Services.AddSingleton<IUserIdProvider, MaNguoiDungSignalRUserIdProvider>();

// Bộ quản lý kết nối hiện có của Phase 9.4 (trạng thái online/offline).
boXayDung.Services.AddSingleton<IQuanLyKetNoiSignalR, QuanLyKetNoiSignalR>();


// =============================================
// 8. JWT AUTHENTICATION
// =============================================
// 1. Khởi tạo khóa bí mật JWT
var khoaKyJwt = new SymmetricSecurityKey(
    Encoding.UTF8.GetBytes(cauHinhJwt.Secret)
);

boXayDung.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(cauHinh =>
    {
        cauHinh.MapInboundClaims = false;

        cauHinh.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = cauHinhJwt.Issuer,

            ValidateAudience = true,
            ValidAudience = cauHinhJwt.Audience,

            ValidateIssuerSigningKey = true,
            IssuerSigningKey = khoaKyJwt,

            ValidateLifetime = true,
            RequireExpirationTime = true,
            RequireSignedTokens = true,

            ClockSkew = TimeSpan.FromSeconds(30),

            NameClaimType = "ten_dang_nhap",
            RoleClaimType = "vai_tro"
        };

        cauHinh.Events ??= new JwtBearerEvents();

        var xuLyNhanTokenCu = cauHinh.Events.OnMessageReceived;

        cauHinh.Events.OnMessageReceived = async context =>
        {
            if (xuLyNhanTokenCu != null)
            {
                await xuLyNhanTokenCu(context);
            }

            if (!string.IsNullOrEmpty(context.Token))
            {
                return;
            }

            string accessToken = context.Request.Query["access_token"].ToString();
            var duongDan = context.HttpContext.Request.Path;

            if (!string.IsNullOrEmpty(accessToken) &&
                duongDan.StartsWithSegments("/hubs/chat"))
            {
                context.Token = accessToken;
            }
        };
    });

boXayDung.Services.AddAuthorization();

// =============================================
// 9. RATE LIMITING
// =============================================

boXayDung.Services.AddRateLimiter(
    cauHinh =>
    {
        cauHinh.RejectionStatusCode =
            StatusCodes.Status429TooManyRequests;

        cauHinh.AddPolicy(
            "OtpGui",
            nguCanh =>
            {
                var diaChiIp =
                    nguCanh.Connection.RemoteIpAddress?.ToString()
                    ?? "khong_xac_dinh";

                return RateLimitPartition.GetFixedWindowLimiter(
                    diaChiIp,
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 5,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0,
                        AutoReplenishment = true
                    }
                );
            }
        );

        cauHinh.AddPolicy(
            "OtpXacThuc",
            nguCanh =>
            {
                var diaChiIp =
                    nguCanh.Connection.RemoteIpAddress?.ToString()
                    ?? "khong_xac_dinh";

                return RateLimitPartition.GetFixedWindowLimiter(
                    diaChiIp,
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 10,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0,
                        AutoReplenishment = true
                    }
                );
            }
        );

        // Dang nhap bang email va mat khau.
        cauHinh.AddPolicy(
            "DangNhap",
            nguCanh =>
            {
                var diaChiIp =
                    nguCanh.Connection.RemoteIpAddress?.ToString()
                    ?? "khong_xac_dinh";

                return RateLimitPartition.GetFixedWindowLimiter(
                    diaChiIp,
                    _ => new FixedWindowRateLimiterOptions
                    {
                        PermitLimit = 5,
                        Window = TimeSpan.FromMinutes(1),
                        QueueLimit = 0,
                        AutoReplenishment = true
                    }
                );
            }
        );

        cauHinh.OnRejected = async (
            nguCanh,
            huyToken
        ) =>
        {
            nguCanh.HttpContext.Response.ContentType =
                "application/json; charset=utf-8";

            await nguCanh.HttpContext.Response.WriteAsJsonAsync(
                new
                {
                    thanh_cong = false,
                    ma_loi = "QUA_GIOI_HAN",
                    thong_bao =
                        "Ban da thuc hien qua nhieu yeu cau. Vui long thu lai sau."
                },
                cancellationToken: huyToken
            );
        };
    }
);

// =============================================
// 10. CONTROLLERS
// =============================================

boXayDung.Services.AddControllers();

boXayDung.Services.AddEndpointsApiExplorer();

// =============================================
// 11. SWAGGER + JWT AUTHORIZE
// =============================================

boXayDung.Services.AddSwaggerGen(
    cauHinh =>
    {
        cauHinh.SwaggerDoc(
            "v1",
            new OpenApiInfo
            {
                Title = "MurMur API",
                Version = "v1",
                Description = "API he thong mang xa hoi MurMur"
            }
        );

        cauHinh.AddSecurityDefinition(
            "Bearer",
            new OpenApiSecurityScheme
            {
                Name = "Authorization",
                In = ParameterLocation.Header,
                Type = SecuritySchemeType.Http,
                Scheme = "bearer",
                BearerFormat = "JWT",
                Description =
                    "Nhap JWT Access Token de xac thuc."
            }
        );

        cauHinh.OperationFilter<YeuCauJwtOperationFilter>();
    }
);

// =============================================
// 12. CORS
// =============================================

var danhSachNguonFrontend = (
    boXayDung.Configuration[
        "UngDung:DanhSachNguonFrontend"
    ] ?? "http://localhost:5173"
).Split(
    ',',
    StringSplitOptions.RemoveEmptyEntries |
    StringSplitOptions.TrimEntries
);

boXayDung.Services.AddCors(
    tuyChon =>
    {
        tuyChon.AddPolicy(
            "MurMurFrontend",
            chinhSach =>
            {
                chinhSach
                    .WithOrigins(danhSachNguonFrontend)
                    .AllowAnyHeader()
                    .AllowAnyMethod()
                    .AllowCredentials();
            }
        );
    }
);

// =============================================
// 13. BUILD APPLICATION
// =============================================

var ungDung = boXayDung.Build();

ungDung.UseMiddleware<XuLyLoiMiddleware>();

ungDung.UseStatusCodePages();

// =============================================
// 14. MIDDLEWARE
// =============================================

if (ungDung.Environment.IsDevelopment())
{
    ungDung.UseSwagger();
    ungDung.UseSwaggerUI();
}

ungDung.UseHttpsRedirection();

ungDung.UseRouting();

ungDung.UseCors("MurMurFrontend");

ungDung.UseRateLimiter();

ungDung.UseAuthentication();

ungDung.UseAuthorization();

ungDung.MapControllers();

ungDung.MapHub<ChatHub>("/hubs/chat").RequireAuthorization();
// =============================================
// 15. HEALTH CHECK
// =============================================

ungDung.MapGet(
    "/health",
    () =>
    {
        return Results.Ok(
            new
            {
                ung_dung = "MurMur",
                trang_thai = "hoat_dong"
            }
        );
    }
);

// =============================================
// 16. READINESS CHECK
// =============================================

ungDung.MapGet(
    "/ready",
    async (
        AppDbContext coSoDuLieu,
        CancellationToken huyToken
    ) =>
    {
        try
        {
            var ketNoiThanhCong =
                await coSoDuLieu.Database.CanConnectAsync(
                    huyToken
                );

            if (!ketNoiThanhCong)
            {
                return Results.Problem(
                    title: "Database khong kha dung.",
                    statusCode: StatusCodes.Status503ServiceUnavailable
                );
            }

            return Results.Ok(
                new
                {
                    ung_dung = "MurMur",
                    trang_thai = "san_sang",
                    co_so_du_lieu = "ket_noi_thanh_cong"
                }
            );
        }
        catch
        {
            return Results.Problem(
                title: "Khong the ket noi PostgreSQL.",
                statusCode: StatusCodes.Status503ServiceUnavailable
            );
        }
    }
);

// =============================================
// 17. RUN
// =============================================

ungDung.Run();

// SignalR UserIdentifier được lấy từ JWT claim ma_nguoi_dung.
// JWT của MurMur cũng có claim sub làm phương án dự phòng.
public sealed class MaNguoiDungSignalRUserIdProvider : IUserIdProvider
{
    public string? GetUserId(HubConnectionContext connection)
    {
        return connection.User?.FindFirst("ma_nguoi_dung")?.Value
            ?? connection.User?.FindFirst("sub")?.Value;
    }
}
