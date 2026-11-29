
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MurMur.API.Helpers;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Controllers;

[ApiController]
[Route("api/nguoi-dung")]
public class TheoDoiController : ControllerBase
{
    private readonly IDichVuTheoDoi _dichVuTheoDoi;

    public TheoDoiController(
        IDichVuTheoDoi dichVuTheoDoi)
    {
        _dichVuTheoDoi = dichVuTheoDoi;
    }

    // =====================================================
    // 1. THEO DOI NGUOI DUNG
    // POST /api/nguoi-dung/{tenDangNhap}/theo-doi
    // =====================================================

    [HttpPost("{tenDangNhap}/theo-doi")]
    [Authorize]
    public async Task<IActionResult> TheoDoi(
        string tenDangNhap,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuTheoDoi.TheoDoiAsync(
                maNguoiDung,
                tenDangNhap,
                huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // =====================================================
    // 2. BO THEO DOI
    // DELETE /api/nguoi-dung/{tenDangNhap}/theo-doi
    // =====================================================

    [HttpDelete("{tenDangNhap}/theo-doi")]
    [Authorize]
    public async Task<IActionResult> BoTheoDoi(
        string tenDangNhap,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuTheoDoi.BoTheoDoiAsync(
                maNguoiDung,
                tenDangNhap,
                huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // =====================================================
    // 3. LAY DANH SACH NGUOI THEO DOI
    // GET /api/nguoi-dung/{tenDangNhap}/nguoi-theo-doi
    // =====================================================

    [HttpGet("{tenDangNhap}/nguoi-theo-doi")]
    [AllowAnonymous]
    public async Task<IActionResult> LayDanhSachNguoiTheoDoi(
        string tenDangNhap,
        [FromQuery] int trang = 1,
        [FromQuery] int kichThuocTrang = 10,
        CancellationToken huyBo = default)
    {
        Guid? maNguoiXem = LayMaNguoiXem();

        try
        {
            var ketQua = await _dichVuTheoDoi
                .LayDanhSachNguoiTheoDoiAsync(
                    tenDangNhap,
                    maNguoiXem,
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

    // =====================================================
    // 4. LAY DANH SACH DANG THEO DOI
    // GET /api/nguoi-dung/{tenDangNhap}/dang-theo-doi
    // =====================================================

    [HttpGet("{tenDangNhap}/dang-theo-doi")]
    [AllowAnonymous]
    public async Task<IActionResult> LayDanhSachDangTheoDoi(
        string tenDangNhap,
        [FromQuery] int trang = 1,
        [FromQuery] int kichThuocTrang = 10,
        CancellationToken huyBo = default)
    {
        Guid? maNguoiXem = LayMaNguoiXem();

        try
        {
            var ketQua = await _dichVuTheoDoi
                .LayDanhSachDangTheoDoiAsync(
                    tenDangNhap,
                    maNguoiXem,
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

    // =====================================================
    // HAM HO TRO
    // =====================================================

    private Guid? LayMaNguoiXem()
    {
        if (User.Identity?.IsAuthenticated != true)
        {
            return null;
        }

        if (ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return maNguoiDung;
        }

        return null;
    }

    private bool ThuLayMaNguoiDung(out Guid maNguoiDung)
    {
        var maTrongToken =
            User.FindFirstValue("ma_nguoi_dung")
            ?? User.FindFirstValue(JwtRegisteredClaimNames.Sub);

        return Guid.TryParse(
            maTrongToken,
            out maNguoiDung);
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
