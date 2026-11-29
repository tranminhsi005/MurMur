using MurMur.API.DTOs.NguoiDung;

namespace MurMur.API.DTOs.BaiViet;

public class BaiVietResponseDTO
{
    public Guid MaBaiViet { get; set; }
    public string? NoiDung { get; set; }
    public DateTime NgayTao { get; set; }
    public NguoiDungDTO NguoiDang { get; set; } = new();
    public List<AnhBaiVietDTO> DanhSachAnh { get; set; } = new();
    public int SoLuotThich { get; set; }
    public int SoBinhLuan { get; set; }
    public int SoLuotChiaSe { get; set; }
    public bool DaThich { get; set; }
    public bool DaChiaSeLai { get; set; }
    public int SoLanTrichDanCuaToi { get; set; }
    public int TongSoCamXuc { get; set; }
    public string? BieuTuongCamXucCuaToi { get; set; }
    public List<ThongKeCamXucDTO> ThongKeCamXuc { get; set; } = new();
}