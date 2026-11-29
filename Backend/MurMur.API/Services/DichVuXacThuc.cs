
using System.Data;
using System.Security.Cryptography;
using System.Text;

using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

using MurMur.API.Data;
using MurMur.API.DTOs.XacThuc;
using MurMur.API.Helpers;
using MurMur.API.Models;
using MurMur.API.Options;
using MurMur.API.Services.Interfaces;

using Npgsql;

namespace MurMur.API.Services;

public class DichVuXacThuc : IDichVuXacThuc
{
    private const string MucDichDangKy = "dang_ky";

    private readonly AppDbContext _coSoDuLieu;
    private readonly IDichVuGuiEmail _dichVuGuiEmail;
    private readonly IDichVuToken _dichVuToken;
    private readonly IPasswordHasher<NguoiDung> _boMaHoaMatKhau;
    private readonly CauHinhOtp _cauHinhOtp;
    private readonly ILogger<DichVuXacThuc> _boGhiLog;

    public DichVuXacThuc(
        AppDbContext coSoDuLieu,
        IDichVuGuiEmail dichVuGuiEmail,
        IDichVuToken dichVuToken,
        IPasswordHasher<NguoiDung> boMaHoaMatKhau,
        IOptions<CauHinhOtp> cauHinhOtp,
        ILogger<DichVuXacThuc> boGhiLog)
    {
        _coSoDuLieu = coSoDuLieu;
        _dichVuGuiEmail = dichVuGuiEmail;
        _dichVuToken = dichVuToken;
        _boMaHoaMatKhau = boMaHoaMatKhau;
        _cauHinhOtp = cauHinhOtp.Value;
        _boGhiLog = boGhiLog;

        // Kiem tra secret OTP.
        if (string.IsNullOrWhiteSpace(_cauHinhOtp.Secret) ||
            Encoding.UTF8.GetByteCount(_cauHinhOtp.Secret) < 32)
        {
            throw new InvalidOperationException(
                "Otp:Secret phai co toi thieu 32 byte."
            );
        }

        if (_cauHinhOtp.SoLanNhapToiDa < 1 ||
            _cauHinhOtp.SoLanNhapToiDa > 10)
        {
            throw new InvalidOperationException(
                "Otp:SoLanNhapToiDa phai tu 1 den 10."
            );
        }

        if (_cauHinhOtp.ThoiGianHetHanPhut <= 0 ||
            _cauHinhOtp.ThoiGianGuiLaiGiay <= 0 ||
            _cauHinhOtp.SoLanGuiToiDaTrongGio <= 0 ||
            _cauHinhOtp.SoLanGuiToiDaTheoIpTrongGio <= 0)
        {
            throw new InvalidOperationException(
                "Cau hinh OTP khong hop le."
            );
        }
    }

    // =====================================================
    // 1. GUI OTP DANG KY
    // =====================================================

