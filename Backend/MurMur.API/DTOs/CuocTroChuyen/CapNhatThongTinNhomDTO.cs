using System.ComponentModel.DataAnnotations;

namespace MurMur.API.DTOs.CuocTroChuyen;

public class CapNhatThongTinNhomDTO
{
    [Required]
    [StringLength(
        100,
        MinimumLength = 1,
        ErrorMessage = "Tên nhóm phải có từ 1 đến 100 ký tự.")]
    public string TenCuocTroChuyen { get; set; } = string.Empty;
}