using System.ComponentModel.DataAnnotations;

namespace MurMur.API.DTOs.BinhLuan;

public class CapNhatBinhLuanDTO
{
    [Required(ErrorMessage = "Vui lòng nhập nội dung.")]
    [StringLength(
        1000,
        MinimumLength = 1,
        ErrorMessage = "Bình luận phải có từ 1 đến 1000 ký tự.")]
    public string NoiDung { get; set; } = string.Empty;
}