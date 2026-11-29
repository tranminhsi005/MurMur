namespace MurMur.API.DTOs.CuocGoi;

public class CuocGoiResponseDTO
{
    public Guid MaCuocGoi { get; set; }

    public Guid MaCuocTroChuyen { get; set; }

    public Guid MaNguoiGoi { get; set; }

    public string LoaiCuocGoi { get; set; } = string.Empty;

    public string TrangThai { get; set; } = string.Empty;

    public DateTime NgayTao { get; set; }

    public DateTime? ThoiDiemBatDau { get; set; }

    public DateTime? ThoiDiemKetThuc { get; set; }

    public List<ThanhVienCuocGoiDTO> DanhSachThanhVien { get; set; }
        = new();
}