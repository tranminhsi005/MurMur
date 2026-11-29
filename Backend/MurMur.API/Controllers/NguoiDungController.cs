using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MurMur.API.DTOs.NguoiDung;
using MurMur.API.Helpers;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Controllers;

[ApiController]
[Route("api/nguoi-dung")]
public class NguoiDungController : ControllerBase
{
    private readonly IDichVuNguoiDung _dichVuNguoiDung;

    public NguoiDungController(
        IDichVuNguoiDung dichVuNguoiDung)
    {
        _dichVuNguoiDung = dichVuNguoiDung;
    }

    // GET /api/nguoi-dung/toi
    [HttpGet("toi")]
    [Authorize]
    public async Task<IActionResult> LayHoSoCuaToi(
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuNguoiDung.LayHoSoCuaToiAsync(
                maNguoiDung,
                huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // GET /api/nguoi-dung/tim-kiem?tuKhoa=an&trang=1&kichThuocTrang=10
    [HttpGet("tim-kiem")]
    [AllowAnonymous]
    public async Task<IActionResult> TimKiemNguoiDung(
        [FromQuery] string tuKhoa,
        [FromQuery] int trang = 1,
        [FromQuery] int kichThuocTrang = 10,
        CancellationToken huyBo = default)
    {
        try
        {
            var ketQua = await _dichVuNguoiDung.TimKiemNguoiDungAsync(
                tuKhoa,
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

    // GET /api/nguoi-dung/{tenDangNhap}
    [HttpGet("{tenDangNhap}")]
    [AllowAnonymous]
    public async Task<IActionResult> LayHoSoTheoTenDangNhap(
        string tenDangNhap,
        CancellationToken huyBo)
    {
        Guid? maNguoiXem = null;

        if (User.Identity?.IsAuthenticated == true &&
            ThuLayMaNguoiDung(out var maNguoiDung))
        {
            maNguoiXem = maNguoiDung;
        }

        try
        {
            var ketQua = await _dichVuNguoiDung
                .LayHoSoTheoTenDangNhapAsync(
                    tenDangNhap,
                    maNguoiXem,
                    huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // PUT /api/nguoi-dung/toi/ho-so
    [HttpPut("toi/ho-so")]
    [Authorize]
    public async Task<IActionResult> CapNhatHoSo(
        [FromBody] CapNhatHoSoDTO duLieu,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuNguoiDung.CapNhatHoSoAsync(
                maNguoiDung,
                duLieu,
                huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // PUT /api/nguoi-dung/toi/anh-dai-dien
    [HttpPut("toi/anh-dai-dien")]
    [Authorize]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(6 * 1024 * 1024)]

    public async Task<IActionResult> CapNhatAnhDaiDien(
    IFormFile tep,
    CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuNguoiDung.CapNhatAnhDaiDienAsync(
                maNguoiDung,
                tep,
                huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // PUT /api/nguoi-dung/toi/anh-bia
    [HttpPut("toi/anh-bia")]
    [Authorize]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    public async Task<IActionResult> CapNhatAnhBia(
    IFormFile tep,
    CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuNguoiDung.CapNhatAnhBiaAsync(
                maNguoiDung,
                tep,
                huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // DELETE /api/nguoi-dung/toi/anh-dai-dien
    [HttpDelete("toi/anh-dai-dien")]
    [Authorize]
    public async Task<IActionResult> XoaAnhDaiDien(
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuNguoiDung.XoaAnhDaiDienAsync(
                maNguoiDung,
                huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // DELETE /api/nguoi-dung/toi/anh-bia
    [HttpDelete("toi/anh-bia")]
    [Authorize]
    public async Task<IActionResult> XoaAnhBia(
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuNguoiDung.XoaAnhBiaAsync(
                maNguoiDung,
                huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // =====================================================
    // HAM HO TRO
    // =====================================================

    private bool ThuLayMaNguoiDung(out Guid maNguoiDung)
    {
        var maTrongToken = User.FindFirstValue("ma_nguoi_dung")
            ?? User.FindFirstValue(JwtRegisteredClaimNames.Sub);

        return Guid.TryParse(maTrongToken, out maNguoiDung);
    }

    private ObjectResult TraLoiLoiNghiepVu(
        NgoaiLeNghiepVu loi)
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