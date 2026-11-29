
using System.ComponentModel.DataAnnotations;

namespace MurMur.API.DTOs.XacThuc;

public class DangKyOtpDTO
{
    [Required(ErrorMessage = "Vui lòng nhập tên đăng nhập.")]
    [RegularExpression(
        "^[a-zA-Z0-9_]{3,50}$",
        ErrorMessage = "Tên đăng nhập phải có 3-50 ký tự, chỉ gồm chữ, số và dấu gạch dưới."
    )]
    public string TenDangNhap { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập email.")]
    [EmailAddress(ErrorMessage = "Địa chỉ email không hợp lệ.")]
    [MaxLength(255)]
    public string DiaChiEmail { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập họ tên.")]
    [StringLength(100, MinimumLength = 1)]
    public string HoTen { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập mật khẩu.")]
    [StringLength(
        100,
        MinimumLength = 8,
        ErrorMessage = "Mật khẩu phải có từ 8 đến 100 ký tự."
    )]
    public string MatKhau { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng xác nhận mật khẩu.")]
    [Compare(
        nameof(MatKhau),
        ErrorMessage = "Mật khẩu xác nhận không khớp."
    )]
    public string XacNhanMatKhau { get; set; } = string.Empty;
}
