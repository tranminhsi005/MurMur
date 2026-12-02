
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using MurMur.API.Data;
using MurMur.API.DTOs.TheoDoi;
using MurMur.API.Helpers;
using MurMur.API.Models;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Services;

public class DichVuTheoDoi : IDichVuTheoDoi
{
    private readonly AppDbContext _coSoDuLieu;
    private readonly IDichVuLuuTru _dichVuLuuTru;
    private readonly IDichVuThongBao _dichVuThongBao;
    private readonly ILogger<DichVuTheoDoi> _logger;

    private const int KichThuocTrangToiDa = 30;

    public DichVuTheoDoi(
        AppDbContext coSoDuLieu,
        IDichVuLuuTru dichVuLuuTru,
        IDichVuThongBao dichVuThongBao,
        ILogger<DichVuTheoDoi> logger)
    {
        _coSoDuLieu = coSoDuLieu;
        _dichVuLuuTru = dichVuLuuTru;
        _dichVuThongBao = dichVuThongBao;
        _logger = logger;
    }

    // =====================================================
    // 1. THEO DOI NGUOI DUNG
    // =====================================================

    public async Task<TrangThaiTheoDoiDTO> TheoDoiAsync(
        Guid maNguoiTheoDoi,
        string tenDangNhap,
        CancellationToken huyBo = default)
    {
        // Kiểm tra tài khoản đang đăng nhập.
        await KiemTraNguoiDungAsync(
            maNguoiTheoDoi,
            huyBo);

        // Tìm tài khoản muốn theo dõi.
        var nguoiDuocTheoDoi = await LayNguoiDungTheoTenDangNhapAsync(
            tenDangNhap,
            huyBo);

        // Không cho phép tự theo dõi chính mình.
        if (maNguoiTheoDoi == nguoiDuocTheoDoi.MaNguoiDung)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Bạn không thể tự theo dõi chính mình.");
        }

        // Kiểm tra quan hệ đã tồn tại chưa.
        var daTheoDoi = await _coSoDuLieu.LuotTheoDois
            .AnyAsync(
                x =>
                    x.MaNguoiTheoDoi == maNguoiTheoDoi &&
                    x.MaNguoiDuocTheoDoi == nguoiDuocTheoDoi.MaNguoiDung,
                huyBo);

        var daTaoMoi = false;

        if (!daTheoDoi)
        {
            var luotTheoDoi = new LuotTheoDoi
            {
                MaNguoiTheoDoi = maNguoiTheoDoi,
                MaNguoiDuocTheoDoi = nguoiDuocTheoDoi.MaNguoiDung,
                NgayTao = DateTime.UtcNow
            };

            _coSoDuLieu.LuotTheoDois.Add(luotTheoDoi);

            try
            {
                await _coSoDuLieu.SaveChangesAsync(huyBo);
                daTaoMoi = true;
            }
            catch (DbUpdateException)
            {
                // Xử lý trường hợp hai request theo dõi
                // cùng được gửi đến tại một thời điểm.
                _coSoDuLieu.Entry(luotTheoDoi).State =
                    EntityState.Detached;

                var quanHeDaTonTai = await _coSoDuLieu.LuotTheoDois
                    .AnyAsync(
                        x =>
                            x.MaNguoiTheoDoi == maNguoiTheoDoi &&
                            x.MaNguoiDuocTheoDoi ==
                                nguoiDuocTheoDoi.MaNguoiDung,
                        huyBo);

                if (!quanHeDaTonTai)
                {
                    throw;
                }
            }
        }

        if (daTaoMoi)
        {
            try
            {
                await _dichVuThongBao.TaoThongBaoAsync(
                    nguoiDuocTheoDoi.MaNguoiDung,
                    maNguoiTheoDoi,
                    "theo_doi",
                    huyBo: huyBo);
            }
            catch (Exception loi) when (loi is not OperationCanceledException || !huyBo.IsCancellationRequested)
            {
                _logger.LogWarning(
                    loi,
                    "Không thể tạo thông báo theo dõi từ {MaNguoiTheoDoi} đến {MaNguoiDuocTheoDoi}.",
                    maNguoiTheoDoi,
                    nguoiDuocTheoDoi.MaNguoiDung);
            }
        }

