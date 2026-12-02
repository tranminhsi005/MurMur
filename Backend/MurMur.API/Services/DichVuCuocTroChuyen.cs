
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Logging;
using Microsoft.EntityFrameworkCore;
using MurMur.API.Data;
using MurMur.API.DTOs.CuocTroChuyen;
using MurMur.API.DTOs.NguoiDung;
using MurMur.API.Helpers;
using MurMur.API.Hubs;
using MurMur.API.Models;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Services;

public class DichVuCuocTroChuyen : IDichVuCuocTroChuyen
{
    private readonly AppDbContext _coSoDuLieu;
    private readonly IDichVuLuuTru _dichVuLuuTru;
    private readonly IHubContext<ChatHub> _hubContext;
    private readonly IQuanLyKetNoiSignalR _quanLyKetNoi;
    private readonly ILogger<DichVuCuocTroChuyen> _logger;

    private const int SoThanhVienToiDa = 50;
    private const int KichThuocTrangToiDa = 30;

    public DichVuCuocTroChuyen(
        AppDbContext coSoDuLieu,
        IDichVuLuuTru dichVuLuuTru,
        IHubContext<ChatHub> hubContext,
        IQuanLyKetNoiSignalR quanLyKetNoi,
        ILogger<DichVuCuocTroChuyen> logger)
    {
        _coSoDuLieu = coSoDuLieu;
        _dichVuLuuTru = dichVuLuuTru;
        _hubContext = hubContext;
        _quanLyKetNoi = quanLyKetNoi;
        _logger = logger;
    }

    // =====================================================
    // 1. TAO HOAC LAY CHAT CA NHAN
    // =====================================================

    public async Task<CuocTroChuyenResponseDTO>
        TaoHoacLayCuocTroChuyenCaNhanAsync(
            Guid maNguoiDung,
            Guid maNguoiDungDoiThoai,
            CancellationToken huyBo = default)
    {
        if (maNguoiDung == maNguoiDungDoiThoai)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Bạn không thể tạo cuộc trò chuyện với chính mình.");
        }

        await KiemTraNguoiDungAsync(maNguoiDung, huyBo);

        await KiemTraNguoiDungAsync(
            maNguoiDungDoiThoai,
            huyBo);

        // Sắp xếp UUID để cặp người dùng luôn có cùng một thứ tự.
        Guid maNguoiDungThuNhat;
        Guid maNguoiDungThuHai;

        if (maNguoiDung.CompareTo(maNguoiDungDoiThoai) < 0)
        {
            maNguoiDungThuNhat = maNguoiDung;
            maNguoiDungThuHai = maNguoiDungDoiThoai;
        }
        else
        {
            maNguoiDungThuNhat = maNguoiDungDoiThoai;
            maNguoiDungThuHai = maNguoiDung;
        }

        var cuocTroChuyen = await _coSoDuLieu.CuocTroChuyens
            .AsNoTracking()
            .SingleOrDefaultAsync(
                x =>
                    x.LoaiCuocTroChuyen == "ca_nhan" &&
                    x.MaNguoiDungThuNhat == maNguoiDungThuNhat &&
                    x.MaNguoiDungThuHai == maNguoiDungThuHai,
                huyBo);

        if (cuocTroChuyen != null)
        {
            return await TaoCuocTroChuyenResponseAsync(
                cuocTroChuyen.MaCuocTroChuyen,
                maNguoiDung,
                huyBo);
        }

        var thoiGianHienTai = DateTime.UtcNow;

        var maCuocTroChuyen = Guid.NewGuid();

        var cuocTroChuyenMoi = new CuocTroChuyen
        {
            MaCuocTroChuyen = maCuocTroChuyen,
            MaNguoiDungThuNhat = maNguoiDungThuNhat,
            MaNguoiDungThuHai = maNguoiDungThuHai,
            LoaiCuocTroChuyen = "ca_nhan",
            TenCuocTroChuyen = null,
            DuongDanAnhDaiDien = null,
            MaNguoiTao = maNguoiDung,
            NgayTao = thoiGianHienTai,
            NgayCapNhat = thoiGianHienTai
        };

        var thanhVienThuNhat = new ThanhVienCuocTroChuyen
        {
            MaCuocTroChuyen = maCuocTroChuyen,
            MaNguoiDung = maNguoiDungThuNhat,
            VaiTro = maNguoiDungThuNhat == maNguoiDung
                ? "quan_tri"
                : "thanh_vien",
            NgayThamGia = thoiGianHienTai,
            ThoiDiemDocDen = thoiGianHienTai
        };

