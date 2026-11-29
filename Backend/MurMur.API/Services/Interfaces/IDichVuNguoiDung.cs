using Microsoft.AspNetCore.Http;
using MurMur.API.DTOs.NguoiDung;

namespace MurMur.API.Services.Interfaces;

public interface IDichVuNguoiDung
{
    Task<HoSoNguoiDungDTO> LayHoSoCuaToiAsync(
        Guid maNguoiDung,
        CancellationToken huyBo = default);

    Task<HoSoNguoiDungDTO> LayHoSoTheoTenDangNhapAsync(
        string tenDangNhap,
        Guid? maNguoiXem,
        CancellationToken huyBo = default);

    Task<HoSoNguoiDungDTO> CapNhatHoSoAsync(
        Guid maNguoiDung,
        CapNhatHoSoDTO duLieu,
        CancellationToken huyBo = default);

    Task<HoSoNguoiDungDTO> CapNhatAnhDaiDienAsync(
        Guid maNguoiDung,
        IFormFile tep,
        CancellationToken huyBo = default);

    Task<HoSoNguoiDungDTO> CapNhatAnhBiaAsync(
        Guid maNguoiDung,
        IFormFile tep,
        CancellationToken huyBo = default);

    Task<HoSoNguoiDungDTO> XoaAnhDaiDienAsync(
        Guid maNguoiDung,
        CancellationToken huyBo = default);

    Task<HoSoNguoiDungDTO> XoaAnhBiaAsync(
        Guid maNguoiDung,
        CancellationToken huyBo = default);

    Task<KetQuaTimKiemNguoiDungDTO> TimKiemNguoiDungAsync(
        string tuKhoa,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo = default);
}