using MurMur.API.DTOs.NguoiDung;

namespace MurMur.API.DTOs.CuocTroChuyen;

public class CuocTroChuyenResponseDTO
{
    public Guid MaCuocTroChuyen { get; set; }

    public string LoaiCuocTroChuyen { get; set; } = string.Empty;

    public string? TenCuocTroChuyen { get; set; }

    public string? DuongDanAnhDaiDien { get; set; }

    // Chỉ có giá trị khi là chat cá nhân.
    public NguoiDungDTO? NguoiConLai { get; set; }

    public List<ThanhVienCuocTroChuyenDTO> DanhSachThanhVien { get; set; }
        = new();

    public int SoThanhVien { get; set; }

    public string? NoiDungTinNhanCuoi { get; set; }

    public DateTime? ThoiDiemTinNhanCuoi { get; set; }

    public int SoTinNhanChuaDoc { get; set; }

    public bool LaQuanTri { get; set; }

    public DateTime NgayCapNhat { get; set; }
}