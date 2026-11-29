namespace MurMur.API.Models;

public class AnhBaiViet
{
    public Guid MaAnhBaiViet { get; set; }
    public Guid MaBaiViet { get; set; }
    public string DuongDanLuuTru { get; set; } = string.Empty;
    public string LoaiNoiDung { get; set; } = string.Empty;
    public long KichThuocByte { get; set; }
    public short ThuTuHienThi { get; set; }
    public DateTime NgayTao { get; set; }

    public BaiViet BaiViet { get; set; } = null!;
}