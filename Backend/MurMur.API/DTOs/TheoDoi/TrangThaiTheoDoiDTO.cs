
namespace MurMur.API.DTOs.TheoDoi;

public class TrangThaiTheoDoiDTO
{
    public Guid MaNguoiDung { get; set; }

    public string TenDangNhap { get; set; } = string.Empty;

    public bool DangTheoDoi { get; set; }

    public int SoNguoiTheoDoi { get; set; }

    public int SoDangTheoDoi { get; set; }
}
