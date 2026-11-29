using System.Globalization;
using System.Text;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using MurMur.API.Data;
using MurMur.API.DTOs.TinNhan;
using MurMur.API.Helpers;
using MurMur.API.Hubs;
using MurMur.API.Models;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Services;

public class DichVuTinNhan : IDichVuTinNhan
{
    private const int KichThuocTrangToiDa = 50;
    private const int SoAnhToiDa = 5;
    private const long KichThuocAnhToiDa = 5 * 1024 * 1024;

    private readonly AppDbContext _coSoDuLieu;
    private readonly IDichVuLuuTru _dichVuLuuTru;
    private readonly IHubContext<ChatHub> _hubContext;
    private readonly ILogger<DichVuTinNhan> _logger;

    public DichVuTinNhan(
        AppDbContext coSoDuLieu,
        IDichVuLuuTru dichVuLuuTru,
        IHubContext<ChatHub> hubContext,
        ILogger<DichVuTinNhan> logger)
    {
        _coSoDuLieu = coSoDuLieu;
        _dichVuLuuTru = dichVuLuuTru;
        _hubContext = hubContext;
        _logger = logger;
    }

    // =====================================================
    // 1. GUI TIN NHAN CO THE KEM ANH
    // =====================================================

    public async Task<TinNhanResponseDTO> GuiTinNhanAsync(
        Guid maNguoiDung,
        Guid maCuocTroChuyen,
        GuiTinNhanDTO duLieu,
        CancellationToken huyBo = default)
    {
        await KiemTraNguoiDungAsync(maNguoiDung, huyBo);
        await KiemTraThanhVienAsync(maNguoiDung, maCuocTroChuyen, huyBo);

        var noiDung = string.IsNullOrWhiteSpace(duLieu.NoiDung)
            ? null
            : duLieu.NoiDung.Trim();

        var danhSachAnh = duLieu.DanhSachAnh ?? new List<IFormFile>();

        if (noiDung == null && danhSachAnh.Count == 0)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Tin nhắn phải có nội dung hoặc ít nhất một hình ảnh.");
        }