        var thanhVienThuHai = new ThanhVienCuocTroChuyen
        {
            MaCuocTroChuyen = maCuocTroChuyen,
            MaNguoiDung = maNguoiDungThuHai,
            VaiTro = maNguoiDungThuHai == maNguoiDung
                ? "quan_tri"
                : "thanh_vien",
            NgayThamGia = thoiGianHienTai,
            ThoiDiemDocDen = thoiGianHienTai
        };

        // Lưu cuộc trò chuyện và hai thành viên trong một giao dịch.
        await using var giaoDich = await _coSoDuLieu.Database
            .BeginTransactionAsync(huyBo);

        try
        {
            _coSoDuLieu.CuocTroChuyens.Add(cuocTroChuyenMoi);

            _coSoDuLieu.ThanhVienCuocTroChuyens.AddRange(
                thanhVienThuNhat,
                thanhVienThuHai);

            await _coSoDuLieu.SaveChangesAsync(huyBo);

            await giaoDich.CommitAsync(huyBo);
        }
        catch (DbUpdateException)
        {
            await giaoDich.RollbackAsync(huyBo);

            // Có thể một request khác đã tạo cùng cặp người dùng.
            _coSoDuLieu.ChangeTracker.Clear();

            var cuocDaTonTai = await _coSoDuLieu.CuocTroChuyens
                .AsNoTracking()
                .SingleOrDefaultAsync(
                    x =>
                        x.LoaiCuocTroChuyen == "ca_nhan" &&
                        x.MaNguoiDungThuNhat == maNguoiDungThuNhat &&
                        x.MaNguoiDungThuHai == maNguoiDungThuHai,
                    huyBo);

            if (cuocDaTonTai != null)
            {
                return await TaoCuocTroChuyenResponseAsync(
                    cuocDaTonTai.MaCuocTroChuyen,
                    maNguoiDung,
                    huyBo);
            }

            throw;
        }

        await DongBoNhomSignalRAsync(
            maCuocTroChuyen,
            new[] { maNguoiDungThuNhat, maNguoiDungThuHai },
            true,
            huyBo);

        await PhatSuKienChoThanhVienAsync(
            maCuocTroChuyen,
            "ConversationCreated",
            new { MaCuocTroChuyen = maCuocTroChuyen },
            huyBo);

