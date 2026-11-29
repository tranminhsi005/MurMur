using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using MurMur.API.Data;
using MurMur.API.DTOs.BaiViet;
using MurMur.API.DTOs.NguoiDung;
using MurMur.API.Helpers;
using MurMur.API.Models;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Services;

public class DichVuBaiViet : IDichVuBaiViet
{
    private readonly AppDbContext _coSoDuLieu;
    private readonly IDichVuLuuTru _dichVuLuuTru;
    private readonly ILogger<DichVuBaiViet> _boGhiLog;

    private const int SoAnhToiDa = 5;
    private const int KichThuocTrangToiDa = 30;

    public DichVuBaiViet(
        AppDbContext coSoDuLieu,
        IDichVuLuuTru dichVuLuuTru,
        ILogger<DichVuBaiViet> boGhiLog)
    {
        _coSoDuLieu = coSoDuLieu;
        _dichVuLuuTru = dichVuLuuTru;
        _boGhiLog = boGhiLog;
    }

    // =====================================================
    // 1. TAO BAI VIET
    // =====================================================

    public async Task<BaiVietResponseDTO> TaoBaiVietAsync(
        Guid maNguoiDung,
        string? noiDung,
        List<IFormFile>? danhSachAnh,
        CancellationToken huyBo = default)
    {
        var noiDungChuan = string.IsNullOrWhiteSpace(noiDung)
            ? null
            : noiDung.Trim();

        danhSachAnh ??= new List<IFormFile>();

        if (noiDungChuan != null && noiDungChuan.Length > 500)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Nội dung bài viết không được vượt quá 500 ký tự.");
        }

