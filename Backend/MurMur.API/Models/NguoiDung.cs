
namespace MurMur.API.Models;

public class NguoiDung
{
    public Guid MaNguoiDung { get; set; }

    public string TenDangNhap { get; set; } = string.Empty;

    public string DiaChiEmail { get; set; } = string.Empty;

    public string HoTen { get; set; } = string.Empty;

    // Mat khau da duoc PasswordHasher bam.
    // Nullable de tuong thich voi tai khoan cu.
    public string? MatKhauDaBam { get; set; }

    public string? TieuSu { get; set; }

    public string? DuongDanAnhDaiDien { get; set; }

    public string? DuongDanAnhBia { get; set; }

    public string VaiTro { get; set; } = "nguoi_dung";

    public bool DangHoatDong { get; set; } = true;

    public DateTime? ThoiDiemXacThucEmail { get; set; }

    public DateTime NgayTao { get; set; }

    public DateTime NgayCapNhat { get; set; }

    public DateTime? ThoiDiemTruyCapCuoi { get; set; }

    // Navigation Properties

    public ICollection<BaiViet> BaiViets { get; set; }
        = new List<BaiViet>();

    public ICollection<BinhLuan> BinhLuans { get; set; }
        = new List<BinhLuan>();

    public ICollection<CamXucBinhLuan> CamXucBinhLuans { get; set; }
        = new List<CamXucBinhLuan>();

    public ICollection<LuotThichBaiViet> LuotThichBaiViets { get; set; }
        = new List<LuotThichBaiViet>();

    public ICollection<LuotChiaSeBaiViet> LuotChiaSeBaiViets { get; set; }
        = new List<LuotChiaSeBaiViet>();

    public ICollection<LuotTheoDoi> LuotDangTheoDoi { get; set; }
        = new List<LuotTheoDoi>();

    public ICollection<LuotTheoDoi> LuotDuocTheoDoi { get; set; }
        = new List<LuotTheoDoi>();

    public ICollection<CuocTroChuyen> CuocTroChuyenThuNhat { get; set; }
        = new List<CuocTroChuyen>();

    public ICollection<CuocTroChuyen> CuocTroChuyenThuHai { get; set; }
        = new List<CuocTroChuyen>();

    public ICollection<TinNhan> TinNhans { get; set; }
        = new List<TinNhan>();

    public ICollection<ThongBao> ThongBaosNhan { get; set; }
        = new List<ThongBao>();

    public ICollection<ThongBao> ThongBaosThucHien { get; set; }
        = new List<ThongBao>();
}
