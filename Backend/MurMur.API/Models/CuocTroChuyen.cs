
namespace MurMur.API.Models;

public class CuocTroChuyen
{
    public Guid MaCuocTroChuyen { get; set; }

    // Hai thuộc tính cũ dành cho chat cá nhân.
    // Hội thoại nhóm sẽ để hai thuộc tính này null.
    public Guid? MaNguoiDungThuNhat { get; set; }

    public Guid? MaNguoiDungThuHai { get; set; }

    // Loại hội thoại: ca_nhan hoặc nhom.
    public string LoaiCuocTroChuyen { get; set; } = "ca_nhan";

    public string? TenCuocTroChuyen { get; set; }

    public string? DuongDanAnhDaiDien { get; set; }

    public Guid MaNguoiTao { get; set; }

    public DateTime NgayTao { get; set; }

    public DateTime NgayCapNhat { get; set; }

    // Hai cột cũ vẫn giữ để tương thích dữ liệu chat cá nhân.
    // Sau này trạng thái đọc sử dụng bảng thành viên.
    public DateTime? ThoiDiemNguoiThuNhatDocDen { get; set; }

    public DateTime? ThoiDiemNguoiThuHaiDocDen { get; set; }

    public NguoiDung? NguoiDungThuNhat { get; set; }

    public NguoiDung? NguoiDungThuHai { get; set; }

    public NguoiDung NguoiTao { get; set; } = null!;

    public ICollection<ThanhVienCuocTroChuyen> ThanhViens { get; set; }
        = new List<ThanhVienCuocTroChuyen>();

    public ICollection<TinNhan> TinNhans { get; set; }
        = new List<TinNhan>();

    public ICollection<CuocGoi> CuocGois { get; set; }
        = new List<CuocGoi>();
}
