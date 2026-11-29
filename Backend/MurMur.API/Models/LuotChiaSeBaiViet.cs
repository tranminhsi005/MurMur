namespace MurMur.API.Models;

public class LuotChiaSeBaiViet
{
    public Guid MaLuotChiaSe { get; set; }
    public Guid MaBaiViet { get; set; }
    public Guid MaNguoiDung { get; set; }
    public string LoaiChiaSe { get; set; } = string.Empty;
    public string? NoiDungKemTheo { get; set; }
    public DateTime NgayTao { get; set; }

    public BaiViet BaiViet { get; set; } = null!;
    public NguoiDung NguoiDung { get; set; } = null!;
    public ICollection<ThongBao> ThongBaos { get; set; } = new List<ThongBao>();
}