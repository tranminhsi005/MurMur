namespace MurMur.API.DTOs.CuocTroChuyen;

public class KetQuaDanhSachCuocTroChuyenDTO
{
    public List<CuocTroChuyenResponseDTO> DanhSach { get; set; }
        = new();

    public int Trang { get; set; }

    public int KichThuocTrang { get; set; }

    public int TongSoKetQua { get; set; }

    public int TongSoTrang { get; set; }
}