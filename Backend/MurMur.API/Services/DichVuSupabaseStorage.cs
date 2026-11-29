using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Options;
using MurMur.API.Helpers;
using MurMur.API.Models;
using MurMur.API.Options;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Services;

public class DichVuSupabaseStorage : IDichVuLuuTru
{
    private const long KichThuocToiDa = 5 * 1024 * 1024;

    private readonly HttpClient _httpClient;
    private readonly CauHinhSupabase _cauHinh;
    private readonly ILogger<DichVuSupabaseStorage> _boGhiLog;

    public DichVuSupabaseStorage(
        HttpClient httpClient,
        IOptions<CauHinhSupabase> cauHinh,
        ILogger<DichVuSupabaseStorage> boGhiLog)
    {
        _httpClient = httpClient;
        _cauHinh = cauHinh.Value;
        _boGhiLog = boGhiLog;

        if (!Uri.TryCreate(_cauHinh.Url, UriKind.Absolute, out var diaChi) ||
            diaChi.Scheme != Uri.UriSchemeHttps)
        {
            throw new InvalidOperationException(
                "Supabase:Url phải là một HTTPS URL hợp lệ.");
        }

        if (string.IsNullOrWhiteSpace(_cauHinh.ServiceRoleKey) ||
            string.IsNullOrWhiteSpace(_cauHinh.BucketName))
        {
            throw new InvalidOperationException(
                "Thiếu Supabase:ServiceRoleKey hoặc Supabase:BucketName.");
        }
    }

    public async Task<ThongTinTepLuuTru> TaiAnhLenAsync(
        string thuMuc,
        Guid maNguoiDung,
        IFormFile tep,
        CancellationToken huyBo = default)
    {
        if (tep == null || tep.Length <= 0)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Vui lòng chọn hình ảnh hợp lệ.");
        }

