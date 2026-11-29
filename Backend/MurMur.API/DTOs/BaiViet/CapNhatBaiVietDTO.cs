using System.ComponentModel.DataAnnotations;

namespace MurMur.API.DTOs.BaiViet;

public class CapNhatBaiVietDTO
{
    [Required, StringLength(500, MinimumLength = 1)]
    public string NoiDung { get; set; } = string.Empty;
}