namespace MurMur.API.DTOs.DungChung;

public class PhanTrangDTO<T>
{
    public List<T> DuLieu { get; set; } = new();
    public int TrangHienTai { get; set; }
    public int KichThuocTrang { get; set; }
    public int TongSoBanGhi { get; set; }
    public int TongSoTrang { get; set; }
}