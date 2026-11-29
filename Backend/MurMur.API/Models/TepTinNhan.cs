namespace MurMur.API.Models;

public class TepTinNhan
{
    public Guid MaTepTinNhan { get; set; }
    public Guid MaTinNhan { get; set; }
    public Guid MaCuocTroChuyen { get; set; }
    public string DuongDanLuuTru { get; set; } = string.Empty;
    public string LoaiNoiDung { get; set; } = string.Empty;
    public long KichThuocByte { get; set; }
    public int ThuTuHienThi { get; set; }
    public DateTime NgayTao { get; set; }

    public TinNhan TinNhan { get; set; } = null!;
}
