namespace MurMur.API.DTOs.NguoiDung;

public class KetQuaTimKiemNguoiDungDTO
{
    public List<NguoiDungTimKiemDTO> DanhSach { get; set; } = new();
    public int Trang { get; set; }
    public int KichThuocTrang { get; set; }
    public int TongSoKetQua { get; set; }
    public int TongSoTrang { get; set; }
}