using MurMur.API.DTOs.NguoiDung;

namespace MurMur.API.DTOs.BinhLuan;

public class BinhLuanResponseDTO
{
    public Guid MaBinhLuan { get; set; }

    public Guid MaBaiViet { get; set; }

    public Guid? MaBinhLuanCha { get; set; }

    public string NoiDung { get; set; } = string.Empty;

    public bool DaXoa { get; set; }

    public DateTime NgayTao { get; set; }

    public NguoiDungDTO NguoiBinhLuan { get; set; } = new();

    public List<CamXucBinhLuanNhomDTO> DanhSachCamXuc { get; set; } = new();

    public List<BinhLuanResponseDTO> CacCauTraLoi { get; set; } = new();
}