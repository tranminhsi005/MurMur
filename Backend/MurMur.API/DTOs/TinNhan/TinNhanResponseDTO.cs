namespace MurMur.API.DTOs.TinNhan;

public class TinNhanResponseDTO
{
    public Guid MaTinNhan { get; set; }
    public Guid MaCuocTroChuyen { get; set; }
    public Guid MaNguoiGui { get; set; }
    public string TenDangNhapNguoiGui { get; set; } = string.Empty;
    public string HoTenNguoiGui { get; set; } = string.Empty;
    public string? AnhDaiDienNguoiGui { get; set; }
    public string? NoiDung { get; set; }
    public DateTime NgayTao { get; set; }
    public bool LaTinNhanCuaToi { get; set; }
    public bool DaXoa { get; set; }
    public TinNhanDuocTraLoiDTO? TinNhanDuocTraLoi { get; set; }

    public List<TepTinNhanResponseDTO> DanhSachTepTinNhan { get; set; } = new();
    public List<CamXucTinNhanNhomDTO> DanhSachCamXuc { get; set; } = new();
}
