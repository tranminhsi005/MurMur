namespace MurMur.API.DTOs.ChiaSe;

public class KetQuaDanhSachChiaSeDTO
{
    public List<ChiaSeResponseDTO> DanhSach { get; set; } = new();

    public int Trang { get; set; }

    public int KichThuocTrang { get; set; }

    public int TongSoKetQua { get; set; }

    public int TongSoTrang { get; set; }
}