using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using MurMur.API.Data;
using MurMur.API.DTOs.ThongBao;
using MurMur.API.Helpers;
using MurMur.API.Hubs;
using MurMur.API.Models;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Services;

public class DichVuThongBao : IDichVuThongBao
{
    private const int KichThuocTrangToiDa = 50;

    private readonly AppDbContext _coSoDuLieu;
    private readonly IDichVuLuuTru _dichVuLuuTru;
    private readonly IHubContext<ChatHub> _hubContext;
    private readonly ILogger<DichVuThongBao> _logger;

    public DichVuThongBao(
        AppDbContext coSoDuLieu,
        IDichVuLuuTru dichVuLuuTru,
        IHubContext<ChatHub> hubContext,
        ILogger<DichVuThongBao> logger)
    {
        _coSoDuLieu = coSoDuLieu;
        _dichVuLuuTru = dichVuLuuTru;
        _hubContext = hubContext;
        _logger = logger;
    }

    // =====================================================
    // 1. LAY DANH SACH THONG BAO CO PHAN TRANG
    // =====================================================

    public async Task<KetQuaDanhSachThongBaoDTO> LayDanhSachAsync(
        Guid maNguoiDung,
        int trang,
        int kichThuocTrang,
        bool chiChuaDoc = false,
        CancellationToken huyBo = default)
    {
        trang = Math.Max(1, trang);
        kichThuocTrang = Math.Clamp(kichThuocTrang, 1, KichThuocTrangToiDa);

        var truyVan = _coSoDuLieu.ThongBaos
            .AsNoTracking()
            .Where(x => x.MaNguoiNhan == maNguoiDung);

        if (chiChuaDoc)
        {
            truyVan = truyVan.Where(x => !x.DaDoc);
        }

        var tongSoKetQua = await truyVan.CountAsync(huyBo);
        var soThongBaoChuaDoc = await LaySoThongBaoChuaDocAsync(maNguoiDung, huyBo);

        var boQua = (int)Math.Min(
            (long)(trang - 1) * kichThuocTrang,
            int.MaxValue);

        var danhSach = await truyVan
            .Include(x => x.NguoiThucHien)
            .OrderByDescending(x => x.NgayTao)
            .ThenByDescending(x => x.MaThongBao)
            .Skip(boQua)
            .Take(kichThuocTrang)
            .ToListAsync(huyBo);

        return new KetQuaDanhSachThongBaoDTO
        {
            DanhSach = danhSach.Select(TaoThongBaoDTO).ToList(),
            Trang = trang,
            KichThuocTrang = kichThuocTrang,
            TongSoKetQua = tongSoKetQua,
            TongSoTrang = (int)Math.Ceiling(tongSoKetQua / (double)kichThuocTrang),
            SoThongBaoChuaDoc = soThongBaoChuaDoc
        };
    }

    // =====================================================
    // 2. DEM THONG BAO CHUA DOC
    // =====================================================

    public Task<int> LaySoThongBaoChuaDocAsync(
        Guid maNguoiDung,
        CancellationToken huyBo = default)
    {
        return _coSoDuLieu.ThongBaos
            .CountAsync(
                x => x.MaNguoiNhan == maNguoiDung && !x.DaDoc,
                huyBo);
    }

    // =====================================================
    // 3. DANH DAU MOT THONG BAO DA DOC
    // =====================================================

    public async Task DanhDauDaDocAsync(
        Guid maNguoiDung,
        Guid maThongBao,
        CancellationToken huyBo = default)
    {
        var thongBao = await _coSoDuLieu.ThongBaos
            .SingleOrDefaultAsync(
                x => x.MaThongBao == maThongBao &&
                     x.MaNguoiNhan == maNguoiDung,
                huyBo);

        if (thongBao == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy thông báo.");
        }

        if (thongBao.DaDoc)
        {
            return;
        }

        thongBao.DaDoc = true;
        await _coSoDuLieu.SaveChangesAsync(huyBo);

        var soChuaDoc = await LaySoThongBaoChuaDocAsync(maNguoiDung, huyBo);

        await PhatSuKienDenNguoiDungAsync(
            maNguoiDung,
            "NotificationRead",
            new
            {
                MaThongBao = maThongBao,
                SoThongBaoChuaDoc = soChuaDoc
            },
            huyBo);

        await PhatSoThongBaoChuaDocAsync(maNguoiDung, soChuaDoc, huyBo);
    }

    // =====================================================
    // 4. DANH DAU TAT CA DA DOC
    // =====================================================

