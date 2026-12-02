using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using MurMur.API.Data;
using MurMur.API.DTOs.BaiViet;
using MurMur.API.DTOs.BinhLuan;
using MurMur.API.DTOs.ChiaSe;
using MurMur.API.DTOs.NguoiDung;
using MurMur.API.Helpers;
using MurMur.API.Models;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Services;

public class DichVuTuongTacBaiViet : IDichVuTuongTacBaiViet
{
    private readonly AppDbContext _coSoDuLieu;
    private readonly IDichVuLuuTru _dichVuLuuTru;
    private readonly IDichVuThongBao _dichVuThongBao;
    private readonly ILogger<DichVuTuongTacBaiViet> _logger;

    private const int KichThuocTrangToiDa = 30;

    public DichVuTuongTacBaiViet(
        AppDbContext coSoDuLieu,
        IDichVuLuuTru dichVuLuuTru,
        IDichVuThongBao dichVuThongBao,
        ILogger<DichVuTuongTacBaiViet> logger)
    {
        _coSoDuLieu = coSoDuLieu;
        _dichVuLuuTru = dichVuLuuTru;
        _dichVuThongBao = dichVuThongBao;
        _logger = logger;
    }

    // =====================================================
    // 1. TAO BINH LUAN
    // =====================================================

    public async Task<BinhLuanResponseDTO> TaoBinhLuanAsync(
        Guid maNguoiDung,
        Guid maBaiViet,
        TaoBinhLuanDTO duLieu,
        CancellationToken huyBo = default)
    {
        await KiemTraNguoiDungAsync(maNguoiDung, huyBo);

        var maChuBaiViet = await KiemTraBaiVietAsync(maBaiViet, huyBo);

        var noiDung = duLieu.NoiDung.Trim();

        if (noiDung.Length == 0 || noiDung.Length > 1000)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Nội dung bình luận phải có từ 1 đến 1000 ký tự.");
        }

        Guid? maChuBinhLuanCha = null;

        // Nếu là câu trả lời, kiểm tra bình luận cha.
        if (duLieu.MaBinhLuanCha.HasValue)
        {
            var binhLuanCha = await _coSoDuLieu.BinhLuans
                .SingleOrDefaultAsync(
                    x =>
                        x.MaBinhLuan == duLieu.MaBinhLuanCha.Value &&
                        x.MaBaiViet == maBaiViet &&
                        x.MaBinhLuanCha == null &&
                        !x.DaXoa,
                    huyBo);

            if (binhLuanCha == null)
            {
                throw new NgoaiLeNghiepVu(
                    StatusCodes.Status400BadRequest,
                    "Bình luận trả lời không hợp lệ hoặc không còn tồn tại.");
            }

            maChuBinhLuanCha = binhLuanCha.MaNguoiDung;
        }

        var thoiGianHienTai = DateTime.UtcNow;

        var binhLuan = new BinhLuan
        {
            MaBinhLuan = Guid.NewGuid(),
            MaBaiViet = maBaiViet,
            MaNguoiDung = maNguoiDung,
            MaBinhLuanCha = duLieu.MaBinhLuanCha,
            NoiDung = noiDung,
            DaXoa = false,
            NgayTao = thoiGianHienTai,
            NgayCapNhat = thoiGianHienTai,
            ThoiDiemXoa = null
        };

        _coSoDuLieu.BinhLuans.Add(binhLuan);

        await _coSoDuLieu.SaveChangesAsync(huyBo);

        if (maChuBinhLuanCha.HasValue)
        {
            await ThuTaoThongBaoAnToanAsync(
                maChuBinhLuanCha.Value,
                maNguoiDung,
                "tra_loi_binh_luan",
                maBaiViet,
                binhLuan.MaBinhLuan,
                null,
                huyBo);

            if (maChuBaiViet != maChuBinhLuanCha.Value)
            {
                await ThuTaoThongBaoAnToanAsync(
                    maChuBaiViet,
                    maNguoiDung,
                    "binh_luan_bai_viet",
                    maBaiViet,
                    binhLuan.MaBinhLuan,
                    null,
                    huyBo);
            }
        }
        else
        {
            await ThuTaoThongBaoAnToanAsync(
                maChuBaiViet,
                maNguoiDung,
                "binh_luan_bai_viet",
                maBaiViet,
                binhLuan.MaBinhLuan,
                null,
                huyBo);
        }

