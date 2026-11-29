using MurMur.API.DTOs.NguoiDung;

namespace MurMur.API.DTOs.ChiaSe;

public class ChiaSeResponseDTO
{
    public Guid MaLuotChiaSe { get; set; }

    public Guid MaBaiViet { get; set; }

    public string LoaiChiaSe { get; set; } = string.Empty;

    public string? NoiDungKemTheo { get; set; }

    public DateTime NgayTao { get; set; }

    public NguoiDungDTO NguoiChiaSe { get; set; } = new();
}