namespace MurMur.API.Options;

public class CauHinhOtp
{
    public string Secret { get; set; } = string.Empty;
    public int ThoiGianHetHanPhut { get; set; } = 5;
    public int ThoiGianGuiLaiGiay { get; set; } = 60;
    public int SoLanNhapToiDa { get; set; } = 5;
    public int SoLanGuiToiDaTrongGio { get; set; } = 5;
    public int SoLanGuiToiDaTheoIpTrongGio { get; set; } = 15;
}