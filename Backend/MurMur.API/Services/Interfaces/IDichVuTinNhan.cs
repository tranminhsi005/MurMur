using MurMur.API.DTOs.TinNhan;

namespace MurMur.API.Services.Interfaces;

public interface IDichVuTinNhan
{
    Task<TinNhanResponseDTO> GuiTinNhanAsync(
        Guid maNguoiDung,
        Guid maCuocTroChuyen,
        GuiTinNhanDTO duLieu,
        CancellationToken huyBo = default);

    Task<KetQuaDanhSachTinNhanDTO> LayLichSuTinNhanAsync(
        Guid maNguoiDung,
        Guid maCuocTroChuyen,
        int trang,
        int kichThuocTrang,
        CancellationToken huyBo = default);

    Task XoaTinNhanAsync(
        Guid maNguoiDung,
        Guid maTinNhan,
        CancellationToken huyBo = default);

    Task<TinNhanResponseDTO> CapNhatCamXucAsync(
        Guid maNguoiDung,
        Guid maTinNhan,
        CapNhatCamXucTinNhanDTO duLieu,
        CancellationToken huyBo = default);
}
