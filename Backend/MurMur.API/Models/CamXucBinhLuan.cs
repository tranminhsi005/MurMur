namespace MurMur.API.Models;

public class CamXucBinhLuan
{
    public Guid MaBinhLuan { get; set; }
    public Guid MaNguoiDung { get; set; }
    public string BieuTuong { get; set; } = string.Empty;
    public DateTime NgayTao { get; set; }

    public BinhLuan BinhLuan { get; set; } = null!;
    public NguoiDung NguoiDung { get; set; } = null!;
}
