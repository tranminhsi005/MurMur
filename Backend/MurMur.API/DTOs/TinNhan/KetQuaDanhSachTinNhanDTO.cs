namespace MurMur.API.DTOs.TinNhan;

public class KetQuaDanhSachTinNhanDTO
{
    public List<TinNhanResponseDTO> DanhSach { get; set; } = new();

    public int Trang { get; set; }

    public int KichThuocTrang { get; set; }

    public int TongSoKetQua { get; set; }

    public int TongSoTrang { get; set; }
}