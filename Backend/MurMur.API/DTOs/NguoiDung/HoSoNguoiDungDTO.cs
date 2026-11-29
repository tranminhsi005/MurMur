namespace MurMur.API.DTOs.NguoiDung;

public class HoSoNguoiDungDTO
{
    public Guid MaNguoiDung { get; set; }
    public string TenDangNhap { get; set; } = string.Empty;
    public string HoTen { get; set; } = string.Empty;
    public string? TieuSu { get; set; }
    public string? AnhDaiDienUrl { get; set; }
    public string? AnhBiaUrl { get; set; }
    public DateTime NgayThamGia { get; set; }
    public int SoNguoiTheoDoi { get; set; }
    public int SoDangTheoDoi { get; set; }
    public bool LaTaiKhoanCuaToi { get; set; }
    public bool DangTheoDoi { get; set; }
}