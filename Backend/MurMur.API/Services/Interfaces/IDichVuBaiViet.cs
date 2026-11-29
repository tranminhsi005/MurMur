using Microsoft.AspNetCore.Http;
using MurMur.API.DTOs.BaiViet;

namespace MurMur.API.Services.Interfaces;

public interface IDichVuBaiViet
{
    Task<BaiVietResponseDTO> TaoBaiVietAsync(
        Guid maNguoiDung,
        string? noiDung,
        List<IFormFile>? danhSachAnh,
        CancellationToken huyBo = default);

    Task<KetQuaDanhSachBaiVietDTO> LayBangTinAsync(
        Guid maNguoiDung,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo = default);

    Task<KetQuaDanhSachBaiVietDTO> LayBaiVietTheoNguoiDungAsync(
        string tenDangNhap,
        Guid? maNguoiXem,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo = default);

    // Bài viết mà người dùng đã thích, mới thích nhất xếp trước.
    Task<KetQuaDanhSachBaiVietDTO> LayBaiVietDaThichAsync(
        Guid maNguoiDung,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo = default);

    Task<BaiVietResponseDTO> LayChiTietBaiVietAsync(
        Guid maBaiViet,
        Guid? maNguoiXem,
        CancellationToken huyBo = default);

    Task<BaiVietResponseDTO> CapNhatNoiDungAsync(
        Guid maNguoiDung,
        Guid maBaiViet,
        string? noiDung,
        CancellationToken huyBo = default);

    Task XoaBaiVietAsync(
        Guid maNguoiDung,
        Guid maBaiViet,
        CancellationToken huyBo = default);
}