        if (tep.Length > KichThuocToiDa)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Dung lượng ảnh tối đa là 5 MB.");
        }

        // Đọc file vào bộ nhớ vì file đã được giới hạn tối đa 5 MB.
        await using var luong = new MemoryStream();
        await tep.CopyToAsync(luong, huyBo);
        var duLieuAnh = luong.ToArray();

        var (loaiNoiDung, duoiFile) = XacDinhDinhDangAnh(duLieuAnh);

        var tenFile = Guid.NewGuid().ToString("N") + duoiFile;
        var duongDan = $"{thuMuc}/{maNguoiDung:D}/{tenFile}";

        var diaChiTaiLen = TaoDiaChiObject(duongDan);

        using var yeuCau = new HttpRequestMessage(
            HttpMethod.Post,
            diaChiTaiLen);

        GanHeaderXacThuc(yeuCau);
        yeuCau.Headers.TryAddWithoutValidation("x-upsert", "false");

        yeuCau.Content = new ByteArrayContent(duLieuAnh);
        yeuCau.Content.Headers.ContentType =
            new MediaTypeHeaderValue(loaiNoiDung);

        using var phanHoi = await _httpClient.SendAsync(
            yeuCau,
            HttpCompletionOption.ResponseHeadersRead,
            huyBo);

        if (!phanHoi.IsSuccessStatusCode)
        {
            _boGhiLog.LogError(
                "Supabase upload thất bại. HTTP {MaTrangThai}.",
                (int)phanHoi.StatusCode);

            throw new NgoaiLeNghiepVu(
                StatusCodes.Status503ServiceUnavailable,
                "Không thể tải ảnh lên bộ lưu trữ. Vui lòng thử lại.");
        }

        return new ThongTinTepLuuTru
        {
            DuongDanLuuTru = duongDan,
            LoaiNoiDung = loaiNoiDung,
            KichThuocByte = duLieuAnh.LongLength,
            UrlCongKhai = TaoUrlCongKhai(duongDan)!
        };
    }

    public async Task XoaTepAsync(
        string duongDanLuuTru,
        CancellationToken huyBo = default)
    {
        if (string.IsNullOrWhiteSpace(duongDanLuuTru))
        {
            return;
        }

        // Chỉ cho phép xóa object thuộc các thư mục do MurMur quản lý.
        if (!duongDanLuuTru.StartsWith("anh_dai_dien/", StringComparison.Ordinal) &&
            !duongDanLuuTru.StartsWith("anh_bia/", StringComparison.Ordinal) &&
            !duongDanLuuTru.StartsWith("bai_viet/", StringComparison.Ordinal) &&
            !duongDanLuuTru.StartsWith("tin_nhan/", StringComparison.Ordinal) &&
            !duongDanLuuTru.StartsWith("anh_nhom/", StringComparison.Ordinal))
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Đường dẫn lưu trữ không hợp lệ.");
        }

        var diaChiXoa =
            $"{_cauHinh.Url.TrimEnd('/')}/storage/v1/object/{Uri.EscapeDataString(_cauHinh.BucketName)}";

        using var yeuCau = new HttpRequestMessage(
            HttpMethod.Delete,
            diaChiXoa);

        GanHeaderXacThuc(yeuCau);
        yeuCau.Content = JsonContent.Create(new
        {
            prefixes = new[] { duongDanLuuTru }
        });

        using var phanHoi = await _httpClient.SendAsync(
            yeuCau,
            huyBo);

        if (!phanHoi.IsSuccessStatusCode)
        {
            _boGhiLog.LogError(
                "Supabase xóa object thất bại. HTTP {MaTrangThai}; đường dẫn {DuongDan}.",
                (int)phanHoi.StatusCode,
                duongDanLuuTru);

            throw new NgoaiLeNghiepVu(
                StatusCodes.Status503ServiceUnavailable,
                "Không thể xóa ảnh khỏi bộ lưu trữ.");
        }
    }

    public string? TaoUrlCongKhai(string? duongDanLuuTru)
    {
        if (string.IsNullOrWhiteSpace(duongDanLuuTru))
        {
            return null;
        }

        var duongDanDaMaHoa = string.Join(
            "/",
            duongDanLuuTru.Split('/')
                .Select(Uri.EscapeDataString));

        return
            $"{_cauHinh.Url.TrimEnd('/')}/storage/v1/object/public/" +
            $"{Uri.EscapeDataString(_cauHinh.BucketName)}/{duongDanDaMaHoa}";
    }

    private string TaoDiaChiObject(string duongDanLuuTru)
    {
        var duongDanDaMaHoa = string.Join(
            "/",
            duongDanLuuTru.Split('/')
                .Select(Uri.EscapeDataString));

        return
            $"{_cauHinh.Url.TrimEnd('/')}/storage/v1/object/" +
            $"{Uri.EscapeDataString(_cauHinh.BucketName)}/{duongDanDaMaHoa}";
    }

    private void GanHeaderXacThuc(HttpRequestMessage yeuCau)
    {
        yeuCau.Headers.TryAddWithoutValidation(
            "apikey",
            _cauHinh.ServiceRoleKey);

        yeuCau.Headers.Authorization =
            new AuthenticationHeaderValue(
                "Bearer",
                _cauHinh.ServiceRoleKey);
    }

    private static (string LoaiNoiDung, string DuoiFile)
        XacDinhDinhDangAnh(byte[] duLieu)
    {
        // JPEG: FF D8 FF
        if (duLieu.Length >= 3 &&
            duLieu[0] == 0xFF &&
            duLieu[1] == 0xD8 &&
            duLieu[2] == 0xFF)
        {
            return ("image/jpeg", ".jpg");
        }

        // PNG: 89 50 4E 47 0D 0A 1A 0A
        byte[] dauPNG =
        {
            0x89, 0x50, 0x4E, 0x47,
            0x0D, 0x0A, 0x1A, 0x0A
        };

        if (duLieu.Length >= dauPNG.Length &&
            duLieu.Take(dauPNG.Length).SequenceEqual(dauPNG))
        {
            return ("image/png", ".png");
        }

        // WEBP: RIFF....WEBP
        if (duLieu.Length >= 12 &&
            Encoding.ASCII.GetString(duLieu, 0, 4) == "RIFF" &&
            Encoding.ASCII.GetString(duLieu, 8, 4) == "WEBP")
        {
            return ("image/webp", ".webp");
        }

        throw new NgoaiLeNghiepVu(
            StatusCodes.Status400BadRequest,
            "Chỉ chấp nhận ảnh JPEG, PNG hoặc WebP.");
    }
}