
using System.ComponentModel.DataAnnotations;

namespace MurMur.API.DTOs.XacThuc;

public class DangNhapDTO
{
    [Required(ErrorMessage = "Vui lòng nhập email.")]
    [EmailAddress(ErrorMessage = "Địa chỉ email không hợp lệ.")]
    [MaxLength(255)]
    public string DiaChiEmail { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập mật khẩu.")]
    public string MatKhau { get; set; } = string.Empty;
}
