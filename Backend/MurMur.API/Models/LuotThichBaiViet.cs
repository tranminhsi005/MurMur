namespace MurMur.API.Models;

public class LuotThichBaiViet
{
    public Guid MaLuotThich { get; set; }
    public Guid MaBaiViet { get; set; }
    public Guid MaNguoiDung { get; set; }
    public DateTime NgayTao { get; set; }

    public BaiViet BaiViet { get; set; } = null!;
    public NguoiDung NguoiDung { get; set; } = null!;
    public string BieuTuong { get; set; } = "👍";
}