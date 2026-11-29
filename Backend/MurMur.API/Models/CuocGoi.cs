
namespace MurMur.API.Models;

public class CuocGoi
{
    public Guid MaCuocGoi { get; set; }

    public Guid MaCuocTroChuyen { get; set; }

    public Guid MaNguoiGoi { get; set; }

    // Tên phòng LiveKit, không phải JWT token.
    public string TenPhongLiveKit { get; set; } = string.Empty;

    // video hoặc thoai.
    public string LoaiCuocGoi { get; set; } = "video";

    // dang_chuong, dang_dien_ra, ket_thuc,
    // tu_choi, bo_lo hoặc huy.
    public string TrangThai { get; set; } = "dang_chuong";

    public DateTime NgayTao { get; set; }

    public DateTime? ThoiDiemBatDau { get; set; }

    public DateTime? ThoiDiemKetThuc { get; set; }

    public CuocTroChuyen CuocTroChuyen { get; set; } = null!;

    public ThanhVienCuocTroChuyen ThanhVienNguoiGoi { get; set; } = null!;

    public ICollection<CuocGoiThanhVien> ThanhViens { get; set; }
        = new List<CuocGoiThanhVien>();
}
