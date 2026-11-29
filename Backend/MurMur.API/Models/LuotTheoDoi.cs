namespace MurMur.API.Models;

public class LuotTheoDoi
{
    public Guid MaNguoiTheoDoi { get; set; }
    public Guid MaNguoiDuocTheoDoi { get; set; }
    public DateTime NgayTao { get; set; }

    public NguoiDung NguoiTheoDoi { get; set; } = null!;
    public NguoiDung NguoiDuocTheoDoi { get; set; } = null!;
}