    public async Task<int> DanhDauTatCaDaDocAsync(
        Guid maNguoiDung,
        CancellationToken huyBo = default)
    {
        var soLuongCapNhat = await _coSoDuLieu.ThongBaos
            .Where(x => x.MaNguoiNhan == maNguoiDung && !x.DaDoc)
            .ExecuteUpdateAsync(
                cauHinh => cauHinh.SetProperty(x => x.DaDoc, true),
                huyBo);

        await PhatSuKienDenNguoiDungAsync(
            maNguoiDung,
            "AllNotificationsRead",
            new
            {
                SoThongBaoChuaDoc = 0
            },
            huyBo);

        await PhatSoThongBaoChuaDocAsync(maNguoiDung, 0, huyBo);

        return soLuongCapNhat;
    }

    // =====================================================
    // 5. XOA THONG BAO CUA CHINH NGUOI NHAN
    // =====================================================

    public async Task XoaAsync(
        Guid maNguoiDung,
        Guid maThongBao,
        CancellationToken huyBo = default)
    {
        var thongBao = await _coSoDuLieu.ThongBaos
            .SingleOrDefaultAsync(
                x => x.MaThongBao == maThongBao &&
                     x.MaNguoiNhan == maNguoiDung,
                huyBo);

        if (thongBao == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy thông báo.");
        }

        _coSoDuLieu.ThongBaos.Remove(thongBao);
        await _coSoDuLieu.SaveChangesAsync(huyBo);

        var soChuaDoc = await LaySoThongBaoChuaDocAsync(maNguoiDung, huyBo);

        await PhatSuKienDenNguoiDungAsync(
            maNguoiDung,
            "NotificationDeleted",
            new { MaThongBao = maThongBao },
            huyBo);

        await PhatSoThongBaoChuaDocAsync(maNguoiDung, soChuaDoc, huyBo);
    }

    // =====================================================
    // 6. TAO THONG BAO TU NGHIEP VU TUONG TAC
    // =====================================================

    public async Task TaoThongBaoAsync(
        Guid maNguoiNhan,
        Guid maNguoiThucHien,
        string loaiThongBao,
        Guid? maBaiViet = null,
        Guid? maBinhLuan = null,
        Guid? maLuotChiaSe = null,
        CancellationToken huyBo = default)
    {
        // Không tạo thông báo cho chính người thực hiện.
        if (maNguoiNhan == maNguoiThucHien)
        {
            return;
        }

        KiemTraLoaiThongBao(
            loaiThongBao,
            maBaiViet,
            maBinhLuan,
            maLuotChiaSe);

        if (maNguoiNhan == Guid.Empty || maNguoiThucHien == Guid.Empty)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Thông tin người nhận hoặc người thực hiện không hợp lệ.");
        }

        var taiKhoanHopLe = await _coSoDuLieu.NguoiDungs
            .CountAsync(
                x =>
                    (x.MaNguoiDung == maNguoiNhan ||
                     x.MaNguoiDung == maNguoiThucHien) &&
                    x.DangHoatDong &&
                    x.ThoiDiemXacThucEmail != null,
                huyBo);

        if (taiKhoanHopLe != 2)
        {
            // Không gửi thông báo nếu một trong hai tài khoản đã khóa,
            // chưa xác thực hoặc không còn tồn tại.
            return;
        }

        var thongBao = new ThongBao
        {
            MaThongBao = Guid.NewGuid(),
            MaNguoiNhan = maNguoiNhan,
            MaNguoiThucHien = maNguoiThucHien,
            LoaiThongBao = loaiThongBao,
            MaBaiViet = maBaiViet,
            MaBinhLuan = maBinhLuan,
            MaLuotChiaSe = maLuotChiaSe,
            DaDoc = false,
            NgayTao = DateTime.UtcNow
        };

        _coSoDuLieu.ThongBaos.Add(thongBao);
        await _coSoDuLieu.SaveChangesAsync(huyBo);

        // Tải actor để tạo DTO; chỉ phát realtime sau khi DB lưu thành công.
        var thongBaoDaLuu = await _coSoDuLieu.ThongBaos
            .AsNoTracking()
            .Include(x => x.NguoiThucHien)
            .SingleAsync(x => x.MaThongBao == thongBao.MaThongBao, huyBo);

        var duLieu = TaoThongBaoDTO(thongBaoDaLuu);

        await PhatSuKienDenNguoiDungAsync(
            maNguoiNhan,
            "NewNotification",
            duLieu,
            huyBo);

