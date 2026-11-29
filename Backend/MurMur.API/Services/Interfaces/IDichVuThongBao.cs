using MurMur.API.DTOs.ThongBao;

namespace MurMur.API.Services.Interfaces;

public interface IDichVuThongBao
{
    Task<KetQuaDanhSachThongBaoDTO> LayDanhSachAsync(
        Guid maNguoiDung,
        int trang,
        int kichThuocTrang,
        bool chiChuaDoc = false,
        CancellationToken huyBo = default);

    Task<int> LaySoThongBaoChuaDocAsync(
        Guid maNguoiDung,
        CancellationToken huyBo = default);

    Task DanhDauDaDocAsync(
        Guid maNguoiDung,
        Guid maThongBao,
        CancellationToken huyBo = default);

    Task<int> DanhDauTatCaDaDocAsync(
        Guid maNguoiDung,
        CancellationToken huyBo = default);

    Task XoaAsync(
        Guid maNguoiDung,
        Guid maThongBao,
        CancellationToken huyBo = default);

    Task TaoThongBaoAsync(
        Guid maNguoiNhan,
        Guid maNguoiThucHien,
        string loaiThongBao,
        Guid? maBaiViet = null,
        Guid? maBinhLuan = null,
        Guid? maLuotChiaSe = null,
        CancellationToken huyBo = default);
}
