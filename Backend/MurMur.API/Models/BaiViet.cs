namespace MurMur.API.Models;

public class BaiViet
{
    public Guid MaBaiViet { get; set; }
    public Guid MaNguoiDung { get; set; }
    public string? NoiDung { get; set; }
    public bool DaXoa { get; set; }
    public DateTime NgayTao { get; set; }
    public DateTime NgayCapNhat { get; set; }
    public DateTime? ThoiDiemXoa { get; set; }

    public NguoiDung NguoiDung { get; set; } = null!;
    public ICollection<AnhBaiViet> AnhBaiViets { get; set; } = new List<AnhBaiViet>();
    public ICollection<BinhLuan> BinhLuans { get; set; } = new List<BinhLuan>();
    public ICollection<LuotThichBaiViet> LuotThichBaiViets { get; set; } = new List<LuotThichBaiViet>();
    public ICollection<LuotChiaSeBaiViet> LuotChiaSeBaiViets { get; set; } = new List<LuotChiaSeBaiViet>();
    public ICollection<ThongBao> ThongBaos { get; set; } = new List<ThongBao>();
}