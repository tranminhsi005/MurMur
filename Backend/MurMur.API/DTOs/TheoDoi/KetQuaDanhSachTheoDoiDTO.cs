
namespace MurMur.API.DTOs.TheoDoi;

public class KetQuaDanhSachTheoDoiDTO
{
    public List<NguoiDungTheoDoiDTO> DanhSach { get; set; } = new();

    public int Trang { get; set; }

    public int KichThuocTrang { get; set; }

    public int TongSoKetQua { get; set; }

    public int TongSoTrang { get; set; }
}
