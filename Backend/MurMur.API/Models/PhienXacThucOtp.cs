namespace MurMur.API.Models;

public class PhienXacThucOtp
{
    public Guid MaPhienOtp { get; set; }
    public string DiaChiEmail { get; set; } = string.Empty;
    public string MucDich { get; set; } = string.Empty;
    public string MaOtpDaBam { get; set; } = string.Empty;
    public DateTime ThoiDiemHetHan { get; set; }
    public short SoLanNhapSai { get; set; }
    public short SoLanNhapToiDa { get; set; }
    public DateTime ThoiDiemDuocGuiLai { get; set; }
    public DateTime? ThoiDiemDaSuDung { get; set; }
    public string? MaIpYeuCauDaBam { get; set; }
    public DateTime NgayTao { get; set; }
}