using System.ComponentModel.DataAnnotations;

namespace MurMur.API.DTOs.ChiaSe;

public class TaoChiaSeDTO
{
    [Required, RegularExpression("^(chia_se_lai|chia_se_kem_noi_dung)$")]
    public string LoaiChiaSe { get; set; } = string.Empty;

    [StringLength(500)]
    public string? NoiDungKemTheo { get; set; }
}