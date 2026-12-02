namespace MurMur.API.DTOs.BinhLuan;

public class CamXucBinhLuanNhomDTO
{
    public string BieuTuong { get; set; } = string.Empty;
    public int SoLuong { get; set; }
    public bool CuaToi { get; set; }
    public List<Guid> DanhSachMaNguoiDung { get; set; } = new();
}
