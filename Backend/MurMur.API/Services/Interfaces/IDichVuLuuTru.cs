using Microsoft.AspNetCore.Http;
using MurMur.API.Models;

namespace MurMur.API.Services.Interfaces;

public interface IDichVuLuuTru
{
    Task<ThongTinTepLuuTru> TaiAnhLenAsync(
        string thuMuc,
        Guid maNguoiDung,
        IFormFile tep,
        CancellationToken huyBo = default);

    Task XoaTepAsync(
        string duongDanLuuTru,
        CancellationToken huyBo = default);

    string? TaoUrlCongKhai(string? duongDanLuuTru);
}