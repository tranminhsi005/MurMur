
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;

using MurMur.API.Data;
using MurMur.API.Helpers;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Hubs
{
    [Authorize]
    public class ChatHub : Hub
    {
        private readonly AppDbContext _coSoDuLieu;
        private readonly IQuanLyKetNoiSignalR _quanLyKetNoi;

        public ChatHub(
            AppDbContext coSoDuLieu,
            IQuanLyKetNoiSignalR quanLyKetNoi)
        {
            _coSoDuLieu = coSoDuLieu;
            _quanLyKetNoi = quanLyKetNoi;
        }

        // Khi kết nối SignalR thành công
        public override async Task OnConnectedAsync()
        {
            Guid maNguoiDung = LayMaNguoiDung();

            if (maNguoiDung == Guid.Empty)
            {
                Context.Abort();
                return;
            }

            // Chỉ cho phép tài khoản đang hoạt động và đã xác thực email
            bool taiKhoanHopLe = await _coSoDuLieu.NguoiDungs
                .AsNoTracking()
                .AnyAsync(x =>
                    x.MaNguoiDung == maNguoiDung &&
                    x.DangHoatDong &&
                    x.ThoiDiemXacThucEmail != null);

            if (!taiKhoanHopLe)
            {
                Context.Abort();
                return;
            }

            // Kiểm tra đây có phải kết nối đầu tiên của người dùng không
            bool laKetNoiDauTien =
                _quanLyKetNoi.LayDanhSachKetNoi(maNguoiDung).Count == 0;

            // Lưu Connection ID
            _quanLyKetNoi.ThemKetNoi(maNguoiDung, Context.ConnectionId);

            // Lấy tất cả cuộc trò chuyện mà người dùng đang là thành viên
            var danhSachMaCuocTroChuyen =
                await _coSoDuLieu.ThanhVienCuocTroChuyens
                    .AsNoTracking()
                    .Where(x =>
                        x.MaNguoiDung == maNguoiDung &&
                        x.ThoiDiemRoi == null)
                    .Select(x => x.MaCuocTroChuyen)
                    .Distinct()
                    .ToListAsync();

            // Tự động tham gia các Group tương ứng
            foreach (var maCuocTroChuyen in danhSachMaCuocTroChuyen)
            {
                string tenNhom =
                    TenNhomSignalR.TaoNhomCuocTroChuyen(maCuocTroChuyen);

                await Groups.AddToGroupAsync(
                    Context.ConnectionId,
                    tenNhom);
            }

            // Nếu là kết nối đầu tiên thì thông báo Online
            if (laKetNoiDauTien)
            {
                foreach (var maCuocTroChuyen in danhSachMaCuocTroChuyen)
                {
                    string tenNhom =
                        TenNhomSignalR.TaoNhomCuocTroChuyen(maCuocTroChuyen);

                    await Clients.OthersInGroup(tenNhom).SendAsync(
                        SuKienChat.NguoiDungOnline,
                        new
                        {
                            maNguoiDung = maNguoiDung
                        });
                }
            }

            await base.OnConnectedAsync();
        }

        // Khi người dùng mất kết nối
        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            Guid maNguoiDung = LayMaNguoiDung();

            if (maNguoiDung != Guid.Empty)
            {
                var danhSachKetNoi =
                    _quanLyKetNoi.LayDanhSachKetNoi(maNguoiDung);

                // Chỉ báo Offline khi đây là kết nối cuối cùng
                bool laKetNoiCuoiCung = danhSachKetNoi.Count <= 1;

                if (laKetNoiCuoiCung)
                {
                    var danhSachMaCuocTroChuyen =
                        await _coSoDuLieu.ThanhVienCuocTroChuyens
                            .AsNoTracking()
                            .Where(x =>
                                x.MaNguoiDung == maNguoiDung &&
                                x.ThoiDiemRoi == null)
                            .Select(x => x.MaCuocTroChuyen)
                            .Distinct()
                            .ToListAsync();

                    foreach (var maCuocTroChuyen in danhSachMaCuocTroChuyen)
                    {
                        string tenNhom =
                            TenNhomSignalR.TaoNhomCuocTroChuyen(maCuocTroChuyen);

                        await Clients.OthersInGroup(tenNhom).SendAsync(
                            SuKienChat.NguoiDungOffline,
                            new
                            {
                                maNguoiDung = maNguoiDung
                            });
                    }
                }

                _quanLyKetNoi.XoaKetNoi(
                    maNguoiDung,
                    Context.ConnectionId);
            }

            await base.OnDisconnectedAsync(exception);
        }

        // Khi người dùng bắt đầu nhập tin nhắn
        public async Task BatDauNhap(Guid maCuocTroChuyen)
        {
            Guid maNguoiDung = LayMaNguoiDung();

            await KiemTraThanhVienAsync(
                maCuocTroChuyen,
                maNguoiDung);

            string tenNhom =
                TenNhomSignalR.TaoNhomCuocTroChuyen(maCuocTroChuyen);

            await Clients.OthersInGroup(tenNhom).SendAsync(
                SuKienChat.NguoiDungDangNhap,
                new
                {
                    maCuocTroChuyen = maCuocTroChuyen,
                    maNguoiDung = maNguoiDung
                });
        }

        // Khi người dùng ngừng nhập tin nhắn
        public async Task NgungNhap(Guid maCuocTroChuyen)
        {
            Guid maNguoiDung = LayMaNguoiDung();

            await KiemTraThanhVienAsync(
                maCuocTroChuyen,
                maNguoiDung);

            string tenNhom =
                TenNhomSignalR.TaoNhomCuocTroChuyen(maCuocTroChuyen);

            await Clients.OthersInGroup(tenNhom).SendAsync(
                SuKienChat.NguoiDungNgungNhap,
                new
                {
                    maCuocTroChuyen = maCuocTroChuyen,
                    maNguoiDung = maNguoiDung
                });
        }

        // Lấy ID người dùng từ JWT
        private Guid LayMaNguoiDung()
        {
            string? giaTriMaNguoiDung =
                Context.User?.FindFirst("ma_nguoi_dung")?.Value;

            if (string.IsNullOrEmpty(giaTriMaNguoiDung))
            {
                giaTriMaNguoiDung =
                    Context.User?.FindFirst("sub")?.Value;
            }

            if (Guid.TryParse(giaTriMaNguoiDung, out Guid maNguoiDung))
            {
                return maNguoiDung;
            }

            return Guid.Empty;
        }

        // Kiểm tra quyền truy cập cuộc trò chuyện
        private async Task KiemTraThanhVienAsync(
            Guid maCuocTroChuyen,
            Guid maNguoiDung)
        {
            if (maNguoiDung == Guid.Empty)
            {
                throw new HubException("Không xác định được tài khoản.");
            }

            bool laThanhVien = await _coSoDuLieu.ThanhVienCuocTroChuyens
                .AsNoTracking()
                .AnyAsync(x =>
                    x.MaCuocTroChuyen == maCuocTroChuyen &&
                    x.MaNguoiDung == maNguoiDung &&
                    x.ThoiDiemRoi == null &&
                    x.NguoiDung.DangHoatDong &&
                    x.NguoiDung.ThoiDiemXacThucEmail != null);

            if (!laThanhVien)
            {
                throw new HubException(
                    "Bạn không có quyền truy cập cuộc trò chuyện này.");
            }
        }
    }
}