        if (noiDung != null && noiDung.Length > 2000)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Tin nhắn không được vượt quá 2000 ký tự.");
        }

        if (danhSachAnh.Count > SoAnhToiDa)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                $"Mỗi tin nhắn chỉ được gửi tối đa {SoAnhToiDa} ảnh.");
        }

        foreach (var tep in danhSachAnh)
        {
            if (tep == null || tep.Length <= 0)
            {
                throw new NgoaiLeNghiepVu(
                    StatusCodes.Status400BadRequest,
                    "Danh sách ảnh chứa tệp rỗng hoặc không hợp lệ.");
            }

            if (tep.Length > KichThuocAnhToiDa)
            {
                throw new NgoaiLeNghiepVu(
                    StatusCodes.Status400BadRequest,
                    "Mỗi ảnh không được vượt quá 5 MB.");
            }
        }

        if (duLieu.MaTinNhanTraLoi.HasValue)
        {
            var tinNhanGocHopLe = await _coSoDuLieu.TinNhans
                .AsNoTracking()
                .AnyAsync(
                    x =>
                        x.MaTinNhan == duLieu.MaTinNhanTraLoi.Value &&
                        x.MaCuocTroChuyen == maCuocTroChuyen &&
                        !x.DaXoa,
                    huyBo);

            if (!tinNhanGocHopLe)
            {
                throw new NgoaiLeNghiepVu(
                    StatusCodes.Status400BadRequest,
                    "Tin nhắn được trả lời không tồn tại hoặc không còn hợp lệ.");
            }
        }

        var cuocTroChuyen = await _coSoDuLieu.CuocTroChuyens
            .SingleOrDefaultAsync(
                x => x.MaCuocTroChuyen == maCuocTroChuyen,
                huyBo);

        if (cuocTroChuyen == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy cuộc trò chuyện.");
        }

        var thoiGianHienTai = DateTime.UtcNow;
        var tinNhan = new TinNhan
        {
            MaTinNhan = Guid.NewGuid(),
            MaCuocTroChuyen = maCuocTroChuyen,
            MaNguoiGui = maNguoiDung,
            NoiDung = noiDung,
            MaTinNhanTraLoi = duLieu.MaTinNhanTraLoi,
            DaXoa = false,
            NgayTao = thoiGianHienTai,
            ThoiDiemXoa = null
        };

        // Supabase Storage không tham gia transaction PostgreSQL.
        // Nếu DB lỗi sau khi upload, backend sẽ dọn các file vừa tải lên.
        var danhSachTepDaTaiLen = new List<ThongTinTepLuuTru>();

        try
        {
            for (var i = 0; i < danhSachAnh.Count; i++)
            {
                var thongTinTep = await _dichVuLuuTru.TaiAnhLenAsync(
                    "tin_nhan",
                    maNguoiDung,
                    danhSachAnh[i],
                    huyBo);

                danhSachTepDaTaiLen.Add(thongTinTep);
            }

            await using var giaoDich = await _coSoDuLieu.Database
                .BeginTransactionAsync(huyBo);

            cuocTroChuyen.NgayCapNhat = thoiGianHienTai;
            _coSoDuLieu.TinNhans.Add(tinNhan);

            for (var i = 0; i < danhSachTepDaTaiLen.Count; i++)
            {
                var thongTinTep = danhSachTepDaTaiLen[i];

                var tepTinNhan = new TepTinNhan
                {
                    MaTepTinNhan = Guid.NewGuid(),
                    MaTinNhan = tinNhan.MaTinNhan,
                    MaCuocTroChuyen = maCuocTroChuyen,
                    DuongDanLuuTru = thongTinTep.DuongDanLuuTru,
                    LoaiNoiDung = thongTinTep.LoaiNoiDung,
                    KichThuocByte = thongTinTep.KichThuocByte,
                    ThuTuHienThi = i + 1,
                    NgayTao = thoiGianHienTai
                };

                _coSoDuLieu.TepTinNhans.Add(tepTinNhan);
            }

            await _coSoDuLieu.SaveChangesAsync(huyBo);
            await giaoDich.CommitAsync(huyBo);
        }
        catch
        {
            await ThuXoaDanhSachTepAnToanAsync(danhSachTepDaTaiLen);
            throw;
        }

        var ketQua = await LayTinNhanTheoMaAsync(
            tinNhan.MaTinNhan,
            maNguoiDung,
            huyBo);

        await PhatTinNhanMoiAsync(tinNhan.MaTinNhan, huyBo);

        return ketQua;
    }

    // =====================================================
    // 2. LAY LICH SU TIN NHAN
    // =====================================================

    public async Task<KetQuaDanhSachTinNhanDTO> LayLichSuTinNhanAsync(
        Guid maNguoiDung,
        Guid maCuocTroChuyen,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo = default)
    {
        await KiemTraThanhVienAsync(maNguoiDung, maCuocTroChuyen, huyBo);

        trang = Math.Max(1, trang);
        kichThuocTrang = Math.Clamp(kichThuocTrang, 1, KichThuocTrangToiDa);

        var truyVan = _coSoDuLieu.TinNhans
            .Where(x => x.MaCuocTroChuyen == maCuocTroChuyen);

        var tongSoKetQua = await truyVan.CountAsync(huyBo);

        var danhSachTinNhan = await truyVan
            .AsNoTracking()
            .Include(x => x.NguoiGui)
            .Include(x => x.TinNhanTraLoi)
                .ThenInclude(x => x!.NguoiGui)
            .Include(x => x.TepTinNhans)
            .Include(x => x.CamXucTinNhans)
            .OrderByDescending(x => x.NgayTao)
            .ThenByDescending(x => x.MaTinNhan)
            .Skip((trang - 1) * kichThuocTrang)
            .Take(kichThuocTrang)
            .ToListAsync(huyBo);

        // Hiển thị tăng dần trong từng trang.
        danhSachTinNhan = danhSachTinNhan
            .OrderBy(x => x.NgayTao)
            .ThenBy(x => x.MaTinNhan)
            .ToList();

        return new KetQuaDanhSachTinNhanDTO
        {
            DanhSach = danhSachTinNhan
                .Select(x => TaoTinNhanDTO(x, maNguoiDung))
                .ToList(),
            Trang = trang,
            KichThuocTrang = kichThuocTrang,
            TongSoKetQua = tongSoKetQua,
            TongSoTrang = (int)Math.Ceiling(
                tongSoKetQua / (double)kichThuocTrang)
        };
    }

    // =====================================================
    // 3. XOA MEM TIN NHAN VA DON ANH/REACTION
    // =====================================================

    public async Task XoaTinNhanAsync(
        Guid maNguoiDung,
        Guid maTinNhan,
        CancellationToken huyBo = default)
    {
        var tinNhan = await _coSoDuLieu.TinNhans
            .Include(x => x.TepTinNhans)
            .Include(x => x.CamXucTinNhans)
            .SingleOrDefaultAsync(
                x => x.MaTinNhan == maTinNhan && !x.DaXoa,
                huyBo);

        if (tinNhan == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy tin nhắn.");
        }

        await KiemTraThanhVienAsync(maNguoiDung, tinNhan.MaCuocTroChuyen, huyBo);

        if (tinNhan.MaNguoiGui != maNguoiDung)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status403Forbidden,
                "Bạn không có quyền xóa tin nhắn của người khác.");
        }

        var danhSachDuongDan = tinNhan.TepTinNhans
            .Select(x => x.DuongDanLuuTru)
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .ToList();

        var cuocTroChuyen = await _coSoDuLieu.CuocTroChuyens
            .SingleAsync(
                x => x.MaCuocTroChuyen == tinNhan.MaCuocTroChuyen,
                huyBo);

        tinNhan.DaXoa = true;
        tinNhan.ThoiDiemXoa = DateTime.UtcNow;
        tinNhan.NoiDung = null;
        cuocTroChuyen.NgayCapNhat = DateTime.UtcNow;

        // Thu hồi tin nhắn thì bỏ metadata ảnh và reaction khỏi DB.
        _coSoDuLieu.TepTinNhans.RemoveRange(tinNhan.TepTinNhans);
        _coSoDuLieu.CamXucTinNhans.RemoveRange(tinNhan.CamXucTinNhans);

        await _coSoDuLieu.SaveChangesAsync(huyBo);

        // Chỉ xóa object sau khi metadata đã được xóa khỏi PostgreSQL.
        foreach (var duongDan in danhSachDuongDan)
        {
            await ThuXoaTepAnToanAsync(duongDan);
        }

        await PhatSuKienChoThanhVienAsync(
            tinNhan.MaCuocTroChuyen,
            "MessageDeleted",
            new
            {
                MaTinNhan = tinNhan.MaTinNhan,
                MaCuocTroChuyen = tinNhan.MaCuocTroChuyen,
                MaNguoiXoa = maNguoiDung,
                ThoiDiemXoa = tinNhan.ThoiDiemXoa
            },
            huyBo);
    }

    // =====================================================
    // 4. THEM / DOI / BO CAM XUC TIN NHAN
    // =====================================================

    public async Task<TinNhanResponseDTO> CapNhatCamXucAsync(
        Guid maNguoiDung,
        Guid maTinNhan,
        CapNhatCamXucTinNhanDTO duLieu,
        CancellationToken huyBo = default)
    {
        var tinNhan = await _coSoDuLieu.TinNhans
            .Include(x => x.NguoiGui)
            .Include(x => x.TinNhanTraLoi)
                .ThenInclude(x => x!.NguoiGui)
            .Include(x => x.TepTinNhans)
            .Include(x => x.CamXucTinNhans)
            .SingleOrDefaultAsync(
                x => x.MaTinNhan == maTinNhan && !x.DaXoa,
                huyBo);

        if (tinNhan == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy tin nhắn.");
        }

        await KiemTraThanhVienAsync(maNguoiDung, tinNhan.MaCuocTroChuyen, huyBo);

        var bieuTuong = (duLieu.BieuTuong ?? string.Empty).Trim();

        if (!LaMotBieuTuongCamXucHopLe(bieuTuong))
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Chỉ được chọn một biểu tượng cảm xúc hợp lệ.");
        }

        var camXucHienTai = tinNhan.CamXucTinNhans
            .SingleOrDefault(x => x.MaNguoiDung == maNguoiDung);

        if (camXucHienTai != null && camXucHienTai.BieuTuong == bieuTuong)
        {
            // Chọn lại emoji đang dùng sẽ gỡ reaction.
            _coSoDuLieu.CamXucTinNhans.Remove(camXucHienTai);
        }
        else if (camXucHienTai != null)
        {
            // Mỗi người chỉ có một reaction trên một tin nhắn.
            camXucHienTai.BieuTuong = bieuTuong;
            camXucHienTai.NgayTao = DateTime.UtcNow;
        }
        else
        {
            var camXucMoi = new CamXucTinNhan
            {
                MaTinNhan = tinNhan.MaTinNhan,
                MaCuocTroChuyen = tinNhan.MaCuocTroChuyen,
                MaNguoiDung = maNguoiDung,
                BieuTuong = bieuTuong,
                NgayTao = DateTime.UtcNow
            };

            _coSoDuLieu.CamXucTinNhans.Add(camXucMoi);
        }

        try
        {
            await _coSoDuLieu.SaveChangesAsync(huyBo);
        }
        catch (DbUpdateException)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status409Conflict,
                "Reaction vừa được cập nhật ở một thiết bị khác. Vui lòng tải lại tin nhắn.");
        }

        var ketQua = await LayTinNhanTheoMaAsync(maTinNhan, maNguoiDung, huyBo);

        await PhatSuKienChoThanhVienAsync(
            tinNhan.MaCuocTroChuyen,
            "MessageReactionUpdated",
            new
            {
                MaTinNhan = maTinNhan,
                MaCuocTroChuyen = tinNhan.MaCuocTroChuyen,
                DanhSachCamXuc = ketQua.DanhSachCamXuc
            },
            huyBo);

        return ketQua;
    }

    // =====================================================
    // 5. KIEM TRA NGUOI DUNG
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
    // 6. KIEM TRA THANH VIEN
    // =====================================================

    private async Task KiemTraThanhVienAsync(
        Guid maNguoiDung,
        Guid maCuocTroChuyen,
        CancellationToken huyBo)
    {
        var tonTai = await _coSoDuLieu.ThanhVienCuocTroChuyens
            .AnyAsync(
                x =>
                    x.MaCuocTroChuyen == maCuocTroChuyen &&
                    x.MaNguoiDung == maNguoiDung &&
                    x.ThoiDiemRoi == null &&
                    x.NguoiDung.DangHoatDong &&
                    x.NguoiDung.ThoiDiemXacThucEmail != null,
                huyBo);

        if (!tonTai)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status403Forbidden,
                "Bạn không có quyền truy cập cuộc trò chuyện này.");
        }
    }

    // =====================================================
    // 7. LAY TIN NHAN THEO MA
    // =====================================================

    private async Task<TinNhanResponseDTO> LayTinNhanTheoMaAsync(
        Guid maTinNhan,
        Guid maNguoiXem,
        CancellationToken huyBo)
    {
        var tinNhan = await _coSoDuLieu.TinNhans
            .AsNoTracking()
            .Include(x => x.NguoiGui)
            .Include(x => x.TinNhanTraLoi)
                .ThenInclude(x => x!.NguoiGui)
            .Include(x => x.TepTinNhans)
            .Include(x => x.CamXucTinNhans)
            .SingleOrDefaultAsync(
                x => x.MaTinNhan == maTinNhan,
                huyBo);

        if (tinNhan == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy tin nhắn vừa tạo.");
        }

        return TaoTinNhanDTO(tinNhan, maNguoiXem);
    }

    // =====================================================
    // 8. PHAT TIN NHAN MOI QUA SIGNALR
    // =====================================================

    private async Task PhatTinNhanMoiAsync(
        Guid maTinNhan,
        CancellationToken huyBo)
    {
        var tinNhan = await _coSoDuLieu.TinNhans
            .AsNoTracking()
            .Include(x => x.NguoiGui)
            .Include(x => x.TinNhanTraLoi)
                .ThenInclude(x => x!.NguoiGui)
            .Include(x => x.TepTinNhans)
            .Include(x => x.CamXucTinNhans)
            .SingleOrDefaultAsync(
                x => x.MaTinNhan == maTinNhan,
                huyBo);

        if (tinNhan == null)
        {
            return;
        }

        var danhSachMaNguoiDung = await _coSoDuLieu.ThanhVienCuocTroChuyens
            .AsNoTracking()
            .Where(x =>
                x.MaCuocTroChuyen == tinNhan.MaCuocTroChuyen &&
                x.ThoiDiemRoi == null &&
                x.NguoiDung.DangHoatDong &&
                x.NguoiDung.ThoiDiemXacThucEmail != null)
            .Select(x => x.MaNguoiDung)
            .ToListAsync(huyBo);

        foreach (var maNguoiNhan in danhSachMaNguoiDung)
        {
            var duLieuGui = TaoTinNhanDTO(tinNhan, maNguoiNhan);

            await GuiSuKienDenNguoiDungAsync(
                maNguoiNhan,
                "ReceiveMessage",
                duLieuGui,
                huyBo);
        }
    }

    // =====================================================
    // 9. PHAT SU KIEN DEN CAC THANH VIEN CUOC TRO CHUYEN
    // =====================================================

    private async Task PhatSuKienChoThanhVienAsync(
        Guid maCuocTroChuyen,
        string tenSuKien,
        object duLieu,
        CancellationToken huyBo)
    {
        var danhSachMaNguoiDung = await _coSoDuLieu.ThanhVienCuocTroChuyens
            .AsNoTracking()
            .Where(x =>
                x.MaCuocTroChuyen == maCuocTroChuyen &&
                x.ThoiDiemRoi == null &&
                x.NguoiDung.DangHoatDong &&
                x.NguoiDung.ThoiDiemXacThucEmail != null)
            .Select(x => x.MaNguoiDung)
            .ToListAsync(huyBo);

        foreach (var maNguoiNhan in danhSachMaNguoiDung)
        {
            await GuiSuKienDenNguoiDungAsync(
                maNguoiNhan,
                tenSuKien,
                duLieu,
                huyBo);
        }
    }

    // =====================================================
    // 10. GUI SU KIEN DEN MOT NGUOI DUNG
    // =====================================================

    private async Task GuiSuKienDenNguoiDungAsync(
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
            // Dữ liệu đã lưu; SignalR không thay thế PostgreSQL.
        }
        catch (Exception loi)
        {
            _logger.LogWarning(
                loi,
                "Không thể phát sự kiện SignalR {TenSuKien} đến người dùng {MaNguoiDung}.",
                tenSuKien,
                maNguoiDung);
        }
    }

    // =====================================================
    // 11. CHUYEN TIN NHAN SANG DTO
    // =====================================================

    private TinNhanResponseDTO TaoTinNhanDTO(
        TinNhan tinNhan,
        Guid maNguoiXem)
    {
        TinNhanDuocTraLoiDTO? tinNhanDuocTraLoi = null;

        if (tinNhan.TinNhanTraLoi != null)
        {
            var tinGoc = tinNhan.TinNhanTraLoi;

            tinNhanDuocTraLoi = new TinNhanDuocTraLoiDTO
            {
                MaTinNhan = tinGoc.MaTinNhan,
                MaNguoiGui = tinGoc.MaNguoiGui,
                TenNguoiGui = tinGoc.NguoiGui.TenDangNhap,
                NoiDung = tinGoc.DaXoa
                    ? "Tin nhắn đã bị thu hồi."
                    : tinGoc.NoiDung,
                DaXoa = tinGoc.DaXoa
            };
        }

        var danhSachTep = tinNhan.DaXoa
            ? new List<TepTinNhanResponseDTO>()
            : tinNhan.TepTinNhans
                .OrderBy(x => x.ThuTuHienThi)
                .Select(x => new TepTinNhanResponseDTO
                {
                    MaTepTinNhan = x.MaTepTinNhan,
                    UrlCongKhai = _dichVuLuuTru.TaoUrlCongKhai(
                        x.DuongDanLuuTru) ?? string.Empty,
                    LoaiNoiDung = x.LoaiNoiDung,
                    KichThuocByte = x.KichThuocByte,
                    ThuTuHienThi = x.ThuTuHienThi
                })
                .ToList();

        var danhSachCamXuc = tinNhan.DaXoa
            ? new List<CamXucTinNhanNhomDTO>()
            : tinNhan.CamXucTinNhans
                .GroupBy(x => x.BieuTuong)
                .OrderBy(x => x.Key)
                .Select(nhom => new CamXucTinNhanNhomDTO
                {
                    BieuTuong = nhom.Key,
                    SoLuong = nhom.Count(),
                    CuaToi = nhom.Any(x => x.MaNguoiDung == maNguoiXem),
                    DanhSachMaNguoiDung = nhom
                        .Select(x => x.MaNguoiDung)
                        .ToList()
                })
                .ToList();

        return new TinNhanResponseDTO
        {
            MaTinNhan = tinNhan.MaTinNhan,
            MaCuocTroChuyen = tinNhan.MaCuocTroChuyen,
            MaNguoiGui = tinNhan.MaNguoiGui,
            TenDangNhapNguoiGui = tinNhan.NguoiGui.TenDangNhap,
            HoTenNguoiGui = tinNhan.NguoiGui.HoTen,
            AnhDaiDienNguoiGui = _dichVuLuuTru.TaoUrlCongKhai(
                tinNhan.NguoiGui.DuongDanAnhDaiDien),
            NoiDung = tinNhan.DaXoa
                ? "Tin nhắn đã bị thu hồi."
                : tinNhan.NoiDung,
            NgayTao = tinNhan.NgayTao,
            LaTinNhanCuaToi = tinNhan.MaNguoiGui == maNguoiXem,
            DaXoa = tinNhan.DaXoa,
            TinNhanDuocTraLoi = tinNhanDuocTraLoi,
            DanhSachTepTinNhan = danhSachTep,
            DanhSachCamXuc = danhSachCamXuc
        };
    }

    // =====================================================
    // 12. KIEM TRA MOT EMOJI / GRAPHEME
    // =====================================================

    private static bool LaMotBieuTuongCamXucHopLe(string bieuTuong)
    {
        if (string.IsNullOrWhiteSpace(bieuTuong))
        {
            return false;
        }

        // Một grapheme có thể gồm nhiều Unicode Rune, ví dụ emoji có màu da,
        // cờ quốc gia hoặc chuỗi emoji nối bằng Zero Width Joiner.
        var viTriGrapheme = StringInfo.ParseCombiningCharacters(bieuTuong);

        if (viTriGrapheme.Length != 1)
        {
            return false;
        }

        var coMaEmoji = false;

        foreach (var rune in bieuTuong.EnumerateRunes())
        {
            var ma = rune.Value;

            if ((ma >= 0x1F000 && ma <= 0x1FAFF) ||
                (ma >= 0x2600 && ma <= 0x27BF))
            {
                coMaEmoji = true;
                break;
            }
        }

        // Hỗ trợ keycap: 1️⃣, 2️⃣, #️⃣, *️⃣.
        var laKeycap = bieuTuong.Contains('\u20E3') &&
            (bieuTuong[0] == '#' || bieuTuong[0] == '*' ||
             (bieuTuong[0] >= '0' && bieuTuong[0] <= '9'));

        return coMaEmoji || laKeycap;
    }

    // =====================================================
    // 13. DON FILE NEU GIAO DICH THAT BAI
    // =====================================================

    private async Task ThuXoaDanhSachTepAnToanAsync(
        IEnumerable<ThongTinTepLuuTru> danhSachTep)
    {
        foreach (var tep in danhSachTep)
        {
            await ThuXoaTepAnToanAsync(tep.DuongDanLuuTru);
        }
    }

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
            _logger.LogWarning(
                loi,
                "Không thể xóa file {DuongDan} khỏi Supabase Storage.",
                duongDan);
        }
    }
}
