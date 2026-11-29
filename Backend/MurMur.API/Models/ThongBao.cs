namespace MurMur.API.Models;

public class ThongBao
{
    public Guid MaThongBao { get; set; }
    public Guid MaNguoiNhan { get; set; }
    public Guid MaNguoiThucHien { get; set; }
    public string LoaiThongBao { get; set; } = string.Empty;
    public Guid? MaBaiViet { get; set; }
    public Guid? MaBinhLuan { get; set; }
    public Guid? MaLuotChiaSe { get; set; }
    public bool DaDoc { get; set; }
    public DateTime NgayTao { get; set; }

    public NguoiDung NguoiNhan { get; set; } = null!;
    public NguoiDung NguoiThucHien { get; set; } = null!;
    public BaiViet? BaiViet { get; set; }
    public BinhLuan? BinhLuan { get; set; }
    public LuotChiaSeBaiViet? LuotChiaSeBaiViet { get; set; }
}