        var soChuaDoc = await LaySoThongBaoChuaDocAsync(maNguoiNhan, huyBo);
        await PhatSoThongBaoChuaDocAsync(maNguoiNhan, soChuaDoc, huyBo);
    }

    // =====================================================
    // 7. KIEM TRA LOAI VA DOI TUONG THONG BAO
    // =====================================================

    private static void KiemTraLoaiThongBao(
        string loaiThongBao,
        Guid? maBaiViet,
        Guid? maBinhLuan,
        Guid? maLuotChiaSe)
    {
        var hopLe = loaiThongBao switch
        {
            "theo_doi" =>
                maBaiViet == null && maBinhLuan == null && maLuotChiaSe == null,

            "thich_bai_viet" =>
                maBaiViet != null && maBinhLuan == null && maLuotChiaSe == null,

            "binh_luan_bai_viet" or "tra_loi_binh_luan" or "cam_xuc_binh_luan" =>
                maBaiViet != null && maBinhLuan != null && maLuotChiaSe == null,

            "chia_se_bai_viet" =>
                maBaiViet != null && maBinhLuan == null && maLuotChiaSe != null,

            _ => false
        };

        if (!hopLe)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Loại thông báo hoặc đối tượng liên quan không hợp lệ.");
        }
    }

    // =====================================================
    // 8. CHUYEN ENTITY SANG DTO
    // =====================================================

    private ThongBaoResponseDTO TaoThongBaoDTO(ThongBao thongBao)
    {
        return new ThongBaoResponseDTO
        {
            MaThongBao = thongBao.MaThongBao,
            MaNguoiThucHien = thongBao.MaNguoiThucHien,
            TenNguoiThucHien = thongBao.NguoiThucHien.TenDangNhap,
            HoTenNguoiThucHien = thongBao.NguoiThucHien.HoTen,
            DuongDanAnhDaiDien = _dichVuLuuTru.TaoUrlCongKhai(
                thongBao.NguoiThucHien.DuongDanAnhDaiDien),
            LoaiThongBao = thongBao.LoaiThongBao,
            NoiDungHienThi = TaoNoiDungHienThi(thongBao.LoaiThongBao),
            MaBaiViet = thongBao.MaBaiViet,
            MaBinhLuan = thongBao.MaBinhLuan,
            MaLuotChiaSe = thongBao.MaLuotChiaSe,
            DaDoc = thongBao.DaDoc,
            NgayTao = thongBao.NgayTao
        };
    }

    private static string TaoNoiDungHienThi(string loaiThongBao)
    {
        return loaiThongBao switch
        {
            "theo_doi" => "đã bắt đầu theo dõi bạn.",
            "thich_bai_viet" => "đã thích bài viết của bạn.",
            "binh_luan_bai_viet" => "đã bình luận bài viết của bạn.",
            "tra_loi_binh_luan" => "đã trả lời bình luận của bạn.",
            "cam_xuc_binh_luan" => "đã bày tỏ cảm xúc về bình luận của bạn.",
            "chia_se_bai_viet" => "đã chia sẻ bài viết của bạn.",
            _ => "đã tương tác với bạn."
        };
    }

    // =====================================================
    // 9. PHAT CAP NHAT SO THONG BAO CHUA DOC
    // =====================================================

    private Task PhatSoThongBaoChuaDocAsync(
        Guid maNguoiDung,
        int soLuong,
        CancellationToken huyBo)
    {
        return PhatSuKienDenNguoiDungAsync(
            maNguoiDung,
            "UnreadNotificationCountChanged",
            new { SoThongBaoChuaDoc = soLuong },
            huyBo);
    }

    private async Task PhatSuKienDenNguoiDungAsync(
        Guid maNguoiDung,
        string tenSuKien,
        object duLieu,
        CancellationToken huyBo)
    {
        try
        {
            await _hubContext.Clients
                .User(maNguoiDung.ToString())
                .SendAsync(tenSuKien, duLieu, huyBo);
        }
        catch (OperationCanceledException) when (huyBo.IsCancellationRequested)
        {
            // DB đã lưu hoặc cập nhật; không báo request thất bại chỉ vì
            // kết nối SignalR đã ngắt.
        }
        catch (Exception loi)
        {
            _logger.LogWarning(
                loi,
                "Khong the phat su kien SignalR {TenSuKien} den nguoi dung {MaNguoiDung}.",
                tenSuKien,
                maNguoiDung);
        }
    }
}
