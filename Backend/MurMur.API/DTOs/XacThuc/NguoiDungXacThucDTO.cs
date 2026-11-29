namespace MurMur.API.DTOs.XacThuc;

public class NguoiDungXacThucDTO
{
    public Guid MaNguoiDung { get; set; }
    public string TenDangNhap { get; set; } = string.Empty;
    public string DiaChiEmail { get; set; } = string.Empty;
    public string HoTen { get; set; } = string.Empty;
    public string VaiTro { get; set; } = string.Empty;
    public string? DuongDanAnhDaiDien { get; set; }
}