        return await TaoTrangThaiTheoDoiAsync(
            maNguoiTheoDoi,
            nguoiDuocTheoDoi,
            huyBo);
    }

    // =====================================================
    // 2. BO THEO DOI NGUOI DUNG
    // =====================================================

    public async Task<TrangThaiTheoDoiDTO> BoTheoDoiAsync(
        Guid maNguoiTheoDoi,
        string tenDangNhap,
        CancellationToken huyBo = default)
    {
        await KiemTraNguoiDungAsync(
            maNguoiTheoDoi,
            huyBo);

        var nguoiDuocTheoDoi = await LayNguoiDungTheoTenDangNhapAsync(
            tenDangNhap,
            huyBo);

        if (maNguoiTheoDoi == nguoiDuocTheoDoi.MaNguoiDung)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Bạn không thể bỏ theo dõi chính mình.");
        }

        var luotTheoDoi = await _coSoDuLieu.LuotTheoDois
            .SingleOrDefaultAsync(
                x =>
                    x.MaNguoiTheoDoi == maNguoiTheoDoi &&
                    x.MaNguoiDuocTheoDoi == nguoiDuocTheoDoi.MaNguoiDung,
                huyBo);

        if (luotTheoDoi != null)
        {
            _coSoDuLieu.LuotTheoDois.Remove(luotTheoDoi);

            await _coSoDuLieu.SaveChangesAsync(huyBo);
        }

        return await TaoTrangThaiTheoDoiAsync(
            maNguoiTheoDoi,
            nguoiDuocTheoDoi,
            huyBo);
    }

    // =====================================================
    // 3. LAY DANH SACH NGUOI THEO DOI
    // =====================================================

    public async Task<KetQuaDanhSachTheoDoiDTO>
        LayDanhSachNguoiTheoDoiAsync(
            string tenDangNhap,
            Guid? maNguoiXem,
            int trang,
            int kichThuocTrang,
            CancellationToken huyBo = default)
    {
        var nguoiDung = await LayNguoiDungTheoTenDangNhapAsync(
            tenDangNhap,
            huyBo);

        trang = Math.Max(1, trang);

        kichThuocTrang = Math.Clamp(
            kichThuocTrang,
            1,
            KichThuocTrangToiDa);

        // Người theo dõi tài khoản có username tương ứng.
        var truyVan = _coSoDuLieu.LuotTheoDois
            .Where(x =>
                x.MaNguoiDuocTheoDoi == nguoiDung.MaNguoiDung &&
                x.NguoiTheoDoi.DangHoatDong &&
                x.NguoiTheoDoi.ThoiDiemXacThucEmail != null);

        var tongSoKetQua = await truyVan.CountAsync(huyBo);

        var danhSachQuanHe = await truyVan
            .AsNoTracking()
            .Include(x => x.NguoiTheoDoi)
            .OrderByDescending(x => x.NgayTao)
            .ThenByDescending(x => x.MaNguoiTheoDoi)
            .Skip((trang - 1) * kichThuocTrang)
            .Take(kichThuocTrang)
            .ToListAsync(huyBo);

        var danhSachTam = danhSachQuanHe
            .Select(x => (
                NguoiDung: x.NguoiTheoDoi,
                NgayTheoDoi: x.NgayTao))
            .ToList();

        return await TaoKetQuaDanhSachAsync(
            danhSachTam,
            tongSoKetQua,
            trang,
            kichThuocTrang,
            maNguoiXem,
            huyBo);
    }

    // =====================================================
    // 4. LAY DANH SACH DANG THEO DOI
    // =====================================================

    public async Task<KetQuaDanhSachTheoDoiDTO>
        LayDanhSachDangTheoDoiAsync(
            string tenDangNhap,
            Guid? maNguoiXem,
            int trang,
            int kichThuocTrang,
            CancellationToken huyBo = default)
    {
        var nguoiDung = await LayNguoiDungTheoTenDangNhapAsync(
            tenDangNhap,
            huyBo);

        trang = Math.Max(1, trang);

        kichThuocTrang = Math.Clamp(
            kichThuocTrang,
            1,
            KichThuocTrangToiDa);

        // Những tài khoản mà người dùng này đang theo dõi.
        var truyVan = _coSoDuLieu.LuotTheoDois
            .Where(x =>
                x.MaNguoiTheoDoi == nguoiDung.MaNguoiDung &&
                x.NguoiDuocTheoDoi.DangHoatDong &&
                x.NguoiDuocTheoDoi.ThoiDiemXacThucEmail != null);

        var tongSoKetQua = await truyVan.CountAsync(huyBo);

        var danhSachQuanHe = await truyVan
            .AsNoTracking()
            .Include(x => x.NguoiDuocTheoDoi)
            .OrderByDescending(x => x.NgayTao)
            .ThenByDescending(x => x.MaNguoiDuocTheoDoi)
            .Skip((trang - 1) * kichThuocTrang)
            .Take(kichThuocTrang)
            .ToListAsync(huyBo);

        var danhSachTam = danhSachQuanHe
            .Select(x => (
                NguoiDung: x.NguoiDuocTheoDoi,
                NgayTheoDoi: x.NgayTao))
            .ToList();

        return await TaoKetQuaDanhSachAsync(
            danhSachTam,
            tongSoKetQua,
            trang,
            kichThuocTrang,
            maNguoiXem,
            huyBo);
    }

    // =====================================================
    // 5. KIEM TRA TAI KHOAN DANG DANG NHAP
    // =====================================================

    private async Task KiemTraNguoiDungAsync(
        Guid maNguoiDung,
        CancellationToken huyBo)
    {
        var tonTai = await _coSoDuLieu.NguoiDungs
            .AnyAsync(
                x =>
                    x.MaNguoiDung == maNguoiDung &&
                    x.DangHoatDong &&
                    x.ThoiDiemXacThucEmail != null,
                huyBo);

        if (!tonTai)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy tài khoản đang hoạt động.");
        }
    }

    // =====================================================
    // 6. LAY NGUOI DUNG THEO USERNAME
    // =====================================================


    private async Task<NguoiDung> LayNguoiDungTheoTenDangNhapAsync(
        string tenDangNhap,
        CancellationToken huyBo)
    {
        if (string.IsNullOrWhiteSpace(tenDangNhap))
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Tên đăng nhập không hợp lệ.");
        }

        var tenDangNhapChuan = tenDangNhap
            .Trim()
            .ToLowerInvariant();

        var nguoiDung = await _coSoDuLieu.NguoiDungs
            .AsNoTracking()
            .SingleOrDefaultAsync(
                x =>
                    x.TenDangNhap == tenDangNhapChuan &&
                    x.DangHoatDong &&
                    x.ThoiDiemXacThucEmail != null,
                huyBo);

        if (nguoiDung == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy người dùng.");
        }

        return nguoiDung;
    }

    // =====================================================
    // 7. TAO TRANG THAI THEO DOI
    // =====================================================

    private async Task<TrangThaiTheoDoiDTO> TaoTrangThaiTheoDoiAsync(
        Guid maNguoiTheoDoi,
        NguoiDung nguoiDuocTheoDoi,
        CancellationToken huyBo)
    {
        var dangTheoDoi = await _coSoDuLieu.LuotTheoDois
            .AnyAsync(
                x =>
                    x.MaNguoiTheoDoi == maNguoiTheoDoi &&
                    x.MaNguoiDuocTheoDoi == nguoiDuocTheoDoi.MaNguoiDung,
                huyBo);

        var soNguoiTheoDoi = await _coSoDuLieu.LuotTheoDois
            .CountAsync(
                x => x.MaNguoiDuocTheoDoi ==
                    nguoiDuocTheoDoi.MaNguoiDung,
                huyBo);

        var soDangTheoDoi = await _coSoDuLieu.LuotTheoDois
            .CountAsync(
                x => x.MaNguoiTheoDoi ==
                    nguoiDuocTheoDoi.MaNguoiDung,
                huyBo);

        return new TrangThaiTheoDoiDTO
        {
            MaNguoiDung = nguoiDuocTheoDoi.MaNguoiDung,
            TenDangNhap = nguoiDuocTheoDoi.TenDangNhap,
            DangTheoDoi = dangTheoDoi,
            SoNguoiTheoDoi = soNguoiTheoDoi,
            SoDangTheoDoi = soDangTheoDoi
        };
    }

    // =====================================================
    // 8. TAO KET QUA DANH SACH THEO DOI
    // =====================================================

    private async Task<KetQuaDanhSachTheoDoiDTO>
        TaoKetQuaDanhSachAsync(
            List<(NguoiDung NguoiDung, DateTime NgayTheoDoi)> danhSachTam,
            int tongSoKetQua,
            int trang,
            int kichThuocTrang,
            Guid? maNguoiXem,
            CancellationToken huyBo)
    {
        var danhSachMaNguoiDung = danhSachTam
            .Select(x => x.NguoiDung.MaNguoiDung)
            .Distinct()
            .ToList();

        // Các tài khoản mà người đang xem đã theo dõi.
        var danhSachDangTheoDoi = new HashSet<Guid>();

        if (maNguoiXem.HasValue &&
            danhSachMaNguoiDung.Count > 0)
        {
            danhSachDangTheoDoi = await _coSoDuLieu.LuotTheoDois
                .Where(x =>
                    x.MaNguoiTheoDoi == maNguoiXem.Value &&
                    danhSachMaNguoiDung.Contains(
                        x.MaNguoiDuocTheoDoi))
                .Select(x => x.MaNguoiDuocTheoDoi)
                .ToHashSetAsync(huyBo);
        }

        var danhSachDTO = new List<NguoiDungTheoDoiDTO>();

        foreach (var muc in danhSachTam)
        {
            var nguoiDung = muc.NguoiDung;

            danhSachDTO.Add(new NguoiDungTheoDoiDTO
            {
                MaNguoiDung = nguoiDung.MaNguoiDung,
                TenDangNhap = nguoiDung.TenDangNhap,
                HoTen = nguoiDung.HoTen,
                TieuSu = nguoiDung.TieuSu,

                AnhDaiDienUrl =
                    _dichVuLuuTru.TaoUrlCongKhai(
                        nguoiDung.DuongDanAnhDaiDien),

                DangTheoDoi = danhSachDangTheoDoi.Contains(
                    nguoiDung.MaNguoiDung),

                NgayTheoDoi = muc.NgayTheoDoi
            });
        }

        return new KetQuaDanhSachTheoDoiDTO
        {
            DanhSach = danhSachDTO,
            Trang = trang,
            KichThuocTrang = kichThuocTrang,
            TongSoKetQua = tongSoKetQua,
            TongSoTrang = (int)Math.Ceiling(
                tongSoKetQua / (double)kichThuocTrang)
        };
    }
}
