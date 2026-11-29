using System.ComponentModel.DataAnnotations;

namespace MurMur.API.DTOs.BaiViet;

public class CapNhatNoiDungBaiVietDTO
{
    [StringLength(
        500,
        ErrorMessage = "Nội dung bài viết không được vượt quá 500 ký tự.")]
    public string? NoiDung { get; set; }
}