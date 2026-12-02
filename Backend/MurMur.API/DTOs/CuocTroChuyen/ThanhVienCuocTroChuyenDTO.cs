namespace MurMur.API.DTOs.CuocTroChuyen;

public class ThanhVienCuocTroChuyenDTO
{
    public Guid MaNguoiDung { get; set; }

    public string TenDangNhap { get; set; } = string.Empty;

    public string HoTen { get; set; } = string.Empty;

    public string? AnhDaiDienUrl { get; set; }

    public string VaiTro { get; set; } = string.Empty;

    public DateTime NgayThamGia { get; set; }

    public DateTime? ThoiDiemDocDen { get; set; }

    public bool LaThanhVien { get; set; }

    public bool DangTrucTuyen { get; set; }
}