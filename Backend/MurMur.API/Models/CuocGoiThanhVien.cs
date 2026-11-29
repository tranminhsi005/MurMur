
namespace MurMur.API.Models;

public class CuocGoiThanhVien
{
    public Guid MaCuocGoi { get; set; }

    public Guid MaCuocTroChuyen { get; set; }

    public Guid MaNguoiDung { get; set; }

    // duoc_moi, dang_tham_gia, tu_choi hoặc roi.
    public string TrangThai { get; set; } = "duoc_moi";

    public DateTime? ThoiDiemThamGia { get; set; }

    public DateTime? ThoiDiemRoi { get; set; }

    public CuocGoi CuocGoi { get; set; } = null!;

    public ThanhVienCuocTroChuyen ThanhVien { get; set; } = null!;
}