        if (danhSachAnh.Count > SoAnhToiDa)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Mỗi bài viết chỉ được đính kèm tối đa 5 ảnh.");
        }

        if (danhSachAnh.Any(x => x == null || x.Length <= 0))
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Danh sách ảnh chứa tệp không hợp lệ.");
        }

        if (noiDungChuan == null && danhSachAnh.Count == 0)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Bài viết phải có nội dung hoặc ít nhất một ảnh.");
        }

        var nguoiDungTonTai = await _coSoDuLieu.NguoiDungs
            .AnyAsync(
                x => x.MaNguoiDung == maNguoiDung &&
                     x.DangHoatDong &&
                     x.ThoiDiemXacThucEmail != null,
                huyBo);

        if (!nguoiDungTonTai)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy tài khoản đang hoạt động.");
        }

        var danhSachTepDaTai = new List<ThongTinTepLuuTru>();

        var maBaiViet = Guid.NewGuid();
        var thoiGianHienTai = DateTime.UtcNow;

        // Upload ảnh trước khi lưu bài viết.
        // Nếu có lỗi khi lưu DB, các ảnh vừa upload sẽ được dọn dẹp.
        try
        {
            foreach (var tep in danhSachAnh)
            {
                var tepDaTai = await _dichVuLuuTru.TaiAnhLenAsync(
                    "bai_viet",
                    maNguoiDung,
                    tep,
                    huyBo);

                danhSachTepDaTai.Add(tepDaTai);
            }

            var baiViet = new BaiViet
            {
                MaBaiViet = maBaiViet,
                MaNguoiDung = maNguoiDung,
                NoiDung = noiDungChuan,
                DaXoa = false,
                NgayTao = thoiGianHienTai,
                NgayCapNhat = thoiGianHienTai,
                ThoiDiemXoa = null
            };

            _coSoDuLieu.BaiViets.Add(baiViet);

            for (int i = 0; i < danhSachTepDaTai.Count; i++)
            {
                var tep = danhSachTepDaTai[i];

                var anhBaiViet = new AnhBaiViet
                {
                    MaAnhBaiViet = Guid.NewGuid(),
                    MaBaiViet = maBaiViet,
                    DuongDanLuuTru = tep.DuongDanLuuTru,
                    LoaiNoiDung = tep.LoaiNoiDung,
                    KichThuocByte = tep.KichThuocByte,
                    ThuTuHienThi = (short)(i + 1),
                    NgayTao = thoiGianHienTai
                };

                _coSoDuLieu.AnhBaiViets.Add(anhBaiViet);
            }

            // EF Core lưu bài viết và danh sách ảnh trong một lần SaveChanges.
            await _coSoDuLieu.SaveChangesAsync(huyBo);
        }
        catch
        {
            // Nếu DB hoặc một bước upload bị lỗi,
            // xóa các object đã upload thành công trước đó.
            foreach (var tep in danhSachTepDaTai)
            {
                await ThuXoaTepAnToanAsync(tep.DuongDanLuuTru);
            }

            throw;
        }

        return await LayChiTietBaiVietAsync(
            maBaiViet,
            maNguoiDung,
            huyBo);
    }

    // =====================================================
    // 2. LAY BANG TIN
    // =====================================================

    public async Task<KetQuaDanhSachBaiVietDTO> LayBangTinAsync(
        Guid maNguoiDung,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo = default)
    {
        trang = Math.Max(1, trang);
        kichThuocTrang = Math.Clamp(
            kichThuocTrang,
            1,
            KichThuocTrangToiDa);

        // Bảng tin gồm bài viết của tôi và những người tôi theo dõi.
        var nguoiDangTheoDoi = _coSoDuLieu.LuotTheoDois
            .Where(x => x.MaNguoiTheoDoi == maNguoiDung)
            .Select(x => x.MaNguoiDuocTheoDoi);

        var truyVan = _coSoDuLieu.BaiViets
            .Where(x =>
                !x.DaXoa &&
                (
                    x.MaNguoiDung == maNguoiDung ||
                    nguoiDangTheoDoi.Contains(x.MaNguoiDung)
                ) &&
                x.NguoiDung.DangHoatDong &&
                x.NguoiDung.ThoiDiemXacThucEmail != null);

        return await LayDanhSachPhanTrangAsync(
            truyVan,
            maNguoiDung,
            trang,
            kichThuocTrang,
            huyBo);
    }

    // =====================================================
    // 3. LAY BAI VIET THEO USERNAME
    // =====================================================

    public async Task<KetQuaDanhSachBaiVietDTO> LayBaiVietTheoNguoiDungAsync(
        string tenDangNhap,
        Guid? maNguoiXem,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo = default)
    {
        var tenDangNhapChuan = tenDangNhap.Trim().ToLowerInvariant();

        var nguoiDung = await _coSoDuLieu.NguoiDungs
            .AsNoTracking()
            .Where(x =>
                x.TenDangNhap == tenDangNhapChuan &&
                x.DangHoatDong &&
                x.ThoiDiemXacThucEmail != null)
            .Select(x => new
            {
                x.MaNguoiDung
            })
            .SingleOrDefaultAsync(huyBo);

        if (nguoiDung == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy người dùng.");
        }

        // Hồ sơ cần hiển thị cả bài người dùng tự đăng và bài người dùng
        // đã chia sẻ lại. Bài repost vẫn dùng bài gốc để giữ nguyên lượt
        // thích/bình luận và hình ảnh hiện có.
        var maBaiVietDaChiaSe = _coSoDuLieu.LuotChiaSeBaiViets
            .Where(x => x.MaNguoiDung == nguoiDung.MaNguoiDung)
            .Select(x => x.MaBaiViet);

        var truyVan = _coSoDuLieu.BaiViets
            .Where(x =>
                (x.MaNguoiDung == nguoiDung.MaNguoiDung ||
                 maBaiVietDaChiaSe.Contains(x.MaBaiViet)) &&
                !x.DaXoa);

        return await LayDanhSachPhanTrangAsync(
            truyVan,
            maNguoiXem,
            trang,
            kichThuocTrang,
            huyBo);
    }

    // =====================================================
    // 3B. LAY BAI VIET DA THICH CUA TOI
    // =====================================================

    public async Task<KetQuaDanhSachBaiVietDTO> LayBaiVietDaThichAsync(
        Guid maNguoiDung,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo = default)
    {
        trang = Math.Max(1, trang);
        kichThuocTrang = Math.Clamp(
            kichThuocTrang,
            1,
            KichThuocTrangToiDa);

        // Bỏ qua bài đã xóa hoặc của tài khoản không còn hoạt động.
        var truyVanThich = _coSoDuLieu.LuotThichBaiViets
            .Where(x =>
                x.MaNguoiDung == maNguoiDung &&
                !x.BaiViet.DaXoa &&
                x.BaiViet.NguoiDung.DangHoatDong &&
                x.BaiViet.NguoiDung.ThoiDiemXacThucEmail != null);

        var tongSoKetQua = await truyVanThich.CountAsync(huyBo);

        // Sắp theo thời điểm thích (không phải thời điểm đăng bài).
        var danhSachMaBaiViet = await truyVanThich
            .AsNoTracking()
            .OrderByDescending(x => x.NgayTao)
            .ThenByDescending(x => x.MaLuotThich)
            .Skip((trang - 1) * kichThuocTrang)
            .Take(kichThuocTrang)
            .Select(x => x.MaBaiViet)
            .ToListAsync(huyBo);

        var baiVietTheoMa = await _coSoDuLieu.BaiViets
            .AsNoTracking()
            .Include(x => x.NguoiDung)
            .Include(x => x.AnhBaiViets)
            .Where(x => danhSachMaBaiViet.Contains(x.MaBaiViet))
            .ToDictionaryAsync(x => x.MaBaiViet, huyBo);

        // Giữ đúng thứ tự theo thời điểm thích.
        var danhSachBaiViet = danhSachMaBaiViet
            .Where(ma => baiVietTheoMa.ContainsKey(ma))
            .Select(ma => baiVietTheoMa[ma])
            .ToList();

        var danhSach = await TaoDanhSachDTOAsync(
            danhSachBaiViet,
            maNguoiDung,
            huyBo);

        return new KetQuaDanhSachBaiVietDTO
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
    // 4. LAY CHI TIET BAI VIET
    // =====================================================

    public async Task<BaiVietResponseDTO> LayChiTietBaiVietAsync(
        Guid maBaiViet,
        Guid? maNguoiXem,
        CancellationToken huyBo = default)
    {
        var truyVan = _coSoDuLieu.BaiViets
            .Where(x =>
                x.MaBaiViet == maBaiViet &&
                !x.DaXoa &&
                x.NguoiDung.DangHoatDong &&
                x.NguoiDung.ThoiDiemXacThucEmail != null);

        var ketQua = await LayDanhSachPhanTrangAsync(
            truyVan,
            maNguoiXem,
            1,
            1,
            huyBo);

        if (ketQua.DanhSach.Count == 0)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy bài viết.");
        }

        return ketQua.DanhSach[0];
    }

    // =====================================================
    // 5. CAP NHAT NOI DUNG
    // =====================================================

    public async Task<BaiVietResponseDTO> CapNhatNoiDungAsync(
        Guid maNguoiDung,
        Guid maBaiViet,
        string? noiDung,
        CancellationToken huyBo = default)
    {
        var baiViet = await _coSoDuLieu.BaiViets
            .Include(x => x.AnhBaiViets)
            .SingleOrDefaultAsync(
                x => x.MaBaiViet == maBaiViet && !x.DaXoa,
                huyBo);

        if (baiViet == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy bài viết.");
        }

        if (baiViet.MaNguoiDung != maNguoiDung)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status403Forbidden,
                "Bạn không có quyền chỉnh sửa bài viết này.");
        }

        var noiDungChuan = string.IsNullOrWhiteSpace(noiDung)
            ? null
            : noiDung.Trim();

        if (noiDungChuan != null && noiDungChuan.Length > 500)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Nội dung bài viết không được vượt quá 500 ký tự.");
        }

        if (noiDungChuan == null && baiViet.AnhBaiViets.Count == 0)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Bài viết phải có nội dung hoặc ít nhất một ảnh.");
        }

        baiViet.NoiDung = noiDungChuan;
        baiViet.NgayCapNhat = DateTime.UtcNow;

        await _coSoDuLieu.SaveChangesAsync(huyBo);

        return await LayChiTietBaiVietAsync(
            maBaiViet,
            maNguoiDung,
            huyBo);
    }

    // =====================================================
    // 6. XOA BAI VIET
    // =====================================================

    public async Task XoaBaiVietAsync(
        Guid maNguoiDung,
        Guid maBaiViet,
        CancellationToken huyBo = default)
    {
        var baiViet = await _coSoDuLieu.BaiViets
            .Include(x => x.AnhBaiViets)
            .SingleOrDefaultAsync(
                x => x.MaBaiViet == maBaiViet && !x.DaXoa,
                huyBo);

        if (baiViet == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy bài viết.");
        }

        if (baiViet.MaNguoiDung != maNguoiDung)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status403Forbidden,
                "Bạn không có quyền xóa bài viết này.");
        }

        var danhSachDuongDanAnh = baiViet.AnhBaiViets
            .Select(x => x.DuongDanLuuTru)
            .ToList();

        // Xóa mềm: giữ lại dữ liệu để bảo toàn quan hệ trong database.
        baiViet.DaXoa = true;
        baiViet.ThoiDiemXoa = DateTime.UtcNow;
        baiViet.NgayCapNhat = DateTime.UtcNow;

        await _coSoDuLieu.SaveChangesAsync(huyBo);

        // Sau khi DB xác nhận xóa mềm, xóa ảnh khỏi Storage.
        foreach (var duongDan in danhSachDuongDanAnh)
        {
            await ThuXoaTepAnToanAsync(duongDan);
        }
    }

    // =====================================================
    // 7. HAM PHAN TRANG VA TAO DTO
    // =====================================================

    private async Task<KetQuaDanhSachBaiVietDTO> LayDanhSachPhanTrangAsync(
        IQueryable<BaiViet> truyVan,
        Guid? maNguoiXem,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo)
    {
        trang = Math.Max(1, trang);
        kichThuocTrang = Math.Clamp(
            kichThuocTrang,
            1,
            KichThuocTrangToiDa);

        var tongSoKetQua = await truyVan.CountAsync(huyBo);

        var danhSachBaiViet = await truyVan
            .AsNoTracking()
            .Include(x => x.NguoiDung)
            .Include(x => x.AnhBaiViets)
            .OrderByDescending(x => x.NgayTao)
            .ThenByDescending(x => x.MaBaiViet)
            .Skip((trang - 1) * kichThuocTrang)
            .Take(kichThuocTrang)
            .ToListAsync(huyBo);

        var danhSach = await TaoDanhSachDTOAsync(
            danhSachBaiViet,
            maNguoiXem,
            huyBo);

        return new KetQuaDanhSachBaiVietDTO
        {
            DanhSach = danhSach,
            Trang = trang,
            KichThuocTrang = kichThuocTrang,
            TongSoKetQua = tongSoKetQua,
            TongSoTrang = (int)Math.Ceiling(
                tongSoKetQua / (double)kichThuocTrang)
        };
    }

    private async Task<List<BaiVietResponseDTO>> TaoDanhSachDTOAsync(
        List<BaiViet> danhSachBaiViet,
        Guid? maNguoiXem,
        CancellationToken huyBo)
    {
        if (danhSachBaiViet.Count == 0)
        {
            return new List<BaiVietResponseDTO>();
        }

        var danhSachMaBaiViet = danhSachBaiViet
            .Select(x => x.MaBaiViet)
            .ToList();

        var danhSachMaNguoiDang = danhSachBaiViet
            .Select(x => x.MaNguoiDung)
            .Distinct()
            .ToList();

        // Đếm lượt thích theo từng bài viết.
        var soLuotThich = await _coSoDuLieu.LuotThichBaiViets
            .Where(x => danhSachMaBaiViet.Contains(x.MaBaiViet))
            .GroupBy(x => x.MaBaiViet)
            .Select(x => new
            {
                MaBaiViet = x.Key,
                SoLuong = x.Count()
            })
            .ToDictionaryAsync(
                x => x.MaBaiViet,
                x => x.SoLuong,
                huyBo);

        // Đếm bình luận chưa bị xóa.
        var soBinhLuan = await _coSoDuLieu.BinhLuans
            .Where(x =>
                danhSachMaBaiViet.Contains(x.MaBaiViet) &&
                !x.DaXoa)
            .GroupBy(x => x.MaBaiViet)
            .Select(x => new
            {
                MaBaiViet = x.Key,
                SoLuong = x.Count()
            })
            .ToDictionaryAsync(
                x => x.MaBaiViet,
                x => x.SoLuong,
                huyBo);

        // Đếm lượt chia sẻ.
        var soLuotChiaSe = await _coSoDuLieu.LuotChiaSeBaiViets
            .Where(x => danhSachMaBaiViet.Contains(x.MaBaiViet))
            .GroupBy(x => x.MaBaiViet)
            .Select(x => new
            {
                MaBaiViet = x.Key,
                SoLuong = x.Count()
            })
            .ToDictionaryAsync(
                x => x.MaBaiViet,
                x => x.SoLuong,
                huyBo);

        // Đếm số người theo dõi từng người đăng.
        var soNguoiTheoDoi = await _coSoDuLieu.LuotTheoDois
            .Where(x =>
                danhSachMaNguoiDang.Contains(x.MaNguoiDuocTheoDoi))
            .GroupBy(x => x.MaNguoiDuocTheoDoi)
            .Select(x => new
            {
                MaNguoiDung = x.Key,
                SoLuong = x.Count()
            })
            .ToDictionaryAsync(
                x => x.MaNguoiDung,
                x => x.SoLuong,
                huyBo);

        // Đếm số người mà từng người đăng đang theo dõi.
        var soNguoiDangTheoDoi = await _coSoDuLieu.LuotTheoDois
            .Where(x =>
                danhSachMaNguoiDang.Contains(x.MaNguoiTheoDoi))
            .GroupBy(x => x.MaNguoiTheoDoi)
            .Select(x => new
            {
                MaNguoiDung = x.Key,
                SoLuong = x.Count()
            })
            .ToDictionaryAsync(
                x => x.MaNguoiDung,
                x => x.SoLuong,
                huyBo);

        // Xác định người xem đã thích bài nào.
        var baiVietDaThich = new HashSet<Guid>();

        if (maNguoiXem.HasValue)
        {
            baiVietDaThich = await _coSoDuLieu.LuotThichBaiViets
                .Where(x =>
                    x.MaNguoiDung == maNguoiXem.Value &&
                    danhSachMaBaiViet.Contains(x.MaBaiViet))
                .Select(x => x.MaBaiViet)
                .ToHashSetAsync(huyBo);
        }

        // Xác định người xem đã Repost những bài viết nào.
        var baiVietDaChiaSeLai = new HashSet<Guid>();

        // Đếm số Quote mà người xem đã tạo cho từng bài viết.
        var soLanTrichDanCuaToi = new Dictionary<Guid, int>();

        if (maNguoiXem.HasValue)
        {
            baiVietDaChiaSeLai = await _coSoDuLieu.LuotChiaSeBaiViets
                .Where(x =>
                    x.MaNguoiDung == maNguoiXem.Value &&
                    x.LoaiChiaSe == "chia_se_lai" &&
                    danhSachMaBaiViet.Contains(x.MaBaiViet))
                .Select(x => x.MaBaiViet)
                .ToHashSetAsync(huyBo);

            soLanTrichDanCuaToi = await _coSoDuLieu.LuotChiaSeBaiViets
                .Where(x =>
                    x.MaNguoiDung == maNguoiXem.Value &&
                    x.LoaiChiaSe == "chia_se_kem_noi_dung" &&
                    danhSachMaBaiViet.Contains(x.MaBaiViet))
                .GroupBy(x => x.MaBaiViet)
                .Select(x => new
                {
                    MaBaiViet = x.Key,
                    SoLuong = x.Count()
                })
                .ToDictionaryAsync(
                    x => x.MaBaiViet,
                    x => x.SoLuong,
                    huyBo);
        }

        // Xác định người xem đang theo dõi những người đăng nào.
        var nguoiDangDuocTheoDoi = new HashSet<Guid>();

        if (maNguoiXem.HasValue)
        {
            nguoiDangDuocTheoDoi = await _coSoDuLieu.LuotTheoDois
                .Where(x =>
                    x.MaNguoiTheoDoi == maNguoiXem.Value &&
                    danhSachMaNguoiDang.Contains(x.MaNguoiDuocTheoDoi))
                .Select(x => x.MaNguoiDuocTheoDoi)
                .ToHashSetAsync(huyBo);
        }

        var ketQua = new List<BaiVietResponseDTO>();

        foreach (var baiViet in danhSachBaiViet)
        {
            var nguoiDang = baiViet.NguoiDung;

            soLuotThich.TryGetValue(
                baiViet.MaBaiViet,
                out var demThich);

            soBinhLuan.TryGetValue(
                baiViet.MaBaiViet,
                out var demBinhLuan);

            soLuotChiaSe.TryGetValue(
                baiViet.MaBaiViet,
                out var demChiaSe);

            soNguoiTheoDoi.TryGetValue(
                nguoiDang.MaNguoiDung,
                out var demNguoiTheoDoi);

            soNguoiDangTheoDoi.TryGetValue(
                nguoiDang.MaNguoiDung,
                out var demNguoiDangTheoDoi);

            var baiVietDTO = new BaiVietResponseDTO
            {
                MaBaiViet = baiViet.MaBaiViet,
                NoiDung = baiViet.NoiDung,
                NgayTao = baiViet.NgayTao,

                NguoiDang = new NguoiDungDTO
                {
                    MaNguoiDung = nguoiDang.MaNguoiDung,
                    TenDangNhap = nguoiDang.TenDangNhap,
                    HoTen = nguoiDang.HoTen,
                    TieuSu = nguoiDang.TieuSu,
                    DuongDanAnhDaiDien =
                        _dichVuLuuTru.TaoUrlCongKhai(
                            nguoiDang.DuongDanAnhDaiDien),
                    DuongDanAnhBia =
                        _dichVuLuuTru.TaoUrlCongKhai(
                            nguoiDang.DuongDanAnhBia),
                    NgayTao = nguoiDang.NgayTao,
                    SoNguoiTheoDoi = demNguoiTheoDoi,
                    SoNguoiDangTheoDoi = demNguoiDangTheoDoi,
                    DangTheoDoi = nguoiDangDuocTheoDoi.Contains(
                        nguoiDang.MaNguoiDung)
                },

                DanhSachAnh = baiViet.AnhBaiViets
                    .OrderBy(x => x.ThuTuHienThi)
                    .Select(x => new AnhBaiVietDTO
                    {
                        MaAnhBaiViet = x.MaAnhBaiViet,
                        DuongDanAnh =
                            _dichVuLuuTru.TaoUrlCongKhai(
                                x.DuongDanLuuTru) ?? string.Empty,
                        ThuTuHienThi = x.ThuTuHienThi
                    })
                    .ToList(),

                SoLuotThich = demThich,
                SoBinhLuan = demBinhLuan,
                SoLuotChiaSe = demChiaSe,
                DaThich = baiVietDaThich.Contains(baiViet.MaBaiViet),
                DaChiaSeLai = baiVietDaChiaSeLai.Contains(baiViet.MaBaiViet),
                SoLanTrichDanCuaToi = soLanTrichDanCuaToi.TryGetValue(
                    baiViet.MaBaiViet,
                    out var soLanTrichDan)
                    ? soLanTrichDan
                    : 0
            };

            ketQua.Add(baiVietDTO);
        }

        return ketQua;
    }

    // =====================================================
    // 8. XOA FILE AN TOAN
    // =====================================================

    private async Task ThuXoaTepAnToanAsync(string duongDan)
    {
        try
        {
            await _dichVuLuuTru.XoaTepAsync(
                duongDan,
                CancellationToken.None);
        }
        catch (Exception loi)
        {
            _boGhiLog.LogWarning(
                "Không xóa được ảnh trên Supabase Storage. " +
                "Đường dẫn: {DuongDan}. Loại lỗi: {LoaiLoi}",
                duongDan,
                loi.GetType().Name);
        }
    }
}