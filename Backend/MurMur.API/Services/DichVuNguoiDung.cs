using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using MurMur.API.Data;
using MurMur.API.DTOs.NguoiDung;
using MurMur.API.Helpers;
using MurMur.API.Models;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Services;

public class DichVuNguoiDung : IDichVuNguoiDung
{
    private readonly AppDbContext _coSoDuLieu;
    private readonly IDichVuLuuTru _dichVuLuuTru;
    private readonly ILogger<DichVuNguoiDung> _boGhiLog;

    public DichVuNguoiDung(
        AppDbContext coSoDuLieu,
        IDichVuLuuTru dichVuLuuTru,
        ILogger<DichVuNguoiDung> boGhiLog)
    {
        _coSoDuLieu = coSoDuLieu;
        _dichVuLuuTru = dichVuLuuTru;
        _boGhiLog = boGhiLog;
    }

    // =====================================================
    // 1. LAY HO SO CUA TOI
    // =====================================================

    public async Task<HoSoNguoiDungDTO> LayHoSoCuaToiAsync(
        Guid maNguoiDung,
        CancellationToken huyBo = default)
    {
        var nguoiDung = await _coSoDuLieu.NguoiDungs
            .AsNoTracking()
            .SingleOrDefaultAsync(
                x => x.MaNguoiDung == maNguoiDung &&
                     x.DangHoatDong &&
                     x.ThoiDiemXacThucEmail != null,
                huyBo);

        if (nguoiDung == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy tài khoản đang hoạt động.");
        }

        return await TaoHoSoDTOAsync(
            nguoiDung,
            true,
            huyBo);
    }

    // =====================================================
    // 2. LAY HO SO THEO USERNAME
    // =====================================================

    public async Task<HoSoNguoiDungDTO> LayHoSoTheoTenDangNhapAsync(
        string tenDangNhap,
        Guid? maNguoiXem,
        CancellationToken huyBo = default)
    {
        var tenDangNhapChuan = tenDangNhap.Trim().ToLowerInvariant();

        var nguoiDung = await _coSoDuLieu.NguoiDungs
            .AsNoTracking()
            .SingleOrDefaultAsync(
                x => x.TenDangNhap == tenDangNhapChuan &&
                     x.DangHoatDong &&
                     x.ThoiDiemXacThucEmail != null,
                huyBo);

        if (nguoiDung == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy người dùng.");
        }

        var laTaiKhoanCuaToi =
        maNguoiXem.HasValue &&
        maNguoiXem.Value == nguoiDung.MaNguoiDung;

            var dangTheoDoi = false;

            if (maNguoiXem.HasValue && !laTaiKhoanCuaToi)
            {
                dangTheoDoi = await _coSoDuLieu.LuotTheoDois
                    .AnyAsync(
                        x =>
                            x.MaNguoiTheoDoi == maNguoiXem.Value &&
                            x.MaNguoiDuocTheoDoi == nguoiDung.MaNguoiDung,
                        huyBo);
            }

            return await TaoHoSoDTOAsync(
                nguoiDung,
                laTaiKhoanCuaToi,
                huyBo,
                dangTheoDoi);
    }

    // =====================================================
    // 3. CAP NHAT HO SO
    // =====================================================

    public async Task<HoSoNguoiDungDTO> CapNhatHoSoAsync(
        Guid maNguoiDung,
        CapNhatHoSoDTO duLieu,
        CancellationToken huyBo = default)
    {
        var nguoiDung = await LayNguoiDungCanCapNhatAsync(
            maNguoiDung,
            huyBo);

        var hoTen = duLieu.HoTen.Trim();

        if (hoTen.Length == 0 || hoTen.Length > 100)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Họ tên phải có từ 1 đến 100 ký tự.");
        }

        var tieuSu = string.IsNullOrWhiteSpace(duLieu.TieuSu)
            ? null
            : duLieu.TieuSu.Trim();

