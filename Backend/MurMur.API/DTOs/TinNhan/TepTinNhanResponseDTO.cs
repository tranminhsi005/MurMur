namespace MurMur.API.DTOs.TinNhan;

public class TepTinNhanResponseDTO
{
    public Guid MaTepTinNhan { get; set; }
    public string UrlCongKhai { get; set; } = string.Empty;
    public string LoaiNoiDung { get; set; } = string.Empty;
    public long KichThuocByte { get; set; }
    public int ThuTuHienThi { get; set; }
}
