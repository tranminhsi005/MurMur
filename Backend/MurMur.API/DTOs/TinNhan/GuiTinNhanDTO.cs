using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Http;

namespace MurMur.API.DTOs.TinNhan;

public class GuiTinNhanDTO
{
    // Có thể gửi văn bản, ảnh hoặc cả hai.
    [StringLength(2000, ErrorMessage = "Tin nhắn không được vượt quá 2000 ký tự.")]
    public string? NoiDung { get; set; }

    public Guid? MaTinNhanTraLoi { get; set; }

    // Gửi tối đa 5 ảnh trong một tin nhắn.
    public List<IFormFile> DanhSachAnh { get; set; } = new();
}
