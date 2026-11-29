namespace MurMur.API.DTOs.TinNhan;

public class TinNhanDuocTraLoiDTO
{
    public Guid MaTinNhan { get; set; }

    public Guid MaNguoiGui { get; set; }

    public string TenNguoiGui { get; set; } = string.Empty;

    public string? NoiDung { get; set; }

    public bool DaXoa { get; set; }
}