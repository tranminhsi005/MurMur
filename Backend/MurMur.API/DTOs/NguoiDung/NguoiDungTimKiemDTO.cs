namespace MurMur.API.DTOs.NguoiDung;

public class NguoiDungTimKiemDTO
{
    public Guid MaNguoiDung { get; set; }
    public string TenDangNhap { get; set; } = string.Empty;
    public string HoTen { get; set; } = string.Empty;
    public string? TieuSu { get; set; }
    public string? AnhDaiDienUrl { get; set; }
}