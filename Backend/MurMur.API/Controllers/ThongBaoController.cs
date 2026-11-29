using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Controllers;

[ApiController]
[Authorize]
[Route("api/thong-bao")]
public class ThongBaoController : ControllerBase
{
    private readonly IDichVuThongBao _dichVuThongBao;

    public ThongBaoController(IDichVuThongBao dichVuThongBao)
    {
        _dichVuThongBao = dichVuThongBao;
    }

    // GET /api/thong-bao?trang=1&kichThuocTrang=20&chiChuaDoc=false
    [HttpGet]
    public async Task<IActionResult> LayDanhSach(
        [FromQuery] int trang = 1,
        [FromQuery] int kichThuocTrang = 20,
        [FromQuery] bool chiChuaDoc = false,
        CancellationToken huyBo = default)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        var ketQua = await _dichVuThongBao.LayDanhSachAsync(
            maNguoiDung,
            trang,
            kichThuocTrang,
            chiChuaDoc,
            huyBo);

        return Ok(ketQua);
    }

    // GET /api/thong-bao/chua-doc/dem
    [HttpGet("chua-doc/dem")]
    public async Task<IActionResult> LaySoThongBaoChuaDoc(
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        var soLuong = await _dichVuThongBao.LaySoThongBaoChuaDocAsync(
            maNguoiDung,
            huyBo);

        return Ok(new { SoThongBaoChuaDoc = soLuong });
    }

    // PUT /api/thong-bao/{maThongBao}/da-doc
    [HttpPut("{maThongBao:guid}/da-doc")]
    public async Task<IActionResult> DanhDauDaDoc(
        Guid maThongBao,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        await _dichVuThongBao.DanhDauDaDocAsync(
            maNguoiDung,
            maThongBao,
            huyBo);

        return NoContent();
    }

    // PUT /api/thong-bao/da-doc-tat-ca
    [HttpPut("da-doc-tat-ca")]
    public async Task<IActionResult> DanhDauTatCaDaDoc(
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        var soLuongCapNhat = await _dichVuThongBao.DanhDauTatCaDaDocAsync(
            maNguoiDung,
            huyBo);

        return Ok(new { SoLuongDaCapNhat = soLuongCapNhat });
    }

    // DELETE /api/thong-bao/{maThongBao}
    [HttpDelete("{maThongBao:guid}")]
    public async Task<IActionResult> Xoa(
        Guid maThongBao,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        await _dichVuThongBao.XoaAsync(
            maNguoiDung,
            maThongBao,
            huyBo);

        return NoContent();
    }

    private bool ThuLayMaNguoiDung(out Guid maNguoiDung)
    {
        var giaTri = User.FindFirst("ma_nguoi_dung")?.Value
            ?? User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
            ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        return Guid.TryParse(giaTri, out maNguoiDung);
    }
}
