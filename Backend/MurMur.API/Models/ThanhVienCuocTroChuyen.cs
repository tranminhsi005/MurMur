
namespace MurMur.API.Models;

public class ThanhVienCuocTroChuyen
{
    public Guid MaCuocTroChuyen { get; set; }

    public Guid MaNguoiDung { get; set; }

    // quan_tri hoặc thanh_vien.
    public string VaiTro { get; set; } = "thanh_vien";

    public DateTime NgayThamGia { get; set; }

    public DateTime? ThoiDiemDocDen { get; set; }

    // null: đang tham gia.
    // Có thời điểm: đã rời hoặc bị xóa khỏi nhóm.
    public DateTime? ThoiDiemRoi { get; set; }

    public CuocTroChuyen CuocTroChuyen { get; set; } = null!;

    public NguoiDung NguoiDung { get; set; } = null!;

    public ICollection<CamXucTinNhan> CamXucTinNhans { get; set; }
        = new List<CamXucTinNhan>();
}