        if (tieuSu != null && tieuSu.Length > 500)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Tiểu sử không được vượt quá 500 ký tự.");
        }

        nguoiDung.HoTen = hoTen;
        nguoiDung.TieuSu = tieuSu;
        nguoiDung.NgayCapNhat = DateTime.UtcNow;

        await _coSoDuLieu.SaveChangesAsync(huyBo);

        return await TaoHoSoDTOAsync(
            nguoiDung,
            true,
            huyBo);
    }

    // =====================================================
    // 4. CAP NHAT AVATAR
    // =====================================================

    public Task<HoSoNguoiDungDTO> CapNhatAnhDaiDienAsync(
        Guid maNguoiDung,
        IFormFile tep,
        CancellationToken huyBo = default)
    {
        return CapNhatAnhAsync(
            maNguoiDung,
            tep,
            true,
            huyBo);
    }

    // =====================================================
    // 5. CAP NHAT COVER
    // =====================================================

    public Task<HoSoNguoiDungDTO> CapNhatAnhBiaAsync(
        Guid maNguoiDung,
        IFormFile tep,
        CancellationToken huyBo = default)
    {
        return CapNhatAnhAsync(
            maNguoiDung,
            tep,
            false,
            huyBo);
    }

    private async Task<HoSoNguoiDungDTO> CapNhatAnhAsync(
        Guid maNguoiDung,
        IFormFile tep,
        bool laAnhDaiDien,
        CancellationToken huyBo)
    {
        var nguoiDung = await LayNguoiDungCanCapNhatAsync(
            maNguoiDung,
            huyBo);

        var duongDanCu = laAnhDaiDien
            ? nguoiDung.DuongDanAnhDaiDien
            : nguoiDung.DuongDanAnhBia;

        var thuMuc = laAnhDaiDien
            ? "anh_dai_dien"
            : "anh_bia";

        // Upload file moi truoc, chua xoa file cu.
        var tepMoi = await _dichVuLuuTru.TaiAnhLenAsync(
            thuMuc,
            maNguoiDung,
            tep,
            huyBo);

        if (laAnhDaiDien)
        {
            nguoiDung.DuongDanAnhDaiDien = tepMoi.DuongDanLuuTru;
        }
        else
        {
            nguoiDung.DuongDanAnhBia = tepMoi.DuongDanLuuTru;
        }

        nguoiDung.NgayCapNhat = DateTime.UtcNow;

        try
        {
            await _coSoDuLieu.SaveChangesAsync(huyBo);
        }
        catch
        {
            // Neu DB khong luu duoc, don file moi vua upload.
            await ThuXoaFileAnToanAsync(
                tepMoi.DuongDanLuuTru);

            throw;
        }

        // DB da tro den file moi; xoa file cu sau khi luu thanh cong.
        if (!string.IsNullOrWhiteSpace(duongDanCu))
        {
            await ThuXoaFileAnToanAsync(duongDanCu);
        }

        return await TaoHoSoDTOAsync(
            nguoiDung,
            true,
            huyBo);
    }

    // =====================================================
    // 6. XOA AVATAR
    // =====================================================

    public Task<HoSoNguoiDungDTO> XoaAnhDaiDienAsync(
        Guid maNguoiDung,
        CancellationToken huyBo = default)
    {
        return XoaAnhAsync(maNguoiDung, true, huyBo);
    }

    // =====================================================
    // 7. XOA COVER
    // =====================================================

    public Task<HoSoNguoiDungDTO> XoaAnhBiaAsync(
        Guid maNguoiDung,
        CancellationToken huyBo = default)
    {
        return XoaAnhAsync(maNguoiDung, false, huyBo);
    }

    private async Task<HoSoNguoiDungDTO> XoaAnhAsync(
        Guid maNguoiDung,
        bool laAnhDaiDien,
        CancellationToken huyBo)
    {
        var nguoiDung = await LayNguoiDungCanCapNhatAsync(
            maNguoiDung,
            huyBo);

        var duongDanCu = laAnhDaiDien
            ? nguoiDung.DuongDanAnhDaiDien
            : nguoiDung.DuongDanAnhBia;

        if (laAnhDaiDien)
        {
            nguoiDung.DuongDanAnhDaiDien = null;
        }
        else
        {
            nguoiDung.DuongDanAnhBia = null;
        }

        nguoiDung.NgayCapNhat = DateTime.UtcNow;

        await _coSoDuLieu.SaveChangesAsync(huyBo);

        if (!string.IsNullOrWhiteSpace(duongDanCu))
        {
            await ThuXoaFileAnToanAsync(duongDanCu);
        }

        return await TaoHoSoDTOAsync(
            nguoiDung,
            true,
            huyBo);
    }

    // =====================================================
    // 8. TIM KIEM NGUOI DUNG
    // =====================================================

    public async Task<KetQuaTimKiemNguoiDungDTO> TimKiemNguoiDungAsync(
        string tuKhoa,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo = default)
    {
        var tuKhoaChuan = (tuKhoa ?? string.Empty).Trim().ToLowerInvariant();

        if (tuKhoaChuan.Length < 2)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Từ khóa tìm kiếm phải có ít nhất 2 ký tự.");
        }

        if (tuKhoaChuan.Length > 50)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Từ khóa tìm kiếm không được vượt quá 50 ký tự.");
        }

        trang = Math.Max(1, trang);
        kichThuocTrang = Math.Clamp(kichThuocTrang, 1, 30);

        var truyVan = _coSoDuLieu.NguoiDungs
            .AsNoTracking()
            .Where(x =>
                x.DangHoatDong &&
                x.ThoiDiemXacThucEmail != null &&
                (x.TenDangNhap.Contains(tuKhoaChuan) ||
                 x.HoTen.ToLower().Contains(tuKhoaChuan)));

        var tongSoKetQua = await truyVan.CountAsync(huyBo);

        var duLieu = await truyVan
            .OrderBy(x => x.TenDangNhap)
            .Skip((trang - 1) * kichThuocTrang)
            .Take(kichThuocTrang)
            .Select(x => new
            {
                x.MaNguoiDung,
                x.TenDangNhap,
                x.HoTen,
                x.TieuSu,
                x.DuongDanAnhDaiDien
            })
            .ToListAsync(huyBo);

        var danhSach = duLieu.Select(x => new NguoiDungTimKiemDTO
        {
            MaNguoiDung = x.MaNguoiDung,
            TenDangNhap = x.TenDangNhap,
            HoTen = x.HoTen,
            TieuSu = x.TieuSu,
            AnhDaiDienUrl = _dichVuLuuTru.TaoUrlCongKhai(
                x.DuongDanAnhDaiDien)
        }).ToList();

        return new KetQuaTimKiemNguoiDungDTO
        {
            DanhSach = danhSach,
            Trang = trang,
            KichThuocTrang = kichThuocTrang,
            TongSoKetQua = tongSoKetQua,
            TongSoTrang = (int)Math.Ceiling(
                tongSoKetQua / (double)kichThuocTrang)
        };
    }

    // =====================================================
    // 9. HAM HO TRO
    // =====================================================

    private async Task<NguoiDung> LayNguoiDungCanCapNhatAsync(
        Guid maNguoiDung,
        CancellationToken huyBo)
    {
        var nguoiDung = await _coSoDuLieu.NguoiDungs
            .SingleOrDefaultAsync(
                x => x.MaNguoiDung == maNguoiDung &&
                     x.DangHoatDong &&
                     x.ThoiDiemXacThucEmail != null,
                huyBo);

        if (nguoiDung == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy tài khoản đang hoạt động.");
        }

        return nguoiDung;
    }

    private async Task<HoSoNguoiDungDTO> TaoHoSoDTOAsync(
        NguoiDung nguoiDung,
        bool laTaiKhoanCuaToi,
        CancellationToken huyBo,
        bool dangTheoDoi = false)
    {
        var soNguoiTheoDoi = await _coSoDuLieu.LuotTheoDois
            .CountAsync(
                x => x.MaNguoiDuocTheoDoi == nguoiDung.MaNguoiDung,
                huyBo);

        var soDangTheoDoi = await _coSoDuLieu.LuotTheoDois
            .CountAsync(
                x => x.MaNguoiTheoDoi == nguoiDung.MaNguoiDung,
                huyBo);

        return new HoSoNguoiDungDTO
        {
            MaNguoiDung = nguoiDung.MaNguoiDung,
            TenDangNhap = nguoiDung.TenDangNhap,
            HoTen = nguoiDung.HoTen,
            TieuSu = nguoiDung.TieuSu,
            AnhDaiDienUrl = _dichVuLuuTru.TaoUrlCongKhai(
                nguoiDung.DuongDanAnhDaiDien),
            AnhBiaUrl = _dichVuLuuTru.TaoUrlCongKhai(
                nguoiDung.DuongDanAnhBia),
            NgayThamGia = nguoiDung.NgayTao,
            SoNguoiTheoDoi = soNguoiTheoDoi,
            SoDangTheoDoi = soDangTheoDoi,
            LaTaiKhoanCuaToi = laTaiKhoanCuaToi,
            DangTheoDoi = dangTheoDoi
        };
    }

    private async Task ThuXoaFileAnToanAsync(string duongDan)
    {
        try
        {
            await _dichVuLuuTru.XoaTepAsync(
                duongDan,
                CancellationToken.None);
        }
        catch (Exception loi)
        {
            // Khong rollback DB vi DB da tro den anh moi/da bo anh cu.
            // File cu co the tro thanh file rac va can don dep sau.
            _boGhiLog.LogWarning(
                "Không xóa được file cũ trên Supabase Storage: {DuongDan}. Loại lỗi: {LoaiLoi}",
                duongDan,
                loi.GetType().Name);
        }
    }
}