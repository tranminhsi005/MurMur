
using System.ComponentModel.DataAnnotations;

namespace MurMur.API.DTOs.CuocTroChuyen;

public class TaoNhomChatDTO
{
    [Required(ErrorMessage = "Vui lòng nhập tên nhóm.")]
    [StringLength(
        100,
        MinimumLength = 1,
        ErrorMessage = "Tên nhóm phải có từ 1 đến 100 ký tự.")]
    public string TenCuocTroChuyen { get; set; } = string.Empty;

    // Danh sách UUID người được thêm vào nhóm.
    // Không đưa người tạo vào danh sách này.
    // Người tạo được backend tự thêm.
    [Required]
    [MinLength(1, ErrorMessage = "Nhóm phải có ít nhất một thành viên khác.")]
    [MaxLength(49, ErrorMessage = "Chỉ được thêm tối đa 49 người khác.")]
    public List<Guid> DanhSachMaNguoiDung { get; set; } = new();
}
