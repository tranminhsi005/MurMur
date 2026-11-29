
namespace MurMur.API.Models;

public class TinNhan
{
    public Guid MaTinNhan { get; set; }

    public Guid MaCuocTroChuyen { get; set; }

    public Guid MaNguoiGui { get; set; }

    // Có thể null nếu tin nhắn chỉ chứa ảnh.
    public string? NoiDung { get; set; }

    // Tin nhắn gốc được trả lời.
    public Guid? MaTinNhanTraLoi { get; set; }

    public bool DaXoa { get; set; }

    public DateTime NgayTao { get; set; }

    public DateTime? ThoiDiemXoa { get; set; }

    public CuocTroChuyen CuocTroChuyen { get; set; } = null!;

    public NguoiDung NguoiGui { get; set; } = null!;

    // Quan hệ tự tham chiếu: một tin nhắn trả lời một tin nhắn khác.
    public TinNhan? TinNhanTraLoi { get; set; }

    public ICollection<TinNhan> CacTinNhanTraLoi { get; set; }
        = new List<TinNhan>();

    public ICollection<TepTinNhan> TepTinNhans { get; set; }
        = new List<TepTinNhan>();

    public ICollection<CamXucTinNhan> CamXucTinNhans { get; set; }
        = new List<CamXucTinNhan>();
}
