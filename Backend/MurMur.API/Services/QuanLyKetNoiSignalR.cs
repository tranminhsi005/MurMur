
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Services
{
    public class QuanLyKetNoiSignalR : IQuanLyKetNoiSignalR
    {
        private readonly Dictionary<Guid, HashSet<string>> _danhSachKetNoi = new();

        private readonly object _khoa = new();

        public void ThemKetNoi(Guid maNguoiDung, string connectionId)
        {
            lock (_khoa)
            {
                if (!_danhSachKetNoi.ContainsKey(maNguoiDung))
                {
                    _danhSachKetNoi[maNguoiDung] = new HashSet<string>();
                }

                _danhSachKetNoi[maNguoiDung].Add(connectionId);
            }
        }

        public void XoaKetNoi(Guid maNguoiDung, string connectionId)
        {
            lock (_khoa)
            {
                if (!_danhSachKetNoi.ContainsKey(maNguoiDung))
                {
                    return;
                }

                _danhSachKetNoi[maNguoiDung].Remove(connectionId);

                if (_danhSachKetNoi[maNguoiDung].Count == 0)
                {
                    _danhSachKetNoi.Remove(maNguoiDung);
                }
            }
        }

        public IReadOnlyList<string> LayDanhSachKetNoi(Guid maNguoiDung)
        {
            lock (_khoa)
            {
                if (!_danhSachKetNoi.ContainsKey(maNguoiDung))
                {
                    return new List<string>();
                }

                return _danhSachKetNoi[maNguoiDung].ToList();
            }
        }
    }
}
