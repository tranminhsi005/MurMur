namespace MurMur.API.DTOs.TinNhan;

public class TepTinNhanDTO
{
    public Guid MaTepTinNhan { get; set; }

    public string DuongDanAnh { get; set; } = string.Empty;

    public string LoaiNoiDung { get; set; } = string.Empty;

    public long KichThuocByte { get; set; }

    public short ThuTuHienThi { get; set; }
}