using System.ComponentModel.DataAnnotations;

namespace MurMur.API.DTOs.NguoiDung;

public class CapNhatHoSoDTO
{
    [Required(ErrorMessage = "Vui lòng nhập họ tên.")]
    [StringLength(100, MinimumLength = 1,
        ErrorMessage = "Họ tên phải có từ 1 đến 100 ký tự.")]
    public string HoTen { get; set; } = string.Empty;

    [StringLength(500,
        ErrorMessage = "Tiểu sử không được vượt quá 500 ký tự.")]
    public string? TieuSu { get; set; }
}