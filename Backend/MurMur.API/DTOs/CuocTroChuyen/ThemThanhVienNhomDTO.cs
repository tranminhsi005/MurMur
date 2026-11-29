using System.ComponentModel.DataAnnotations;

namespace MurMur.API.DTOs.CuocTroChuyen;

public class ThemThanhVienNhomDTO
{
    [Required]
    [MinLength(1)]
    [MaxLength(49)]
    public List<Guid> DanhSachMaNguoiDung { get; set; } = new();
}