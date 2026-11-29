
using MurMur.API.DTOs.TheoDoi;

namespace MurMur.API.Services.Interfaces;

public interface IDichVuTheoDoi
{
    Task<TrangThaiTheoDoiDTO> TheoDoiAsync(
        Guid maNguoiTheoDoi,
        string tenDangNhap,
        CancellationToken huyBo = default);

    Task<TrangThaiTheoDoiDTO> BoTheoDoiAsync(
        Guid maNguoiTheoDoi,
        string tenDangNhap,
        CancellationToken huyBo = default);

    Task<KetQuaDanhSachTheoDoiDTO> LayDanhSachNguoiTheoDoiAsync(
        string tenDangNhap,
        Guid? maNguoiXem,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo = default);

    Task<KetQuaDanhSachTheoDoiDTO> LayDanhSachDangTheoDoiAsync(
        string tenDangNhap,
        Guid? maNguoiXem,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo = default);
}
