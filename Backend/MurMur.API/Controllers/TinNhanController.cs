using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using MurMur.API.DTOs.TinNhan;
using MurMur.API.Helpers;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Controllers;

[ApiController]
[Route("api")]
[Authorize]
public class TinNhanController : ControllerBase
{
    private const long KichThuocYeuCauToiDa = 30 * 1024 * 1024;
    private readonly IDichVuTinNhan _dichVuTinNhan;

    public TinNhanController(IDichVuTinNhan dichVuTinNhan)
    {
        _dichVuTinNhan = dichVuTinNhan;
    }

    // POST /api/cuoc-tro-chuyen/{id}/tin-nhan
    // Content-Type: multipart/form-data
    [HttpPost("cuoc-tro-chuyen/{maCuocTroChuyen:guid}/tin-nhan")]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(KichThuocYeuCauToiDa)]
    [RequestFormLimits(MultipartBodyLengthLimit = KichThuocYeuCauToiDa)]
    public async Task<IActionResult> GuiTinNhan(
        Guid maCuocTroChuyen,
        [FromForm] GuiTinNhanDTO duLieu,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuTinNhan.GuiTinNhanAsync(
                maNguoiDung,
                maCuocTroChuyen,
                duLieu,
                huyBo);

            return StatusCode(StatusCodes.Status201Created, ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // GET /api/cuoc-tro-chuyen/{id}/tin-nhan?trang=1&kichThuocTrang=30
    [HttpGet("cuoc-tro-chuyen/{maCuocTroChuyen:guid}/tin-nhan")]
    public async Task<IActionResult> LayLichSuTinNhan(
        Guid maCuocTroChuyen,
        [FromQuery] int trang = 1,
        [FromQuery] int kichThuocTrang = 30,
        CancellationToken huyBo = default)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuTinNhan.LayLichSuTinNhanAsync(
                maNguoiDung,
                maCuocTroChuyen,
                trang,
                kichThuocTrang,
                huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // DELETE /api/tin-nhan/{id}
    [HttpDelete("tin-nhan/{maTinNhan:guid}")]
    public async Task<IActionResult> XoaTinNhan(
        Guid maTinNhan,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            await _dichVuTinNhan.XoaTinNhanAsync(
                maNguoiDung,
                maTinNhan,
                huyBo);

            return NoContent();
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // PUT /api/tin-nhan/{id}/cam-xuc
    // Gửi lại cùng emoji hiện tại để gỡ reaction; gửi emoji khác để đổi.
    [HttpPut("tin-nhan/{maTinNhan:guid}/cam-xuc")]
    public async Task<IActionResult> CapNhatCamXuc(
        Guid maTinNhan,
        [FromBody] CapNhatCamXucTinNhanDTO duLieu,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuTinNhan.CapNhatCamXucAsync(
                maNguoiDung,
                maTinNhan,
                duLieu,
                huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    private bool ThuLayMaNguoiDung(out Guid maNguoiDung)
    {
        var giaTri = User.FindFirst("ma_nguoi_dung")?.Value
            ?? User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value
            ?? User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        return Guid.TryParse(giaTri, out maNguoiDung);
    }

    private IActionResult TraLoiLoiNghiepVu(NgoaiLeNghiepVu loi)
    {
        return StatusCode(
            loi.MaTrangThaiHttp,
            new
            {
                thanh_cong = false,
                thong_bao = loi.Message
            });
    }
}
