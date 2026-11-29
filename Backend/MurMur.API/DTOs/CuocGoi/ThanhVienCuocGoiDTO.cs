namespace MurMur.API.DTOs.CuocGoi;

public class ThanhVienCuocGoiDTO
{
    public Guid MaNguoiDung { get; set; }

    public string TenDangNhap { get; set; } = string.Empty;

    public string HoTen { get; set; } = string.Empty;

    public string TrangThai { get; set; } = string.Empty;

    public DateTime? ThoiDiemThamGia { get; set; }

    public DateTime? ThoiDiemRoi { get; set; }
}