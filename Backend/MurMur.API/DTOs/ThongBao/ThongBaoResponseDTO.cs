namespace MurMur.API.DTOs.ThongBao;

public class ThongBaoResponseDTO
{
    public Guid MaThongBao { get; set; }
    public Guid MaNguoiThucHien { get; set; }
    public string TenNguoiThucHien { get; set; } = string.Empty;
    public string HoTenNguoiThucHien { get; set; } = string.Empty;
    public string? DuongDanAnhDaiDien { get; set; }
    public string LoaiThongBao { get; set; } = string.Empty;
    public string NoiDungHienThi { get; set; } = string.Empty;
    public Guid? MaBaiViet { get; set; }
    public Guid? MaBinhLuan { get; set; }
    public Guid? MaLuotChiaSe { get; set; }
    public bool DaDoc { get; set; }
    public DateTime NgayTao { get; set; }
}
