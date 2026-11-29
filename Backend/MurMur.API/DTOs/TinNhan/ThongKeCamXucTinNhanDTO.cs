namespace MurMur.API.DTOs.TinNhan;

public class ThongKeCamXucTinNhanDTO
{
    public string BieuTuong { get; set; } = string.Empty;

    public int SoLuong { get; set; }

    // Người đang đăng nhập đã sử dụng emoji này chưa?
    public bool CuaToi { get; set; }
}