        return await TaoCuocTroChuyenResponseAsync(
            maCuocTroChuyen,
            maNguoiDung,
            huyBo);
    }

    // =====================================================
    // 2. TAO NHOM CHAT
    // =====================================================

    public async Task<CuocTroChuyenResponseDTO> TaoNhomChatAsync(
        Guid maNguoiDung,
        TaoNhomChatDTO duLieu,
        CancellationToken huyBo = default)
    {
        await KiemTraNguoiDungAsync(maNguoiDung, huyBo);

        var tenNhom = duLieu.TenCuocTroChuyen.Trim();

        if (tenNhom.Length == 0 || tenNhom.Length > 100)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Tên nhóm phải có từ 1 đến 100 ký tự.");
        }

        if (duLieu.DanhSachMaNguoiDung == null ||
            duLieu.DanhSachMaNguoiDung.Count == 0)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Vui lòng chọn ít nhất một thành viên khác.");
        }

        if (duLieu.DanhSachMaNguoiDung.Count > SoThanhVienToiDa - 1)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Nhóm chỉ được có tối đa 50 thành viên, tính cả người tạo.");
        }

        var danhSachMaNguoiDung = duLieu.DanhSachMaNguoiDung
            .Distinct()
            .ToList();

        if (danhSachMaNguoiDung.Count !=
            duLieu.DanhSachMaNguoiDung.Count)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Danh sách thành viên chứa người dùng bị trùng.");
        }

        if (danhSachMaNguoiDung.Contains(maNguoiDung))
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Không cần thêm chính bạn vào danh sách thành viên.");
        }

        // Chỉ thêm tài khoản đang hoạt động và đã xác thực email.
        var danhSachNguoiDungHopLe = await _coSoDuLieu.NguoiDungs
            .Where(x =>
                danhSachMaNguoiDung.Contains(x.MaNguoiDung) &&
                x.DangHoatDong &&
                x.ThoiDiemXacThucEmail != null)
            .Select(x => x.MaNguoiDung)
            .ToListAsync(huyBo);

        if (danhSachNguoiDungHopLe.Count !=
            danhSachMaNguoiDung.Count)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Có tài khoản không tồn tại, bị khóa hoặc chưa xác thực email.");
        }

        var thoiGianHienTai = DateTime.UtcNow;
        var maCuocTroChuyen = Guid.NewGuid();

        var cuocTroChuyen = new CuocTroChuyen
        {
            MaCuocTroChuyen = maCuocTroChuyen,

            // Nhóm không sử dụng hai cột thành viên chat cá nhân.
            MaNguoiDungThuNhat = null,
            MaNguoiDungThuHai = null,

            LoaiCuocTroChuyen = "nhom",
            TenCuocTroChuyen = tenNhom,
            DuongDanAnhDaiDien = null,

            MaNguoiTao = maNguoiDung,

            NgayTao = thoiGianHienTai,
            NgayCapNhat = thoiGianHienTai
        };

        _coSoDuLieu.CuocTroChuyens.Add(cuocTroChuyen);

        // Người tạo nhóm là quản trị viên.
        var thanhVienTaoNhom = new ThanhVienCuocTroChuyen
        {
            MaCuocTroChuyen = maCuocTroChuyen,
            MaNguoiDung = maNguoiDung,
            VaiTro = "quan_tri",
            NgayThamGia = thoiGianHienTai,
            ThoiDiemDocDen = thoiGianHienTai
        };

        _coSoDuLieu.ThanhVienCuocTroChuyens.Add(
            thanhVienTaoNhom);

        foreach (var maThanhVien in danhSachMaNguoiDung)
        {
            var thanhVien = new ThanhVienCuocTroChuyen
            {
                MaCuocTroChuyen = maCuocTroChuyen,
                MaNguoiDung = maThanhVien,
                VaiTro = "thanh_vien",
                NgayThamGia = thoiGianHienTai,
                ThoiDiemDocDen = thoiGianHienTai
            };

            _coSoDuLieu.ThanhVienCuocTroChuyens.Add(thanhVien);
        }

        await using var giaoDich = await _coSoDuLieu.Database
            .BeginTransactionAsync(huyBo);

        try
        {
            await _coSoDuLieu.SaveChangesAsync(huyBo);

            await giaoDich.CommitAsync(huyBo);
        }
        catch (DbUpdateException)
        {
            await giaoDich.RollbackAsync(huyBo);

            throw new NgoaiLeNghiepVu(
                StatusCodes.Status409Conflict,
                "Không thể tạo nhóm. Vui lòng kiểm tra lại thành viên và giới hạn nhóm.");
        }

        await DongBoNhomSignalRAsync(
            maCuocTroChuyen,
            danhSachMaNguoiDung.Append(maNguoiDung),
            true,
            huyBo);

        await PhatSuKienChoThanhVienAsync(
            maCuocTroChuyen,
            "ConversationCreated",
            new { MaCuocTroChuyen = maCuocTroChuyen },
            huyBo);

        return await TaoCuocTroChuyenResponseAsync(
            maCuocTroChuyen,
            maNguoiDung,
            huyBo);
    }

    // =====================================================
    // 3. LAY DANH SACH CUOC TRO CHUYEN
    // =====================================================

    public async Task<KetQuaDanhSachCuocTroChuyenDTO>
        LayDanhSachCuocTroChuyenAsync(
            Guid maNguoiDung,
            int trang,
            int kichThuocTrang,
            CancellationToken huyBo = default)
    {
        await KiemTraNguoiDungAsync(maNguoiDung, huyBo);

        trang = Math.Max(1, trang);

        kichThuocTrang = Math.Clamp(
            kichThuocTrang,
            1,
            KichThuocTrangToiDa);

        var truyVan = _coSoDuLieu.ThanhVienCuocTroChuyens
            .Where(x =>
                x.MaNguoiDung == maNguoiDung &&
                x.ThoiDiemRoi == null);

        var tongSoKetQua = await truyVan.CountAsync(huyBo);

        var danhSachMaCuocTroChuyen = await truyVan
            .OrderByDescending(x => x.CuocTroChuyen.NgayCapNhat)
            .ThenByDescending(x => x.MaCuocTroChuyen)
            .Skip((trang - 1) * kichThuocTrang)
            .Take(kichThuocTrang)
            .Select(x => x.MaCuocTroChuyen)
            .ToListAsync(huyBo);

        var danhSach = new List<CuocTroChuyenResponseDTO>();

        foreach (var maCuocTroChuyen in danhSachMaCuocTroChuyen)
        {
            var ketQua = await TaoCuocTroChuyenResponseAsync(
                maCuocTroChuyen,
                maNguoiDung,
                huyBo);

            danhSach.Add(ketQua);
        }

        return new KetQuaDanhSachCuocTroChuyenDTO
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
    // 4. LAY CHI TIET CUOC TRO CHUYEN
    // =====================================================

    public async Task<CuocTroChuyenResponseDTO>
        LayChiTietCuocTroChuyenAsync(
            Guid maNguoiDung,
            Guid maCuocTroChuyen,
            CancellationToken huyBo = default)
    {
        await KiemTraThanhVienAsync(
            maNguoiDung,
            maCuocTroChuyen,
            huyBo);

        return await TaoCuocTroChuyenResponseAsync(
            maCuocTroChuyen,
            maNguoiDung,
            huyBo);
    }

    // =====================================================
    // 5. THEM THANH VIEN VAO NHOM
    // =====================================================

    public async Task<CuocTroChuyenResponseDTO> ThemThanhVienAsync(
        Guid maNguoiDung,
        Guid maCuocTroChuyen,
        ThemThanhVienNhomDTO duLieu,
        CancellationToken huyBo = default)
    {
        var thanhVienQuanTri = await KiemTraQuanTriNhomAsync(
            maNguoiDung,
            maCuocTroChuyen,
            huyBo);

        var danhSachMaNguoiDung = duLieu.DanhSachMaNguoiDung;

        if (danhSachMaNguoiDung == null ||
            danhSachMaNguoiDung.Count == 0)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Vui lòng chọn thành viên cần thêm.");
        }

        var danhSachMaNguoiDungMoi = danhSachMaNguoiDung
            .Distinct()
            .ToList();

        if (danhSachMaNguoiDungMoi.Count !=
            danhSachMaNguoiDung.Count)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Danh sách thành viên chứa người dùng bị trùng.");
        }

        if (danhSachMaNguoiDungMoi.Contains(maNguoiDung))
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Bạn đã là thành viên của nhóm.");
        }

        var danhSachNguoiDungHopLe = await _coSoDuLieu.NguoiDungs
            .Where(x =>
                danhSachMaNguoiDungMoi.Contains(x.MaNguoiDung) &&
                x.DangHoatDong &&
                x.ThoiDiemXacThucEmail != null)
            .Select(x => x.MaNguoiDung)
            .ToListAsync(huyBo);

        if (danhSachNguoiDungHopLe.Count !=
            danhSachMaNguoiDungMoi.Count)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Có tài khoản không tồn tại, bị khóa hoặc chưa xác thực email.");
        }

        // Lấy cả thành viên cũ đã rời nhóm để có thể khôi phục.
        var danhSachThanhVienCu = await _coSoDuLieu
            .ThanhVienCuocTroChuyens
            .Where(x =>
                x.MaCuocTroChuyen == maCuocTroChuyen &&
                danhSachMaNguoiDungMoi.Contains(x.MaNguoiDung))
            .ToListAsync(huyBo);

        var thoiGianHienTai = DateTime.UtcNow;

        foreach (var maThanhVien in danhSachMaNguoiDungMoi)
        {
            var thanhVienCu = danhSachThanhVienCu
                .SingleOrDefault(x => x.MaNguoiDung == maThanhVien);

            if (thanhVienCu == null)
            {
                // Người chưa từng tham gia nhóm.
                var thanhVienMoi = new ThanhVienCuocTroChuyen
                {
                    MaCuocTroChuyen = maCuocTroChuyen,
                    MaNguoiDung = maThanhVien,
                    VaiTro = "thanh_vien",
                    NgayThamGia = thoiGianHienTai,
                    ThoiDiemDocDen = thoiGianHienTai,
                    ThoiDiemRoi = null
                };

                _coSoDuLieu.ThanhVienCuocTroChuyens.Add(
                    thanhVienMoi);
            }
            else if (thanhVienCu.ThoiDiemRoi != null)
            {
                // Người đã từng rời nhóm: khôi phục quan hệ.
                thanhVienCu.VaiTro = "thanh_vien";
                thanhVienCu.NgayThamGia = thoiGianHienTai;
                thanhVienCu.ThoiDiemDocDen = thoiGianHienTai;
                thanhVienCu.ThoiDiemRoi = null;
            }
            // Nếu đã là thành viên hoạt động thì không thêm lại.
        }

        var cuocTroChuyen = await _coSoDuLieu.CuocTroChuyens
            .SingleAsync(
                x => x.MaCuocTroChuyen == maCuocTroChuyen,
                huyBo);

        cuocTroChuyen.NgayCapNhat = thoiGianHienTai;

        await using var giaoDich = await _coSoDuLieu.Database
            .BeginTransactionAsync(huyBo);

        try
        {
            await _coSoDuLieu.SaveChangesAsync(huyBo);

            await giaoDich.CommitAsync(huyBo);
        }
        catch (DbUpdateException)
        {
            await giaoDich.RollbackAsync(huyBo);

            throw new NgoaiLeNghiepVu(
                StatusCodes.Status409Conflict,
                "Không thể thêm thành viên. Nhóm chỉ được có tối đa 50 thành viên.");
        }

        await DongBoNhomSignalRAsync(
            maCuocTroChuyen,
            danhSachMaNguoiDungMoi,
            true,
            huyBo);

        await PhatSuKienChoThanhVienAsync(
            maCuocTroChuyen,
            "MemberAdded",
            new
            {
                MaCuocTroChuyen = maCuocTroChuyen,
                DanhSachMaNguoiDung = danhSachMaNguoiDungMoi
            },
            huyBo);

        return await TaoCuocTroChuyenResponseAsync(
            maCuocTroChuyen,
            maNguoiDung,
            huyBo);
    }

    // =====================================================
    // 6. XOA THANH VIEN KHOI NHOM
    // =====================================================

    public async Task XoaThanhVienAsync(
        Guid maNguoiDung,
        Guid maCuocTroChuyen,
        Guid maNguoiDungBiXoa,
        CancellationToken huyBo = default)
    {
        var thanhVienQuanTri = await KiemTraQuanTriNhomAsync(
            maNguoiDung,
            maCuocTroChuyen,
            huyBo);

        if (maNguoiDung == maNguoiDungBiXoa)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Bạn hãy sử dụng chức năng rời nhóm.");
        }

        var thanhVienBiXoa = await _coSoDuLieu
            .ThanhVienCuocTroChuyens
            .SingleOrDefaultAsync(
                x =>
                    x.MaCuocTroChuyen == maCuocTroChuyen &&
                    x.MaNguoiDung == maNguoiDungBiXoa &&
                    x.ThoiDiemRoi == null,
                huyBo);

        if (thanhVienBiXoa == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy thành viên đang hoạt động trong nhóm.");
        }

        var cuocTroChuyen = await _coSoDuLieu.CuocTroChuyens
            .SingleAsync(
                x => x.MaCuocTroChuyen == maCuocTroChuyen,
                huyBo);

        if (thanhVienBiXoa.MaNguoiDung == cuocTroChuyen.MaNguoiTao)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Không thể xóa người tạo nhóm. Người tạo phải chuyển quyền quản trị trước.");
        }

        if (thanhVienBiXoa.VaiTro == "quan_tri" &&
            thanhVienQuanTri.MaNguoiDung != cuocTroChuyen.MaNguoiTao)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status403Forbidden,
                "Chỉ người tạo nhóm mới có quyền xóa quản trị viên khác.");
        }

        thanhVienBiXoa.ThoiDiemRoi = DateTime.UtcNow;

        cuocTroChuyen.NgayCapNhat = DateTime.UtcNow;

        await _coSoDuLieu.SaveChangesAsync(huyBo);

        await DongBoNhomSignalRAsync(
            maCuocTroChuyen,
            new[] { maNguoiDungBiXoa },
            false,
            huyBo);

        var duLieuSuKien = new
        {
            MaCuocTroChuyen = maCuocTroChuyen,
            MaNguoiDung = maNguoiDungBiXoa
        };

        // Người bị xóa không còn nằm trong danh sách thành viên hoạt động,
        // nên thông báo riêng cho họ để giao diện đóng cuộc trò chuyện.
        await PhatSuKienDenNguoiDungAsync(
            maNguoiDungBiXoa,
            "MemberRemoved",
            duLieuSuKien,
            huyBo);

        await PhatSuKienChoThanhVienAsync(
            maCuocTroChuyen,
            "MemberRemoved",
            duLieuSuKien,
            huyBo);
    }

    // =====================================================
    // 7. ROI NHOM
    // =====================================================

    public async Task RoiNhomAsync(
        Guid maNguoiDung,
        Guid maCuocTroChuyen,
        CancellationToken huyBo = default)
    {
        var thanhVien = await KiemTraThanhVienAsync(
            maNguoiDung,
            maCuocTroChuyen,
            huyBo);

        var cuocTroChuyen = await _coSoDuLieu.CuocTroChuyens
            .SingleAsync(
                x => x.MaCuocTroChuyen == maCuocTroChuyen,
                huyBo);

        if (cuocTroChuyen.LoaiCuocTroChuyen != "nhom")
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Chức năng rời nhóm chỉ dùng cho cuộc trò chuyện nhóm.");
        }

        var danhSachThanhVienConLai = await _coSoDuLieu
            .ThanhVienCuocTroChuyens
            .Where(x =>
                x.MaCuocTroChuyen == maCuocTroChuyen &&
                x.MaNguoiDung != maNguoiDung &&
                x.ThoiDiemRoi == null)
            .OrderBy(x => x.NgayThamGia)
            .ToListAsync(huyBo);

        if (danhSachThanhVienConLai.Count == 0)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Bạn là thành viên cuối cùng. Không thể rời nhóm lúc này.");
        }

        // Nếu người rời là quản trị viên cuối cùng,
        // tự động chuyển quyền cho thành viên tham gia sớm nhất.
        if (thanhVien.VaiTro == "quan_tri")
        {
            var conQuanTriVien = danhSachThanhVienConLai
                .Any(x => x.VaiTro == "quan_tri");

            if (!conQuanTriVien)
            {
                var quanTriVienMoi = danhSachThanhVienConLai[0];

                quanTriVienMoi.VaiTro = "quan_tri";
            }
        }

        thanhVien.ThoiDiemRoi = DateTime.UtcNow;

        cuocTroChuyen.NgayCapNhat = DateTime.UtcNow;

        await _coSoDuLieu.SaveChangesAsync(huyBo);

        await DongBoNhomSignalRAsync(
            maCuocTroChuyen,
            new[] { maNguoiDung },
            false,
            huyBo);

        var duLieuSuKien = new
        {
            MaCuocTroChuyen = maCuocTroChuyen,
            MaNguoiDung = maNguoiDung
        };

        await PhatSuKienDenNguoiDungAsync(
            maNguoiDung,
            "MemberRemoved",
            duLieuSuKien,
            huyBo);

        await PhatSuKienChoThanhVienAsync(
            maCuocTroChuyen,
            "MemberRemoved",
            duLieuSuKien,
            huyBo);
    }

    // =====================================================
    // 8. CAP NHAT TEN NHOM
    // =====================================================

    public async Task<CuocTroChuyenResponseDTO>
        CapNhatThongTinNhomAsync(
            Guid maNguoiDung,
            Guid maCuocTroChuyen,
            CapNhatThongTinNhomDTO duLieu,
            CancellationToken huyBo = default)
    {
        await KiemTraQuanTriNhomAsync(
            maNguoiDung,
            maCuocTroChuyen,
            huyBo);

        var tenNhom = duLieu.TenCuocTroChuyen.Trim();

        if (tenNhom.Length == 0 || tenNhom.Length > 100)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Tên nhóm phải có từ 1 đến 100 ký tự.");
        }

        var cuocTroChuyen = await _coSoDuLieu.CuocTroChuyens
            .SingleAsync(
                x => x.MaCuocTroChuyen == maCuocTroChuyen,
                huyBo);

        cuocTroChuyen.TenCuocTroChuyen = tenNhom;
        cuocTroChuyen.NgayCapNhat = DateTime.UtcNow;

        await _coSoDuLieu.SaveChangesAsync(huyBo);

        await PhatSuKienChoThanhVienAsync(
            maCuocTroChuyen,
            "ConversationUpdated",
            new
            {
                MaCuocTroChuyen = maCuocTroChuyen,
                TenCuocTroChuyen = tenNhom,
                NgayCapNhat = cuocTroChuyen.NgayCapNhat
            },
            huyBo);

        return await TaoCuocTroChuyenResponseAsync(
            maCuocTroChuyen,
            maNguoiDung,
            huyBo);
    }

    // =====================================================
    // 9. DANH DAU HOI THOAI DA DOC
    // =====================================================

    public async Task DanhDauDaDocAsync(
        Guid maNguoiDung,
        Guid maCuocTroChuyen,
        CancellationToken huyBo = default)
    {
        var thanhVien = await KiemTraThanhVienAsync(
            maNguoiDung,
            maCuocTroChuyen,
            huyBo);

        thanhVien.ThoiDiemDocDen = DateTime.UtcNow;

        await _coSoDuLieu.SaveChangesAsync(huyBo);

        await PhatSuKienChoThanhVienAsync(
            maCuocTroChuyen,
            "MessageRead",
            new
            {
                MaCuocTroChuyen = maCuocTroChuyen,
                MaNguoiDung = maNguoiDung,
                ThoiDiemDocDen = thanhVien.ThoiDiemDocDen
            },
            huyBo);
    }

    // =====================================================
    // 10. KIEM TRA NGUOI DUNG HOAT DONG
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
    // 11. KIEM TRA THANH VIEN HOI THOAI
    // =====================================================

    private async Task<ThanhVienCuocTroChuyen>
        KiemTraThanhVienAsync(
            Guid maNguoiDung,
            Guid maCuocTroChuyen,
            CancellationToken huyBo)
    {
        var thanhVien = await _coSoDuLieu
            .ThanhVienCuocTroChuyens
            .SingleOrDefaultAsync(
                x =>
                    x.MaCuocTroChuyen == maCuocTroChuyen &&
                    x.MaNguoiDung == maNguoiDung &&
                    x.ThoiDiemRoi == null &&
                    x.NguoiDung.DangHoatDong &&
                    x.NguoiDung.ThoiDiemXacThucEmail != null,
                huyBo);

        if (thanhVien == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status403Forbidden,
                "Bạn không phải thành viên đang hoạt động của cuộc trò chuyện.");
        }

        return thanhVien;
    }

    // =====================================================
    // 12. KIEM TRA QUAN TRI NHOM
    // =====================================================

    private async Task<ThanhVienCuocTroChuyen>
        KiemTraQuanTriNhomAsync(
            Guid maNguoiDung,
            Guid maCuocTroChuyen,
            CancellationToken huyBo)
    {
        var cuocTroChuyen = await _coSoDuLieu.CuocTroChuyens
            .AsNoTracking()
            .SingleOrDefaultAsync(
                x => x.MaCuocTroChuyen == maCuocTroChuyen,
                huyBo);

        if (cuocTroChuyen == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy cuộc trò chuyện.");
        }

        if (cuocTroChuyen.LoaiCuocTroChuyen != "nhom")
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status400BadRequest,
                "Chức năng này chỉ dùng cho nhóm chat.");
        }

        var thanhVien = await KiemTraThanhVienAsync(
            maNguoiDung,
            maCuocTroChuyen,
            huyBo);

        if (thanhVien.VaiTro != "quan_tri")
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status403Forbidden,
                "Chỉ quản trị viên nhóm mới có quyền thực hiện thao tác này.");
        }

        return thanhVien;
    }

    // =====================================================
    // 13. TAO DTO CUOC TRO CHUYEN
    // =====================================================

    private async Task<CuocTroChuyenResponseDTO>
        TaoCuocTroChuyenResponseAsync(
            Guid maCuocTroChuyen,
            Guid maNguoiXem,
            CancellationToken huyBo)
    {
        var cuocTroChuyen = await _coSoDuLieu.CuocTroChuyens
            .AsNoTracking()
            .Include(x => x.ThanhViens.Where(
                y => y.ThoiDiemRoi == null))
            .ThenInclude(x => x.NguoiDung)
            .SingleOrDefaultAsync(
                x => x.MaCuocTroChuyen == maCuocTroChuyen,
                huyBo);

        if (cuocTroChuyen == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status404NotFound,
                "Không tìm thấy cuộc trò chuyện.");
        }

        var thanhVienHienTai = cuocTroChuyen.ThanhViens
            .SingleOrDefault(x => x.MaNguoiDung == maNguoiXem);

        if (thanhVienHienTai == null)
        {
            throw new NgoaiLeNghiepVu(
                StatusCodes.Status403Forbidden,
                "Bạn không có quyền xem cuộc trò chuyện này.");
        }

        // Lấy tin nhắn cuối.
        var tinNhanCuoi = await _coSoDuLieu.TinNhans
            .AsNoTracking()
            .Where(x => x.MaCuocTroChuyen == maCuocTroChuyen)
            .OrderByDescending(x => x.NgayTao)
            .ThenByDescending(x => x.MaTinNhan)
            .Select(x => new
            {
                x.NoiDung,
                x.NgayTao,
                x.DaXoa,
                SoAnh = x.TepTinNhans.Count
            })
            .FirstOrDefaultAsync(huyBo);

        // Đếm tin nhắn chưa đọc của người xem.
        var truyVanChuaDoc = _coSoDuLieu.TinNhans
            .Where(x =>
                x.MaCuocTroChuyen == maCuocTroChuyen &&
                x.MaNguoiGui != maNguoiXem &&
                !x.DaXoa);

        if (thanhVienHienTai.ThoiDiemDocDen.HasValue)
        {
            truyVanChuaDoc = truyVanChuaDoc.Where(
                x => x.NgayTao >
                    thanhVienHienTai.ThoiDiemDocDen.Value);
        }

        var soTinNhanChuaDoc = await truyVanChuaDoc
            .CountAsync(huyBo);

        var danhSachThanhVien = cuocTroChuyen.ThanhViens
            .OrderBy(x => x.NgayThamGia)
            .Select(x => new ThanhVienCuocTroChuyenDTO
            {
                MaNguoiDung = x.MaNguoiDung,
                TenDangNhap = x.NguoiDung.TenDangNhap,
                HoTen = x.NguoiDung.HoTen,
                AnhDaiDienUrl = _dichVuLuuTru.TaoUrlCongKhai(
                    x.NguoiDung.DuongDanAnhDaiDien),
                VaiTro = x.VaiTro,
                NgayThamGia = x.NgayThamGia,
                ThoiDiemDocDen = x.ThoiDiemDocDen,
                LaThanhVien = x.ThoiDiemRoi == null,
                DangTrucTuyen = _quanLyKetNoi
                    .LayDanhSachKetNoi(x.MaNguoiDung)
                    .Count > 0
            })
            .ToList();

        NguoiDungDTO? nguoiConLai = null;

        if (cuocTroChuyen.LoaiCuocTroChuyen == "ca_nhan")
        {
            var nguoiDungDoiThoai = cuocTroChuyen.ThanhViens
                .SingleOrDefault(
                    x => x.MaNguoiDung != maNguoiXem);

            if (nguoiDungDoiThoai != null)
            {
                nguoiConLai = new NguoiDungDTO
                {
                    MaNguoiDung = nguoiDungDoiThoai.MaNguoiDung,
                    TenDangNhap = nguoiDungDoiThoai.NguoiDung.TenDangNhap,
                    HoTen = nguoiDungDoiThoai.NguoiDung.HoTen,
                    TieuSu = nguoiDungDoiThoai.NguoiDung.TieuSu,
                    DuongDanAnhDaiDien =
                        _dichVuLuuTru.TaoUrlCongKhai(
                            nguoiDungDoiThoai.NguoiDung.DuongDanAnhDaiDien),
                    DuongDanAnhBia =
                        _dichVuLuuTru.TaoUrlCongKhai(
                            nguoiDungDoiThoai.NguoiDung.DuongDanAnhBia),
                    NgayTao = nguoiDungDoiThoai.NguoiDung.NgayTao
                };
            }
        }

        return new CuocTroChuyenResponseDTO
        {
            MaCuocTroChuyen = cuocTroChuyen.MaCuocTroChuyen,
            LoaiCuocTroChuyen = cuocTroChuyen.LoaiCuocTroChuyen,
            TenCuocTroChuyen = cuocTroChuyen.TenCuocTroChuyen,
            DuongDanAnhDaiDien = _dichVuLuuTru.TaoUrlCongKhai(
                cuocTroChuyen.DuongDanAnhDaiDien),
            NguoiConLai = nguoiConLai,
            DanhSachThanhVien = danhSachThanhVien,
            SoThanhVien = danhSachThanhVien.Count,
            NoiDungTinNhanCuoi = tinNhanCuoi == null
                ? null
                : tinNhanCuoi.DaXoa
                    ? "Tin nhắn đã bị thu hồi."
                    : !string.IsNullOrWhiteSpace(tinNhanCuoi.NoiDung)
                        ? tinNhanCuoi.NoiDung
                        : tinNhanCuoi.SoAnh > 0
                            ? $"[{tinNhanCuoi.SoAnh} ảnh]"
                            : null,
            ThoiDiemTinNhanCuoi = tinNhanCuoi?.NgayTao,
            SoTinNhanChuaDoc = soTinNhanChuaDoc,
            LaQuanTri = thanhVienHienTai.VaiTro == "quan_tri",
            NgayCapNhat = cuocTroChuyen.NgayCapNhat
        };
    }

    // =====================================================
    // 14. PHAT SU KIEN DEN CAC THANH VIEN CUOC TRO CHUYEN
    // =====================================================

    private async Task PhatSuKienChoThanhVienAsync(
        Guid maCuocTroChuyen,
        string tenSuKien,
        object duLieu,
        CancellationToken huyBo,
        Guid? maNguoiDungBoQua = null)
    {
        var danhSachMaNguoiDung = await _coSoDuLieu
            .ThanhVienCuocTroChuyens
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
            if (maNguoiDungBoQua.HasValue &&
                maNguoiDungBoQua.Value == maNguoiNhan)
            {
                continue;
            }

            await PhatSuKienDenNguoiDungAsync(
                maNguoiNhan,
                tenSuKien,
                duLieu,
                huyBo);
        }
    }

    // =====================================================
    // 15. PHAT SU KIEN RIENG DEN MOT NGUOI DUNG
    // =====================================================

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
            // Database đã lưu. Không để lỗi hủy kết nối SignalR làm
            // request nghiệp vụ bị báo thất bại sau khi dữ liệu đã đổi.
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

    private async Task DongBoNhomSignalRAsync(
        Guid maCuocTroChuyen,
        IEnumerable<Guid> danhSachMaNguoiDung,
        bool laThem,
        CancellationToken huyBo)
    {
        var tenNhom = TenNhomSignalR.TaoNhomCuocTroChuyen(maCuocTroChuyen);

        foreach (var maNguoiDung in danhSachMaNguoiDung.Distinct())
        {
            var danhSachKetNoi = _quanLyKetNoi.LayDanhSachKetNoi(maNguoiDung);

            foreach (var connectionId in danhSachKetNoi)
            {
                try
                {
                    if (laThem)
                    {
                        await _hubContext.Groups.AddToGroupAsync(
                            connectionId,
                            tenNhom,
                            huyBo);
                    }
                    else
                    {
                        await _hubContext.Groups.RemoveFromGroupAsync(
                            connectionId,
                            tenNhom,
                            huyBo);
                    }
                }
                catch (OperationCanceledException) when (huyBo.IsCancellationRequested)
                {
                    return;
                }
                catch (Exception loi)
                {
                    _logger.LogWarning(
                        loi,
                        "Không thể đồng bộ nhóm SignalR {TenNhom} cho kết nối {ConnectionId}.",
                        tenNhom,
                        connectionId);
                }
            }
        }
    }

}