    public async Task<KetQuaGuiOtpDTO> GuiOtpDangKyAsync(
        DangKyOtpDTO duLieu,
        string? diaChiIp,
        CancellationToken huyBo = default)
    {
        var email = ChuanHoaEmail(duLieu.DiaChiEmail);

        var tenDangNhap = duLieu.TenDangNhap
            .Trim()
            .ToLowerInvariant();

        var hoTen = duLieu.HoTen.Trim();

        var thoiDiemHienTai = DateTime.UtcNow;

        PhienXacThucOtp phienOtp;
        string maOtpTam;

        try
        {
            await using var giaoDich = await _coSoDuLieu.Database
                .BeginTransactionAsync(
                    IsolationLevel.ReadCommitted,
                    huyBo
                );

            // Tim tai khoan theo email.
            var nguoiDung = await _coSoDuLieu.NguoiDungs
                .SingleOrDefaultAsync(
                    x => x.DiaChiEmail == email,
                    huyBo
                );

            // Email da duoc xac thuc thi khong cho dang ky lai.
            if (nguoiDung != null &&
                nguoiDung.ThoiDiemXacThucEmail.HasValue)
            {
                throw new NgoaiLeNghiepVu(
                    StatusCodes.Status409Conflict,
                    "Email nay da duoc dang ky va xac thuc."
                );
            }

            // Kiem tra username co bi tai khoan khac su dung khong.
            var tenDaTonTai = await _coSoDuLieu.NguoiDungs
                .AnyAsync(
                    x => x.TenDangNhap == tenDangNhap &&
                         (nguoiDung == null ||
                          x.MaNguoiDung != nguoiDung.MaNguoiDung),
                    huyBo
                );

            if (tenDaTonTai)
            {
                throw new NgoaiLeNghiepVu(
                    StatusCodes.Status409Conflict,
                    "Ten dang nhap da duoc su dung."
                );
            }

            // Neu chua co tai khoan thi tao moi.
            if (nguoiDung == null)
            {
                nguoiDung = new NguoiDung
                {
                    MaNguoiDung = Guid.NewGuid(),
                    TenDangNhap = tenDangNhap,
                    DiaChiEmail = email,
                    HoTen = hoTen,

                    VaiTro = "nguoi_dung",

                    // Tai khoan chua xac thuc email.
                    DangHoatDong = false,
                    ThoiDiemXacThucEmail = null,

                    NgayTao = thoiDiemHienTai,
                    NgayCapNhat = thoiDiemHienTai
                };

                _coSoDuLieu.NguoiDungs.Add(nguoiDung);
            }
            else
            {
                // Cap nhat tai khoan dang ky chua hoan tat.
                nguoiDung.TenDangNhap = tenDangNhap;
                nguoiDung.HoTen = hoTen;
                nguoiDung.DangHoatDong = false;
                nguoiDung.NgayCapNhat = thoiDiemHienTai;
            }

            // Hash mat khau truoc khi luu.
            nguoiDung.MatKhauDaBam =
                _boMaHoaMatKhau.HashPassword(
                    nguoiDung,
                    duLieu.MatKhau
                );

            // Tao phien OTP dang ky.
            var ketQuaTaoOtp =
                await TaoPhienOtpTrongGiaoDichAsync(
                    email,
                    diaChiIp,
                    thoiDiemHienTai,
                    huyBo
                );

            phienOtp = ketQuaTaoOtp.Phien;
            maOtpTam = ketQuaTaoOtp.MaOtp;

            await _coSoDuLieu.SaveChangesAsync(huyBo);

            await giaoDich.CommitAsync(huyBo);
        }
        catch (DbUpdateException loi)
            when (LaLoiTrungDuLieu(loi))
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status409Conflict,
                "Email hoac ten dang nhap da duoc su dung."
            );
        }

        // Chi gui email sau khi transaction da commit.
        await GuiEmailSauKhiTaoPhienAsync(
            phienOtp.MaPhienOtp,
            email,
            maOtpTam,
            huyBo
        );

        return new KetQuaGuiOtpDTO
        {
            ThongBao =
                "Ma xac thuc da duoc gui. Vui long kiem tra email.",

            ThoiGianChoGuiLaiGiay =
                _cauHinhOtp.ThoiGianGuiLaiGiay
        };
    }

    // =====================================================
    // 2. XAC THUC OTP DANG KY
    // =====================================================

    public async Task<KetQuaDangNhapDTO> XacThucOtpDangKyAsync(
        XacThucOtpDTO duLieu,
        CancellationToken huyBo = default)
    {
        var email = ChuanHoaEmail(duLieu.DiaChiEmail);
        var maOtpNhap = duLieu.MaOtp.Trim();

        var thoiDiemHienTai = DateTime.UtcNow;

        await using var giaoDich = await _coSoDuLieu.Database
            .BeginTransactionAsync(
                IsolationLevel.ReadCommitted,
                huyBo
            );

        // Tim phien OTP dang ky chua su dung.
        var phienOtp = await _coSoDuLieu.PhienXacThucOtps
            .AsNoTracking()
            .SingleOrDefaultAsync(
                x => x.DiaChiEmail == email &&
                     x.MucDich == MucDichDangKy &&
                     x.ThoiDiemDaSuDung == null,
                huyBo
            );

        if (phienOtp == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Ma OTP khong hop le hoac da duoc su dung."
            );
        }

        // Kiem tra han su dung.
        if (phienOtp.ThoiDiemHetHan <= thoiDiemHienTai)
        {
            await VoHieuHoaOtpTrongGiaoDichAsync(
                phienOtp.MaPhienOtp,
                thoiDiemHienTai,
                huyBo
            );

            await giaoDich.CommitAsync(huyBo);

            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Ma OTP da het han. Vui long gui ma moi."
            );
        }

        // Kiem tra so lan nhap sai.
        if (phienOtp.SoLanNhapSai >= phienOtp.SoLanNhapToiDa)
        {
            await VoHieuHoaOtpTrongGiaoDichAsync(
                phienOtp.MaPhienOtp,
                thoiDiemHienTai,
                huyBo
            );

            await giaoDich.CommitAsync(huyBo);

            throw new NgoaiLeNghiepVu(
                StatusCodes.Status429TooManyRequests,
                "Ban da nhap sai OTP qua so lan cho phep."
            );
        }

        // Kiem tra ma OTP.
        var maOtpHopLe = KiemTraOtp(
            email,
            phienOtp.MaPhienOtp,
            maOtpNhap,
            phienOtp.MaOtpDaBam
        );

        if (!maOtpHopLe)
        {
            // Tang so lan nhap sai bang SQL tham so hoa.
            await _coSoDuLieu.Database
                .ExecuteSqlInterpolatedAsync($"""
                    UPDATE phien_xac_thuc_otp
                    SET
                        so_lan_nhap_sai = so_lan_nhap_sai + 1,
                        thoi_diem_da_su_dung = CASE
                            WHEN so_lan_nhap_sai + 1 >= so_lan_nhap_toi_da
                                THEN {thoiDiemHienTai}
                            ELSE thoi_diem_da_su_dung
                        END
                    WHERE ma_phien_otp = {phienOtp.MaPhienOtp}
                      AND thoi_diem_da_su_dung IS NULL
                      AND so_lan_nhap_sai < so_lan_nhap_toi_da;
                    """, huyBo);

            await giaoDich.CommitAsync(huyBo);

            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Ma OTP khong chinh xac."
            );
        }

        // Danh dau OTP da su dung.
        // Chi request dau tien cap nhat duoc dong nay.
        var soDongCapNhat =
            await _coSoDuLieu.PhienXacThucOtps
                .Where(x =>
                    x.MaPhienOtp == phienOtp.MaPhienOtp &&
                    x.ThoiDiemDaSuDung == null &&
                    x.ThoiDiemHetHan > thoiDiemHienTai &&
                    x.SoLanNhapSai < x.SoLanNhapToiDa
                )
                .ExecuteUpdateAsync(
                    cauHinh => cauHinh
                        .SetProperty(
                            x => x.ThoiDiemDaSuDung,
                            thoiDiemHienTai
                        ),
                    huyBo
                );

        if (soDongCapNhat != 1)
        {
            await giaoDich.RollbackAsync(huyBo);

            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Ma OTP khong hop le hoac da duoc su dung."
            );
        }

        // Tim tai khoan.
        var nguoiDung = await _coSoDuLieu.NguoiDungs
            .SingleOrDefaultAsync(
                x => x.DiaChiEmail == email,
                huyBo
            );

        if (nguoiDung == null)
        {
            await giaoDich.RollbackAsync(huyBo);

            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Khong tim thay tai khoan."
            );
        }

        // Tai khoan da duoc xac thuc truoc do.
        if (nguoiDung.ThoiDiemXacThucEmail.HasValue)
        {
            await giaoDich.RollbackAsync(huyBo);

            throw new NgoaiLeNghiepVu(
                StatusCodes.Status409Conflict,
                "Tai khoan da duoc xac thuc."
            );
        }

        // Kich hoat tai khoan.
        nguoiDung.ThoiDiemXacThucEmail = thoiDiemHienTai;
        nguoiDung.DangHoatDong = true;

        nguoiDung.ThoiDiemTruyCapCuoi = thoiDiemHienTai;
        nguoiDung.NgayCapNhat = thoiDiemHienTai;

        await _coSoDuLieu.SaveChangesAsync(huyBo);

        await giaoDich.CommitAsync(huyBo);

        // Cap JWT sau khi transaction thanh cong.
        return _dichVuToken.TaoToken(nguoiDung);
    }

    // =====================================================
    // 3. DANG NHAP BANG EMAIL VA MAT KHAU
    // =====================================================

    public async Task<KetQuaDangNhapDTO> DangNhapAsync(
        DangNhapDTO duLieu,
        CancellationToken huyBo = default)
    {
        var email = ChuanHoaEmail(duLieu.DiaChiEmail);

        var nguoiDung = await _coSoDuLieu.NguoiDungs
            .SingleOrDefaultAsync(
                x => x.DiaChiEmail == email,
                huyBo
            );

        // Khong tiet lo email co ton tai hay khong.
        if (nguoiDung == null ||
            !nguoiDung.DangHoatDong ||
            !nguoiDung.ThoiDiemXacThucEmail.HasValue ||
            string.IsNullOrWhiteSpace(nguoiDung.MatKhauDaBam))
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status401Unauthorized,
                "Email hoac mat khau khong chinh xac."
            );
        }

        // Kiem tra mat khau.
        var ketQuaKiemTra =
            _boMaHoaMatKhau.VerifyHashedPassword(
                nguoiDung,
                nguoiDung.MatKhauDaBam,
                duLieu.MatKhau
            );

        if (ketQuaKiemTra == PasswordVerificationResult.Failed)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status401Unauthorized,
                "Email hoac mat khau khong chinh xac."
            );
        }

        var thoiDiemHienTai = DateTime.UtcNow;

        // Tu dong cap nhat hash neu thuat toan hash can nang cap.
        if (ketQuaKiemTra ==
            PasswordVerificationResult.SuccessRehashNeeded)
        {
            nguoiDung.MatKhauDaBam =
                _boMaHoaMatKhau.HashPassword(
                    nguoiDung,
                    duLieu.MatKhau
                );
        }

        nguoiDung.ThoiDiemTruyCapCuoi = thoiDiemHienTai;
        nguoiDung.NgayCapNhat = thoiDiemHienTai;

        await _coSoDuLieu.SaveChangesAsync(huyBo);

        return _dichVuToken.TaoToken(nguoiDung);
    }

    // =====================================================
    // 4. TAO PHIEN OTP
    // =====================================================

    private async Task<(PhienXacThucOtp Phien, string MaOtp)>
        TaoPhienOtpTrongGiaoDichAsync(
            string email,
            string? diaChiIp,
            DateTime thoiDiemHienTai,
            CancellationToken huyBo)
    {
        var phienGanNhat = await _coSoDuLieu.PhienXacThucOtps
            .AsNoTracking()
            .Where(x =>
                x.DiaChiEmail == email &&
                x.MucDich == MucDichDangKy
            )
            .OrderByDescending(x => x.NgayTao)
            .FirstOrDefaultAsync(huyBo);

        // Gioi han gui lai OTP.
        if (phienGanNhat != null &&
            phienGanNhat.ThoiDiemDuocGuiLai > thoiDiemHienTai)
        {
            var soGiayConLai = (int)Math.Ceiling(
                (
                    phienGanNhat.ThoiDiemDuocGuiLai -
                    thoiDiemHienTai
                ).TotalSeconds
            );

            throw new NgoaiLeNghiepVu(
                StatusCodes.Status429TooManyRequests,
                $"Vui long cho {soGiayConLai} giay truoc khi gui lai OTP."
            );
        }

        var mocMotGioTruoc =
            thoiDiemHienTai.AddHours(-1);

        // Gioi han theo email.
        var soLanGuiTrongGio =
            await _coSoDuLieu.PhienXacThucOtps
                .CountAsync(
                    x => x.DiaChiEmail == email &&
                         x.MucDich == MucDichDangKy &&
                         x.NgayTao >= mocMotGioTruoc,
                    huyBo
                );

        if (soLanGuiTrongGio >=
            _cauHinhOtp.SoLanGuiToiDaTrongGio)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status429TooManyRequests,
                "Ban da gui qua nhieu OTP cho email nay."
            );
        }

        // Bam IP de gioi han gui OTP theo IP.
        var maIpDaBam = string.IsNullOrWhiteSpace(diaChiIp)
            ? null
            : BamDuLieu("ip|" + diaChiIp);

        if (maIpDaBam != null)
        {
            var soLanGuiTheoIp =
                await _coSoDuLieu.PhienXacThucOtps
                    .CountAsync(
                        x => x.MaIpYeuCauDaBam == maIpDaBam &&
                             x.NgayTao >= mocMotGioTruoc,
                        huyBo
                    );

            if (soLanGuiTheoIp >=
                _cauHinhOtp.SoLanGuiToiDaTheoIpTrongGio)
            {
                throw new NgoaiLeNghiepVu(
                    StatusCodes.Status429TooManyRequests,
                    "Dia chi IP da gui qua nhieu OTP."
                );
            }
        }

        // Vo hieu hoa cac OTP cu chua su dung.
        await _coSoDuLieu.PhienXacThucOtps
            .Where(x =>
                x.DiaChiEmail == email &&
                x.MucDich == MucDichDangKy &&
                x.ThoiDiemDaSuDung == null
            )
            .ExecuteUpdateAsync(
                cauHinh => cauHinh
                    .SetProperty(
                        x => x.ThoiDiemDaSuDung,
                        thoiDiemHienTai
                    ),
                huyBo
            );

        // Tao OTP moi.
        var maPhien = Guid.NewGuid();

        var maOtp = TaoMaOtp();

        var maOtpDaBam = BamOtp(
            email,
            maPhien,
            maOtp
        );

        var phienOtp = new PhienXacThucOtp
        {
            MaPhienOtp = maPhien,
            DiaChiEmail = email,
            MucDich = MucDichDangKy,

            MaOtpDaBam = maOtpDaBam,

            ThoiDiemHetHan = thoiDiemHienTai.AddMinutes(
                _cauHinhOtp.ThoiGianHetHanPhut
            ),

            SoLanNhapSai = 0,

            SoLanNhapToiDa = (short)
                _cauHinhOtp.SoLanNhapToiDa,

            ThoiDiemDuocGuiLai = thoiDiemHienTai.AddSeconds(
                _cauHinhOtp.ThoiGianGuiLaiGiay
            ),

            ThoiDiemDaSuDung = null,

            MaIpYeuCauDaBam = maIpDaBam,

            NgayTao = thoiDiemHienTai
        };

        _coSoDuLieu.PhienXacThucOtps.Add(phienOtp);

        return (phienOtp, maOtp);
    }

    // =====================================================
    // 5. GUI EMAIL OTP
    // =====================================================

    private async Task GuiEmailSauKhiTaoPhienAsync(
        Guid maPhienOtp,
        string email,
        string maOtp,
        CancellationToken huyBo)
    {
        try
        {
            await _dichVuGuiEmail.GuiOtpAsync(
                email,
                maOtp,
                huyBo
            );
        }
        catch (Exception loi)
        {
            _boGhiLog.LogError(
                "Khong gui duoc email OTP. Loai loi: {LoaiLoi}",
                loi.GetType().Name
            );

            // Huy OTP neu gui email that bai.
            await _coSoDuLieu.PhienXacThucOtps
                .Where(x =>
                    x.MaPhienOtp == maPhienOtp &&
                    x.ThoiDiemDaSuDung == null
                )
                .ExecuteUpdateAsync(
                    cauHinh => cauHinh
                        .SetProperty(
                            x => x.ThoiDiemDaSuDung,
                            DateTime.UtcNow
                        ),
                    CancellationToken.None
                );

            throw new NgoaiLeNghiepVu(
                StatusCodes.Status503ServiceUnavailable,
                "Khong the gui email xac thuc. Vui long thu lai sau."
            );
        }
    }

    // =====================================================
    // 6. VO HIEU HOA OTP
    // =====================================================

    private async Task VoHieuHoaOtpTrongGiaoDichAsync(
        Guid maPhienOtp,
        DateTime thoiDiemHienTai,
        CancellationToken huyBo)
    {
        await _coSoDuLieu.PhienXacThucOtps
            .Where(x =>
                x.MaPhienOtp == maPhienOtp &&
                x.ThoiDiemDaSuDung == null
            )
            .ExecuteUpdateAsync(
                cauHinh => cauHinh
                    .SetProperty(
                        x => x.ThoiDiemDaSuDung,
                        thoiDiemHienTai
                    ),
                huyBo
            );
    }

    // =====================================================
    // 7. TAO VA BAM OTP
    // =====================================================

    private static string TaoMaOtp()
    {
        var soNgauNhien =
            RandomNumberGenerator.GetInt32(0, 1_000_000);

        return soNgauNhien.ToString("D6");
    }

    private string BamOtp(
        string email,
        Guid maPhienOtp,
        string maOtp)
    {
        var duLieu =
            $"otp|{email}|{MucDichDangKy}|{maPhienOtp:N}|{maOtp}";

        return BamDuLieu(duLieu);
    }

    private string BamDuLieu(string duLieu)
    {
        var khoa = Encoding.UTF8.GetBytes(
            _cauHinhOtp.Secret
        );

        var noiDung = Encoding.UTF8.GetBytes(duLieu);

        using var hmac = new HMACSHA256(khoa);

        var ketQua = hmac.ComputeHash(noiDung);

        return Convert.ToBase64String(ketQua);
    }

    private bool KiemTraOtp(
        string email,
        Guid maPhienOtp,
        string maOtpNhap,
        string maOtpDaBam)
    {
        byte[] maDaBamTrongDb;

        try
        {
            maDaBamTrongDb =
                Convert.FromBase64String(maOtpDaBam);
        }
        catch (FormatException)
        {
            return false;
        }

        var maNhapDaBam = Convert.FromBase64String(
            BamOtp(email, maPhienOtp, maOtpNhap)
        );

        return CryptographicOperations.FixedTimeEquals(
            maNhapDaBam,
            maDaBamTrongDb
        );
    }

    // =====================================================
    // 8. HAM HO TRO
    // =====================================================

    private static string ChuanHoaEmail(string diaChiEmail)
    {
        return diaChiEmail.Trim().ToLowerInvariant();
    }

    private static bool LaLoiTrungDuLieu(DbUpdateException loi)
    {
        return loi.InnerException is PostgresException loiPostgres &&
               loiPostgres.SqlState ==
               PostgresErrorCodes.UniqueViolation;
    }
}
