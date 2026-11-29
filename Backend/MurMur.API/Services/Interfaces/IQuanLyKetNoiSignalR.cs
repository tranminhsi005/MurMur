
namespace MurMur.API.Services.Interfaces
{
    public interface IQuanLyKetNoiSignalR
    {
        void ThemKetNoi(Guid maNguoiDung, string connectionId);

        void XoaKetNoi(Guid maNguoiDung, string connectionId);

        IReadOnlyList<string> LayDanhSachKetNoi(Guid maNguoiDung);
    }
}
