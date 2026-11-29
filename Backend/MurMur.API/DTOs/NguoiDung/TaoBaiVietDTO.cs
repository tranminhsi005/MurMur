using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace MurMur.API.DTOs.BaiViet;

public class TaoBaiVietDTO
{
    [StringLength(500)]
    public string? NoiDung { get; set; }

    public List<IFormFile> DanhSachAnh { get; set; } = new();
}