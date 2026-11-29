using System.ComponentModel.DataAnnotations;

namespace MurMur.API.DTOs.CuocTroChuyen;

public class TaoCuocTroChuyenDTO
{
    [Required]
    public Guid MaNguoiDungDoiThoai { get; set; }
}