        // Đọc lại kèm thông tin người bình luận.
        var binhLuanDaLuu = await _coSoDuLieu.BinhLuans
            .AsNoTracking()
            .Include(x => x.NguoiDung)
            .Include(x => x.CamXucBinhLuans)
            .SingleAsync(
                x => x.MaBinhLuan == binhLuan.MaBinhLuan,
                huyBo);

        var danhSachNguoiDungDTO = await TaoDanhSachNguoiDungDTOAsync(
            new List<NguoiDung> { binhLuanDaLuu.NguoiDung },
            maNguoiDung,
            huyBo);

        return TaoBinhLuanDTO(
            binhLuanDaLuu,
            danhSachNguoiDungDTO,
            maNguoiDung);
    }

    // =====================================================
    // 2. LAY DANH SACH BINH LUAN
    // =====================================================

    public async Task<KetQuaDanhSachBinhLuanDTO> LayDanhSachBinhLuanAsync(
        Guid maBaiViet,
        Guid? maNguoiXem,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo = default)
    {
        await KiemTraBaiVietAsync(maBaiViet, huyBo);

        trang = Math.Max(1, trang);

        kichThuocTrang = Math.Clamp(
            kichThuocTrang,
            1,
            KichThuocTrangToiDa);

        // Chỉ phân trang các bình luận gốc.
        // Nếu bình luận gốc đã xóa nhưng vẫn còn câu trả lời,
        // giữ lại bình luận đó để hiển thị đúng cấu trúc.
        var truyVan = _coSoDuLieu.BinhLuans
            .Where(x =>
                x.MaBaiViet == maBaiViet &&
                x.MaBinhLuanCha == null &&
                (
                    !x.DaXoa ||
                    x.CacBinhLuanCon.Any(y => !y.DaXoa)
                ));

        var tongSoKetQua = await truyVan.CountAsync(huyBo);

        var danhSachBinhLuan = await truyVan
            .AsNoTracking()
            .Include(x => x.NguoiDung)
            .Include(x => x.CamXucBinhLuans)
            .Include(x => x.CacBinhLuanCon.Where(y => !y.DaXoa))
                .ThenInclude(x => x.NguoiDung)
            .Include(x => x.CacBinhLuanCon.Where(y => !y.DaXoa))
                .ThenInclude(x => x.CamXucBinhLuans)
            .OrderBy(x => x.NgayTao)
            .ThenBy(x => x.MaBinhLuan)
            .Skip((trang - 1) * kichThuocTrang)
            .Take(kichThuocTrang)
            .ToListAsync(huyBo);

        // Gom người bình luận gốc và người trả lời.
        var tatCaNguoiDung = danhSachBinhLuan
            .Select(x => x.NguoiDung)
            .Concat(
                danhSachBinhLuan.SelectMany(
                    x => x.CacBinhLuanCon.Select(y => y.NguoiDung)))
            .GroupBy(x => x.MaNguoiDung)
            .Select(x => x.First())
            .ToList();

        // Chuyển sang DTO.
        var danhSachNguoiDungDTO = await TaoDanhSachNguoiDungDTOAsync(
            tatCaNguoiDung,
            maNguoiXem,
            huyBo);

        var ketQua = new List<BinhLuanResponseDTO>();

        foreach (var binhLuan in danhSachBinhLuan)
        {
            var binhLuanDTO = TaoBinhLuanDTO(
                binhLuan,
                danhSachNguoiDungDTO,
                maNguoiXem);

            // Chỉ lấy câu trả lời chưa bị xóa.
            foreach (var cauTraLoi in binhLuan.CacBinhLuanCon
                .Where(x => !x.DaXoa)
                .OrderBy(x => x.NgayTao))
            {
                binhLuanDTO.CacCauTraLoi.Add(
                    TaoBinhLuanDTO(
                        cauTraLoi,
                        danhSachNguoiDungDTO,
                        maNguoiXem));
            }

            ketQua.Add(binhLuanDTO);
        }

        return new KetQuaDanhSachBinhLuanDTO
        {
            DanhSach = ketQua,
            Trang = trang,
            KichThuocTrang = kichThuocTrang,
            TongSoKetQua = tongSoKetQua,
            TongSoTrang = (int)Math.Ceiling(
                tongSoKetQua / (double)kichThuocTrang)
        };
    }

    // =====================================================
    // 3. CAP NHAT BINH LUAN
    // =====================================================

    public async Task<BinhLuanResponseDTO> CapNhatBinhLuanAsync(
        Guid maNguoiDung,
        Guid maBinhLuan,
        string noiDung,
        CancellationToken huyBo = default)
    {
        var binhLuan = await _coSoDuLieu.BinhLuans
            .Include(x => x.NguoiDung)
            .Include(x => x.CamXucBinhLuans)
            .SingleOrDefaultAsync(
                x =>
                    x.MaBinhLuan == maBinhLuan &&
                    !x.DaXoa,
                huyBo);

        if (binhLuan == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy bình luận.");
        }

        if (binhLuan.MaNguoiDung != maNguoiDung)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status403Forbidden,
                "Bạn không có quyền chỉnh sửa bình luận này.");
        }

        var noiDungChuan = noiDung.Trim();

        if (noiDungChuan.Length == 0 || noiDungChuan.Length > 1000)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Nội dung bình luận phải có từ 1 đến 1000 ký tự.");
        }

        binhLuan.NoiDung = noiDungChuan;
        binhLuan.NgayCapNhat = DateTime.UtcNow;

        await _coSoDuLieu.SaveChangesAsync(huyBo);

        var danhSachNguoiDungDTO = await TaoDanhSachNguoiDungDTOAsync(
            new List<NguoiDung> { binhLuan.NguoiDung },
            maNguoiDung,
            huyBo);

        return TaoBinhLuanDTO(
            binhLuan,
            danhSachNguoiDungDTO,
            maNguoiDung);
    }

    // =====================================================
    // 4. XOA BINH LUAN
    // =====================================================

    public async Task XoaBinhLuanAsync(
        Guid maNguoiDung,
        Guid maBinhLuan,
        CancellationToken huyBo = default)
    {
        var binhLuan = await _coSoDuLieu.BinhLuans
            .Include(x => x.CamXucBinhLuans)
            .SingleOrDefaultAsync(
                x =>
                    x.MaBinhLuan == maBinhLuan &&
                    !x.DaXoa,
                huyBo);

        if (binhLuan == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy bình luận.");
        }

        if (binhLuan.MaNguoiDung != maNguoiDung)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status403Forbidden,
                "Bạn không có quyền xóa bình luận này.");
        }

        // Xóa mềm, giữ nguyên câu trả lời nếu có.
        binhLuan.DaXoa = true;
        binhLuan.ThoiDiemXoa = DateTime.UtcNow;
        binhLuan.NgayCapNhat = DateTime.UtcNow;

        if (binhLuan.CamXucBinhLuans.Count > 0)
        {
            _coSoDuLieu.CamXucBinhLuans.RemoveRange(binhLuan.CamXucBinhLuans);
        }

        await _coSoDuLieu.SaveChangesAsync(huyBo);
    }

    // =====================================================
    // 4B. THEM / DOI / GO CAM XUC BINH LUAN
    // =====================================================

    public async Task<BinhLuanResponseDTO> CapNhatCamXucBinhLuanAsync(
        Guid maNguoiDung,
        Guid maBinhLuan,
        CapNhatCamXucBinhLuanDTO duLieu,
        CancellationToken huyBo = default)
    {
        await KiemTraNguoiDungAsync(maNguoiDung, huyBo);

        var binhLuan = await _coSoDuLieu.BinhLuans
            .Include(x => x.NguoiDung)
            .Include(x => x.CamXucBinhLuans)
            .SingleOrDefaultAsync(
                x =>
                    x.MaBinhLuan == maBinhLuan &&
                    !x.DaXoa &&
                    !x.BaiViet.DaXoa &&
                    x.BaiViet.NguoiDung.DangHoatDong &&
                    x.BaiViet.NguoiDung.ThoiDiemXacThucEmail != null,
                huyBo);

        if (binhLuan == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy bình luận.");
        }

        var bieuTuong = (duLieu.BieuTuong ?? string.Empty).Trim();

        if (!KiemTraBieuTuongCamXuc.LaMotBieuTuongCamXucHopLe(bieuTuong))
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Chỉ được chọn một biểu tượng cảm xúc hợp lệ.");
        }

        var camXucHienTai = binhLuan.CamXucBinhLuans
            .SingleOrDefault(x => x.MaNguoiDung == maNguoiDung);

        var daTaoMoi = false;

        if (camXucHienTai != null && camXucHienTai.BieuTuong == bieuTuong)
        {
            _coSoDuLieu.CamXucBinhLuans.Remove(camXucHienTai);
        }
        else if (camXucHienTai != null)
        {
            camXucHienTai.BieuTuong = bieuTuong;
            camXucHienTai.NgayTao = DateTime.UtcNow;
        }
        else
        {
            var camXucMoi = new CamXucBinhLuan
            {
                MaBinhLuan = binhLuan.MaBinhLuan,
                MaNguoiDung = maNguoiDung,
                BieuTuong = bieuTuong,
                NgayTao = DateTime.UtcNow
            };

            _coSoDuLieu.CamXucBinhLuans.Add(camXucMoi);
            daTaoMoi = true;
        }

        try
        {
            await _coSoDuLieu.SaveChangesAsync(huyBo);
        }
        catch (DbUpdateException)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status409Conflict,
                "Cảm xúc vừa được cập nhật. Vui lòng thử lại.");
        }

        if (daTaoMoi)
        {
            await ThuTaoThongBaoAnToanAsync(
                binhLuan.MaNguoiDung,
                maNguoiDung,
                "cam_xuc_binh_luan",
                binhLuan.MaBaiViet,
                binhLuan.MaBinhLuan,
                null,
                huyBo);
        }

        var binhLuanCapNhat = await _coSoDuLieu.BinhLuans
            .AsNoTracking()
            .Include(x => x.NguoiDung)
            .Include(x => x.CamXucBinhLuans)
            .SingleAsync(x => x.MaBinhLuan == maBinhLuan, huyBo);

        var danhSachNguoiDungDTO = await TaoDanhSachNguoiDungDTOAsync(
            new List<NguoiDung> { binhLuanCapNhat.NguoiDung },
            maNguoiDung,
            huyBo);

        return TaoBinhLuanDTO(
            binhLuanCapNhat,
            danhSachNguoiDungDTO,
            maNguoiDung);
    }

    // =====================================================
    // 5. THICH BAI VIET
    // =====================================================

    public async Task<TrangThaiThichBaiVietDTO> ThichBaiVietAsync(
        Guid maNguoiDung,
        Guid maBaiViet,
        CancellationToken huyBo = default)
    {
        await KiemTraNguoiDungAsync(maNguoiDung, huyBo);

        var maChuBaiViet = await KiemTraBaiVietAsync(maBaiViet, huyBo);

        var daThich = await _coSoDuLieu.LuotThichBaiViets
            .AnyAsync(
                x =>
                    x.MaBaiViet == maBaiViet &&
                    x.MaNguoiDung == maNguoiDung,
                huyBo);

        var daTaoMoi = false;

        if (!daThich)
        {
            var luotThich = new LuotThichBaiViet
            {
                MaLuotThich = Guid.NewGuid(),
                MaBaiViet = maBaiViet,
                MaNguoiDung = maNguoiDung,
                NgayTao = DateTime.UtcNow
            };

            _coSoDuLieu.LuotThichBaiViets.Add(luotThich);

            try
            {
                await _coSoDuLieu.SaveChangesAsync(huyBo);
                daTaoMoi = true;
            }
            catch (DbUpdateException)
            {
                // Nếu hai request cùng thích bài viết tại một thời điểm,
                // khóa UNIQUE trong PostgreSQL sẽ ngăn bản ghi trùng.
                _coSoDuLieu.Entry(luotThich).State =
                    EntityState.Detached;

                var daTonTai = await _coSoDuLieu.LuotThichBaiViets
                    .AnyAsync(
                        x =>
                            x.MaBaiViet == maBaiViet &&
                            x.MaNguoiDung == maNguoiDung,
                        huyBo);

                if (!daTonTai)
                {
                    throw;
                }
            }
        }

        if (daTaoMoi)
        {
            await ThuTaoThongBaoAnToanAsync(
                maChuBaiViet,
                maNguoiDung,
                "thich_bai_viet",
                maBaiViet,
                null,
                null,
                huyBo);
        }

        return await TaoTrangThaiThichAsync(
            maNguoiDung,
            maBaiViet,
            huyBo);
    }

    // =====================================================
    // 6. BO THICH BAI VIET
    // =====================================================

    public async Task<TrangThaiThichBaiVietDTO> BoThichBaiVietAsync(
        Guid maNguoiDung,
        Guid maBaiViet,
        CancellationToken huyBo = default)
    {
        await KiemTraBaiVietAsync(maBaiViet, huyBo);

        var luotThich = await _coSoDuLieu.LuotThichBaiViets
            .SingleOrDefaultAsync(
                x =>
                    x.MaBaiViet == maBaiViet &&
                    x.MaNguoiDung == maNguoiDung,
                huyBo);

        if (luotThich != null)
        {
            _coSoDuLieu.LuotThichBaiViets.Remove(luotThich);

            await _coSoDuLieu.SaveChangesAsync(huyBo);
        }

        return await TaoTrangThaiThichAsync(
            maNguoiDung,
            maBaiViet,
            huyBo);
    }

    // =====================================================
    // 7. TAO CHIA SE
    // =====================================================

    public async Task<ChiaSeResponseDTO> TaoChiaSeAsync(
        Guid maNguoiDung,
        Guid maBaiViet,
        TaoChiaSeDTO duLieu,
        CancellationToken huyBo = default)
    {
        await KiemTraNguoiDungAsync(maNguoiDung, huyBo);

        var maChuBaiViet = await KiemTraBaiVietAsync(maBaiViet, huyBo);

        var loaiChiaSe = duLieu.LoaiChiaSe.Trim();

        var noiDungKemTheo = string.IsNullOrWhiteSpace(
            duLieu.NoiDungKemTheo)
            ? null
            : duLieu.NoiDungKemTheo.Trim();

        if (loaiChiaSe == "chia_se_lai")
        {
            // Repost không được có nội dung đi kèm.
            noiDungKemTheo = null;
        }
        else if (loaiChiaSe == "chia_se_kem_noi_dung")
        {
            if (noiDungKemTheo == null ||
                noiDungKemTheo.Length > 500)
            {
                throw new NgoaiLeNghiepVu(
                    StatusCodes.Status400BadRequest,
                    "Nội dung chia sẻ phải có từ 1 đến 500 ký tự.");
            }
        }
        else
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Loại chia sẻ không hợp lệ.");
        }

        // Mỗi người chỉ được có một Repost trên một bài viết.
        if (loaiChiaSe == "chia_se_lai")
        {
            var chiaSeDaTonTai = await _coSoDuLieu
                .LuotChiaSeBaiViets
                .AnyAsync(
                    x =>
                        x.MaBaiViet == maBaiViet &&
                        x.MaNguoiDung == maNguoiDung &&
                        x.LoaiChiaSe == "chia_se_lai",
                    huyBo);

            if (chiaSeDaTonTai)
            {
                return await LayChiaSeCuaNguoiDungAsync(
                    maBaiViet,
                    maNguoiDung,
                    huyBo);
            }
        }

        var chiaSe = new LuotChiaSeBaiViet
        {
            MaLuotChiaSe = Guid.NewGuid(),
            MaBaiViet = maBaiViet,
            MaNguoiDung = maNguoiDung,
            LoaiChiaSe = loaiChiaSe,
            NoiDungKemTheo = noiDungKemTheo,
            NgayTao = DateTime.UtcNow
        };

        _coSoDuLieu.LuotChiaSeBaiViets.Add(chiaSe);

        try
        {
            await _coSoDuLieu.SaveChangesAsync(huyBo);
        }
        catch (DbUpdateException)
        {
            // Xử lý trường hợp hai request Repost đồng thời.
            _coSoDuLieu.Entry(chiaSe).State = EntityState.Detached;

            if (loaiChiaSe == "chia_se_lai")
            {
                var daCoRepost = await _coSoDuLieu.LuotChiaSeBaiViets
                    .AnyAsync(
                        x =>
                            x.MaBaiViet == maBaiViet &&
                            x.MaNguoiDung == maNguoiDung &&
                            x.LoaiChiaSe == "chia_se_lai",
                        huyBo);

                if (daCoRepost)
                {
                    return await LayChiaSeCuaNguoiDungAsync(
                        maBaiViet,
                        maNguoiDung,
                        huyBo);
                }
            }

            throw;
        }

        await ThuTaoThongBaoAnToanAsync(
            maChuBaiViet,
            maNguoiDung,
            "chia_se_bai_viet",
            maBaiViet,
            null,
            chiaSe.MaLuotChiaSe,
            huyBo);

        return await LayChiaSeTheoMaAsync(
            chiaSe.MaLuotChiaSe,
            huyBo);
    }

    // =====================================================
    // 8. LAY DANH SACH CHIA SE
    // =====================================================

    public async Task<KetQuaDanhSachChiaSeDTO> LayDanhSachChiaSeAsync(
        Guid maBaiViet,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo = default)
    {
        await KiemTraBaiVietAsync(maBaiViet, huyBo);

        trang = Math.Max(1, trang);

        kichThuocTrang = Math.Clamp(
            kichThuocTrang,
            1,
            KichThuocTrangToiDa);

        var truyVan = _coSoDuLieu.LuotChiaSeBaiViets
            .Where(x =>
                x.MaBaiViet == maBaiViet &&
                x.NguoiDung.DangHoatDong &&
                x.NguoiDung.ThoiDiemXacThucEmail != null);

        var tongSoKetQua = await truyVan.CountAsync(huyBo);

        var danhSachChiaSe = await truyVan
            .AsNoTracking()
            .Include(x => x.NguoiDung)
            .OrderByDescending(x => x.NgayTao)
            .ThenByDescending(x => x.MaLuotChiaSe)
            .Skip((trang - 1) * kichThuocTrang)
            .Take(kichThuocTrang)
            .ToListAsync(huyBo);

        var danhSachNguoiDung = danhSachChiaSe
            .Select(x => x.NguoiDung)
            .GroupBy(x => x.MaNguoiDung)
            .Select(x => x.First())
            .ToList();

        var danhSachNguoiDungDTO = await TaoDanhSachNguoiDungDTOAsync(
            danhSachNguoiDung,
            null,
            huyBo);

        var danhSachDTO = new List<ChiaSeResponseDTO>();

        foreach (var chiaSe in danhSachChiaSe)
        {
            danhSachDTO.Add(
                TaoChiaSeDTO(
                    chiaSe,
                    danhSachNguoiDungDTO));
        }

        return new KetQuaDanhSachChiaSeDTO
        {
            DanhSach = danhSachDTO,
            Trang = trang,
            KichThuocTrang = kichThuocTrang,
            TongSoKetQua = tongSoKetQua,
            TongSoTrang = (int)Math.Ceiling(
                tongSoKetQua / (double)kichThuocTrang)
        };
    }

    // =====================================================
    // 9. XOA CHIA SE
    // =====================================================

    public async Task XoaChiaSeAsync(
        Guid maNguoiDung,
        Guid maLuotChiaSe,
        CancellationToken huyBo = default)
    {
        var chiaSe = await _coSoDuLieu.LuotChiaSeBaiViets
            .SingleOrDefaultAsync(
                x => x.MaLuotChiaSe == maLuotChiaSe,
                huyBo);

        if (chiaSe == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy lượt chia sẻ.");
        }

        if (chiaSe.MaNguoiDung != maNguoiDung)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status403Forbidden,
                "Bạn không có quyền xóa lượt chia sẻ này.");
        }

        // Bảng luot_chia_se_bai_viet không thiết kế xóa mềm.
        // Xóa bản ghi để bỏ Repost hoặc Quote.
        _coSoDuLieu.LuotChiaSeBaiViets.Remove(chiaSe);

        await _coSoDuLieu.SaveChangesAsync(huyBo);
    }

    // =====================================================
    // 10. HAM KIEM TRA NGUOI DUNG VA BAI VIET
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

    private async Task<Guid> KiemTraBaiVietAsync(
        Guid maBaiViet,
        CancellationToken huyBo)
    {
        var maChuBaiViet = await _coSoDuLieu.BaiViets
            .Where(x =>
                x.MaBaiViet == maBaiViet &&
                !x.DaXoa &&
                x.NguoiDung.DangHoatDong &&
                x.NguoiDung.ThoiDiemXacThucEmail != null)
            .Select(x => (Guid?)x.MaNguoiDung)
            .SingleOrDefaultAsync(huyBo);

        if (!maChuBaiViet.HasValue)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy bài viết.");
        }

        return maChuBaiViet.Value;
    }

    private async Task ThuTaoThongBaoAnToanAsync(
        Guid maNguoiNhan,
        Guid maNguoiThucHien,
        string loaiThongBao,
        Guid? maBaiViet,
        Guid? maBinhLuan,
        Guid? maLuotChiaSe,
        CancellationToken huyBo)
    {
        if (maNguoiNhan == maNguoiThucHien)
        {
            return;
        }

        try
        {
            await _dichVuThongBao.TaoThongBaoAsync(
                maNguoiNhan,
                maNguoiThucHien,
                loaiThongBao,
                maBaiViet,
                maBinhLuan,
                maLuotChiaSe,
                huyBo);
        }
        catch (Exception loi) when (loi is not OperationCanceledException || !huyBo.IsCancellationRequested)
        {
            _logger.LogWarning(
                loi,
                "Không thể tạo thông báo {LoaiThongBao} cho người dùng {MaNguoiNhan}.",
                loaiThongBao,
                maNguoiNhan);
        }
    }

    // =====================================================
    // 11. HAM TAO TRANG THAI THICH
    // =====================================================

    private async Task<TrangThaiThichBaiVietDTO> TaoTrangThaiThichAsync(
        Guid maNguoiDung,
        Guid maBaiViet,
        CancellationToken huyBo)
    {
        var daThich = await _coSoDuLieu.LuotThichBaiViets
            .AnyAsync(
                x =>
                    x.MaBaiViet == maBaiViet &&
                    x.MaNguoiDung == maNguoiDung,
                huyBo);

        var soLuotThich = await _coSoDuLieu.LuotThichBaiViets
            .CountAsync(
                x => x.MaBaiViet == maBaiViet,
                huyBo);

        return new TrangThaiThichBaiVietDTO
        {
            MaBaiViet = maBaiViet,
            DaThich = daThich,
            SoLuotThich = soLuotThich
        };
    }

    // =====================================================
    // 12. HAM LAY CHIA SE CUA NGUOI DUNG
    // =====================================================

    private async Task<ChiaSeResponseDTO> LayChiaSeCuaNguoiDungAsync(
        Guid maBaiViet,
        Guid maNguoiDung,
        CancellationToken huyBo)
    {
        var chiaSe = await _coSoDuLieu.LuotChiaSeBaiViets
            .AsNoTracking()
            .Include(x => x.NguoiDung)
            .SingleAsync(
                x =>
                    x.MaBaiViet == maBaiViet &&
                    x.MaNguoiDung == maNguoiDung &&
                    x.LoaiChiaSe == "chia_se_lai",
                huyBo);

        var danhSachNguoiDungDTO = await TaoDanhSachNguoiDungDTOAsync(
            new List<NguoiDung> { chiaSe.NguoiDung },
            maNguoiDung,
            huyBo);

        return TaoChiaSeDTO(
            chiaSe,
            danhSachNguoiDungDTO);
    }

    // =====================================================
    // 13. HAM LAY CHIA SE THEO MA
    // =====================================================

    private async Task<ChiaSeResponseDTO> LayChiaSeTheoMaAsync(
        Guid maLuotChiaSe,
        CancellationToken huyBo)
    {
        var chiaSe = await _coSoDuLieu.LuotChiaSeBaiViets
            .AsNoTracking()
            .Include(x => x.NguoiDung)
            .SingleAsync(
                x => x.MaLuotChiaSe == maLuotChiaSe,
                huyBo);

        var danhSachNguoiDungDTO = await TaoDanhSachNguoiDungDTOAsync(
            new List<NguoiDung> { chiaSe.NguoiDung },
            chiaSe.MaNguoiDung,
            huyBo);

        return TaoChiaSeDTO(
            chiaSe,
            danhSachNguoiDungDTO);
    }

    // =====================================================
    // 14. HAM TAO DTO NGUOI DUNG
    // =====================================================

    private async Task<Dictionary<Guid, NguoiDungDTO>>
        TaoDanhSachNguoiDungDTOAsync(
            IEnumerable<NguoiDung> danhSachNguoiDung,
            Guid? maNguoiXem,
            CancellationToken huyBo)
    {
        var danhSach = danhSachNguoiDung
            .GroupBy(x => x.MaNguoiDung)
            .Select(x => x.First())
            .ToList();

        var danhSachMaNguoiDung = danhSach
            .Select(x => x.MaNguoiDung)
            .ToList();

        if (danhSachMaNguoiDung.Count == 0)
        {
            return new Dictionary<Guid, NguoiDungDTO>();
        }

        var soNguoiTheoDoi = await _coSoDuLieu.LuotTheoDois
            .Where(x =>
                danhSachMaNguoiDung.Contains(
                    x.MaNguoiDuocTheoDoi))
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

        var soNguoiDangTheoDoi = await _coSoDuLieu.LuotTheoDois
            .Where(x =>
                danhSachMaNguoiDung.Contains(
                    x.MaNguoiTheoDoi))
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

        var dangTheoDoi = new HashSet<Guid>();

        if (maNguoiXem.HasValue)
        {
            dangTheoDoi = await _coSoDuLieu.LuotTheoDois
                .Where(x =>
                    x.MaNguoiTheoDoi == maNguoiXem.Value &&
                    danhSachMaNguoiDung.Contains(
                        x.MaNguoiDuocTheoDoi))
                .Select(x => x.MaNguoiDuocTheoDoi)
                .ToHashSetAsync(huyBo);
        }

        var ketQua = new Dictionary<Guid, NguoiDungDTO>();

        foreach (var nguoiDung in danhSach)
        {
            soNguoiTheoDoi.TryGetValue(
                nguoiDung.MaNguoiDung,
                out var demTheoDoi);

            soNguoiDangTheoDoi.TryGetValue(
                nguoiDung.MaNguoiDung,
                out var demDangTheoDoi);

            ketQua[nguoiDung.MaNguoiDung] = new NguoiDungDTO
            {
                MaNguoiDung = nguoiDung.MaNguoiDung,
                TenDangNhap = nguoiDung.TenDangNhap,
                HoTen = nguoiDung.HoTen,
                TieuSu = nguoiDung.TieuSu,

                DuongDanAnhDaiDien =
                    _dichVuLuuTru.TaoUrlCongKhai(
                        nguoiDung.DuongDanAnhDaiDien),

                DuongDanAnhBia =
                    _dichVuLuuTru.TaoUrlCongKhai(
                        nguoiDung.DuongDanAnhBia),

                NgayTao = nguoiDung.NgayTao,
                SoNguoiTheoDoi = demTheoDoi,
                SoNguoiDangTheoDoi = demDangTheoDoi,

                DangTheoDoi = dangTheoDoi.Contains(
                    nguoiDung.MaNguoiDung)
            };
        }

        return ketQua;
    }

    // =====================================================
    // 15. HAM CHUYEN BINH LUAN SANG DTO
    // =====================================================

    private BinhLuanResponseDTO TaoBinhLuanDTO(
        BinhLuan binhLuan,
        Dictionary<Guid, NguoiDungDTO> danhSachNguoiDungDTO,
        Guid? maNguoiXem)
    {
        var danhSachCamXuc = binhLuan.DaXoa
            ? new List<CamXucBinhLuanNhomDTO>()
            : binhLuan.CamXucBinhLuans
                .GroupBy(x => x.BieuTuong)
                .OrderBy(x => x.Key)
                .Select(nhom => new CamXucBinhLuanNhomDTO
                {
                    BieuTuong = nhom.Key,
                    SoLuong = nhom.Count(),
                    CuaToi = maNguoiXem.HasValue &&
                        nhom.Any(x => x.MaNguoiDung == maNguoiXem.Value),
                    DanhSachMaNguoiDung = nhom
                        .Select(x => x.MaNguoiDung)
                        .ToList()
                })
                .ToList();

        return new BinhLuanResponseDTO
        {
            MaBinhLuan = binhLuan.MaBinhLuan,
            MaBaiViet = binhLuan.MaBaiViet,
            MaBinhLuanCha = binhLuan.MaBinhLuanCha,

            NoiDung = binhLuan.DaXoa
                ? "Bình luận đã bị xóa."
                : binhLuan.NoiDung,

            DaXoa = binhLuan.DaXoa,
            NgayTao = binhLuan.NgayTao,

            NguoiBinhLuan = danhSachNguoiDungDTO[
                binhLuan.MaNguoiDung],

            DanhSachCamXuc = danhSachCamXuc
        };
    }

    // =====================================================
    // 16. HAM CHUYEN CHIA SE SANG DTO
    // =====================================================

    private ChiaSeResponseDTO TaoChiaSeDTO(
        LuotChiaSeBaiViet chiaSe,
        Dictionary<Guid, NguoiDungDTO> danhSachNguoiDungDTO)
    {
        return new ChiaSeResponseDTO
        {
            MaLuotChiaSe = chiaSe.MaLuotChiaSe,
            MaBaiViet = chiaSe.MaBaiViet,
            LoaiChiaSe = chiaSe.LoaiChiaSe,
            NoiDungKemTheo = chiaSe.NoiDungKemTheo,
            NgayTao = chiaSe.NgayTao,

            NguoiChiaSe = danhSachNguoiDungDTO[
                chiaSe.MaNguoiDung]
        };
    }
}