namespace MurMur.API.DTOs.BinhLuan;

public class KetQuaDanhSachBinhLuanDTO
{
    public List<BinhLuanResponseDTO> DanhSach { get; set; } = new();

    public int Trang { get; set; }

    public int KichThuocTrang { get; set; }

    public int TongSoKetQua { get; set; }

    public int TongSoTrang { get; set; }
}