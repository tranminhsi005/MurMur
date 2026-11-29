using MurMur.API.DTOs.BaiViet;

namespace MurMur.API.DTOs.BaiViet;

public class KetQuaDanhSachBaiVietDTO
{
    public List<BaiVietResponseDTO> DanhSach { get; set; } = new();

    public int Trang { get; set; }

    public int KichThuocTrang { get; set; }

    public int TongSoKetQua { get; set; }

    public int TongSoTrang { get; set; }
}