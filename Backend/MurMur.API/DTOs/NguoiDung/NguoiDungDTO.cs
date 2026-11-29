namespace MurMur.API.DTOs.NguoiDung;

public class NguoiDungDTO
{
    public Guid MaNguoiDung { get; set; }
    public string TenDangNhap { get; set; } = string.Empty;
    public string HoTen { get; set; } = string.Empty;
    public string? TieuSu { get; set; }
    public string? DuongDanAnhDaiDien { get; set; }
    public string? DuongDanAnhBia { get; set; }
    public DateTime NgayTao { get; set; }
    public int SoNguoiTheoDoi { get; set; }
    public int SoNguoiDangTheoDoi { get; set; }
    public bool DangTheoDoi { get; set; }
}