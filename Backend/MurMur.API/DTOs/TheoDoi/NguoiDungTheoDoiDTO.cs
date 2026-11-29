
namespace MurMur.API.DTOs.TheoDoi;

public class NguoiDungTheoDoiDTO
{
    public Guid MaNguoiDung { get; set; }

    public string TenDangNhap { get; set; } = string.Empty;

    public string HoTen { get; set; } = string.Empty;

    public string? TieuSu { get; set; }

    public string? AnhDaiDienUrl { get; set; }

    // Người đang đăng nhập có theo dõi tài khoản này không?
    public bool DangTheoDoi { get; set; }

    // Thời điểm tạo quan hệ theo dõi.
    public DateTime NgayTheoDoi { get; set; }
}
