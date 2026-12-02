namespace MurMur.API.Models;

public class BinhLuan
{
    public Guid MaBinhLuan { get; set; }
    public Guid MaBaiViet { get; set; }
    public Guid MaNguoiDung { get; set; }
    public Guid? MaBinhLuanCha { get; set; }
    public string NoiDung { get; set; } = string.Empty;
    public bool DaXoa { get; set; }
    public DateTime NgayTao { get; set; }
    public DateTime NgayCapNhat { get; set; }
    public DateTime? ThoiDiemXoa { get; set; }

    public BaiViet BaiViet { get; set; } = null!;
    public NguoiDung NguoiDung { get; set; } = null!;
    public BinhLuan? BinhLuanCha { get; set; }
    public ICollection<BinhLuan> CacBinhLuanCon { get; set; } = new List<BinhLuan>();
    public ICollection<CamXucBinhLuan> CamXucBinhLuans { get; set; } = new List<CamXucBinhLuan>();
    public ICollection<ThongBao> ThongBaos { get; set; } = new List<ThongBao>();
}