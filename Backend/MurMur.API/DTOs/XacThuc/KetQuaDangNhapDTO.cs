namespace MurMur.API.DTOs.XacThuc;

public class KetQuaDangNhapDTO
{
    public string AccessToken { get; set; } = string.Empty;
    public DateTime ThoiDiemHetHan { get; set; }
    public NguoiDungXacThucDTO NguoiDung { get; set; } = new();
}