using System.ComponentModel.DataAnnotations;

namespace MurMur.API.DTOs.CuocGoi;

public class TaoCuocGoiDTO
{
    [Required]
    [RegularExpression(
        "^(video|thoai)$",
        ErrorMessage = "Loại cuộc gọi không hợp lệ.")]
    public string LoaiCuocGoi { get; set; } = "video";
}