using MurMur.API.DTOs.CuocTroChuyen;

namespace MurMur.API.Services.Interfaces;

public interface IDichVuCuocTroChuyen
{
    // Tạo hoặc lấy cuộc trò chuyện cá nhân đã tồn tại.
    Task<CuocTroChuyenResponseDTO> TaoHoacLayCuocTroChuyenCaNhanAsync(
        Guid maNguoiDung,
        Guid maNguoiDungDoiThoai,
        CancellationToken huyBo = default);

    // Tạo nhóm.
    Task<CuocTroChuyenResponseDTO> TaoNhomChatAsync(
        Guid maNguoiDung,
        TaoNhomChatDTO duLieu,
        CancellationToken huyBo = default);

    // Danh sách hội thoại của người đang đăng nhập.
    Task<KetQuaDanhSachCuocTroChuyenDTO> LayDanhSachCuocTroChuyenAsync(
        Guid maNguoiDung,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo = default);

    // Chi tiết hội thoại.
    Task<CuocTroChuyenResponseDTO> LayChiTietCuocTroChuyenAsync(
        Guid maNguoiDung,
        Guid maCuocTroChuyen,
        CancellationToken huyBo = default);

    // Thêm thành viên.
    Task<CuocTroChuyenResponseDTO> ThemThanhVienAsync(
        Guid maNguoiDung,
        Guid maCuocTroChuyen,
        ThemThanhVienNhomDTO duLieu,
        CancellationToken huyBo = default);

    // Xóa thành viên.
    Task XoaThanhVienAsync(
        Guid maNguoiDung,
        Guid maCuocTroChuyen,
        Guid maNguoiDungBiXoa,
        CancellationToken huyBo = default);

    // Rời nhóm.
    Task RoiNhomAsync(
        Guid maNguoiDung,
        Guid maCuocTroChuyen,
        CancellationToken huyBo = default);

    // Đổi tên nhóm.
    Task<CuocTroChuyenResponseDTO> CapNhatThongTinNhomAsync(
        Guid maNguoiDung,
        Guid maCuocTroChuyen,
        CapNhatThongTinNhomDTO duLieu,
        CancellationToken huyBo = default);

    // Đánh dấu hội thoại đã đọc.
    Task DanhDauDaDocAsync(
        Guid maNguoiDung,
        Guid maCuocTroChuyen,
        CancellationToken huyBo = default);
}