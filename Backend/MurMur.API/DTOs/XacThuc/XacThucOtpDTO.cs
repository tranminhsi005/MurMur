using System.ComponentModel.DataAnnotations;

namespace MurMur.API.DTOs.XacThuc;

public class XacThucOtpDTO
{
    [Required(ErrorMessage = "Vui lòng nhập email.")]
    [EmailAddress(ErrorMessage = "Địa chỉ email không hợp lệ.")]
    [MaxLength(255)]
    public string DiaChiEmail { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập mã OTP.")]
    [RegularExpression("^[0-9]{6}$", ErrorMessage = "Mã OTP phải gồm đúng 6 chữ số.")]
    public string MaOtp { get; set; } = string.Empty;
}