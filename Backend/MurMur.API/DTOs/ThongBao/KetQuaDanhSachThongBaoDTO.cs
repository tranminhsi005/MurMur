namespace MurMur.API.DTOs.ThongBao;

public class KetQuaDanhSachThongBaoDTO
{
    public List<ThongBaoResponseDTO> DanhSach { get; set; } = new();
    public int Trang { get; set; }
    public int KichThuocTrang { get; set; }
    public int TongSoKetQua { get; set; }
    public int TongSoTrang { get; set; }
    public int SoThongBaoChuaDoc { get; set; }
}
