namespace MurMur.API.Models;

public class CamXucTinNhan
{
    public Guid MaTinNhan { get; set; }
    public Guid MaCuocTroChuyen { get; set; }
    public Guid MaNguoiDung { get; set; }
    public string BieuTuong { get; set; } = string.Empty;
    public DateTime NgayTao { get; set; }

    public TinNhan TinNhan { get; set; } = null!;
    public ThanhVienCuocTroChuyen ThanhVien { get; set; } = null!;
}
