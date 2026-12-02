using System.ComponentModel.DataAnnotations;

namespace MurMur.API.DTOs.BinhLuan;

public class CapNhatCamXucBinhLuanDTO
{
    [Required(ErrorMessage = "Vui lòng chọn biểu tượng cảm xúc.")]
    [StringLength(16, MinimumLength = 1,
        ErrorMessage = "Biểu tượng cảm xúc không hợp lệ.")]
    public string BieuTuong { get; set; } = string.Empty;
}
