using MurMur.API.DTOs.BaiViet;
using MurMur.API.DTOs.BinhLuan;
using MurMur.API.DTOs.ChiaSe;

namespace MurMur.API.Services.Interfaces;

public interface IDichVuTuongTacBaiViet
{
    // Bình luận
    Task<BinhLuanResponseDTO> TaoBinhLuanAsync(
        Guid maNguoiDung,
        Guid maBaiViet,
        TaoBinhLuanDTO duLieu,
        CancellationToken huyBo = default);

    Task<KetQuaDanhSachBinhLuanDTO> LayDanhSachBinhLuanAsync(
        Guid maBaiViet,
        Guid? maNguoiXem,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo = default);

    Task<BinhLuanResponseDTO> CapNhatBinhLuanAsync(
        Guid maNguoiDung,
        Guid maBinhLuan,
        string noiDung,
        CancellationToken huyBo = default);

    Task XoaBinhLuanAsync(
        Guid maNguoiDung,
        Guid maBinhLuan,
        CancellationToken huyBo = default);

    Task<BinhLuanResponseDTO> CapNhatCamXucBinhLuanAsync(
        Guid maNguoiDung,
        Guid maBinhLuan,
        CapNhatCamXucBinhLuanDTO duLieu,
        CancellationToken huyBo = default);

    // Lượt thích
    Task<TrangThaiThichBaiVietDTO> ThichBaiVietAsync(
        Guid maNguoiDung,
        Guid maBaiViet,
        CancellationToken huyBo = default);

    Task<TrangThaiThichBaiVietDTO> BoThichBaiVietAsync(
        Guid maNguoiDung,
        Guid maBaiViet,
        CancellationToken huyBo = default);

    // Chia sẻ
    Task<ChiaSeResponseDTO> TaoChiaSeAsync(
        Guid maNguoiDung,
        Guid maBaiViet,
        TaoChiaSeDTO duLieu,
        CancellationToken huyBo = default);

    Task<KetQuaDanhSachChiaSeDTO> LayDanhSachChiaSeAsync(
        Guid maBaiViet,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo = default);

    Task XoaChiaSeAsync(
        Guid maNguoiDung,
        Guid maLuotChiaSe,
        CancellationToken huyBo = default);
}