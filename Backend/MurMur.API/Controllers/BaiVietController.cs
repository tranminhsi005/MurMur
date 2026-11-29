using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MurMur.API.DTOs.BaiViet;
using MurMur.API.Helpers;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Controllers;

[ApiController]
[Route("api/bai-viet")]
public class BaiVietController : ControllerBase
{
    private readonly IDichVuBaiViet _dichVuBaiViet;

    public BaiVietController(
        IDichVuBaiViet dichVuBaiViet)
    {
        _dichVuBaiViet = dichVuBaiViet;
    }

    // =====================================================
    // 1. TAO BAI VIET
    // POST /api/bai-viet
    // =====================================================

    [HttpPost]
    [Authorize]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(35_000_000)]
    [RequestFormLimits(MultipartBodyLengthLimit = 35_000_000)]
    public async Task<IActionResult> TaoBaiViet(
        [FromForm] string? noiDung,
        List<IFormFile>? anh,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuBaiViet.TaoBaiVietAsync(
                maNguoiDung,
                noiDung,
                anh,
                huyBo);

            return CreatedAtAction(
                nameof(LayChiTietBaiViet),
                new { maBaiViet = ketQua.MaBaiViet },
                ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // =====================================================
    // 2. LAY BANG TIN
    // GET /api/bai-viet/bang-tin
    // =====================================================

    [HttpGet("bang-tin")]
    [Authorize]
    public async Task<IActionResult> LayBangTin(
        [FromQuery] int trang = 1,
        [FromQuery] int kichThuocTrang = 10,
        CancellationToken huyBo = default)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuBaiViet.LayBangTinAsync(
                maNguoiDung,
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
    // 3. LAY BAI VIET CUA MOT NGUOI DUNG
    // GET /api/bai-viet/nguoi-dung/{tenDangNhap}
    // =====================================================

    [HttpGet("nguoi-dung/{tenDangNhap}")]
    [AllowAnonymous]
    public async Task<IActionResult> LayBaiVietTheoNguoiDung(
        string tenDangNhap,
        [FromQuery] int trang = 1,
        [FromQuery] int kichThuocTrang = 10,
        CancellationToken huyBo = default)
    {
        Guid? maNguoiXem = null;

        if (ThuLayMaNguoiDung(out var maDangNhap))
        {
            maNguoiXem = maDangNhap;
        }

        try
        {
            var ketQua = await _dichVuBaiViet.LayBaiVietTheoNguoiDungAsync(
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
    // 3B. LAY BAI VIET DA THICH CUA TOI
    // GET /api/bai-viet/da-thich
    // Chỉ trả bài của chính người đang đăng nhập (riêng tư).
    // =====================================================

    [HttpGet("da-thich")]
    [Authorize]
    public async Task<IActionResult> LayBaiVietDaThich(
        [FromQuery] int trang = 1,
        [FromQuery] int kichThuocTrang = 10,
        CancellationToken huyBo = default)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuBaiViet.LayBaiVietDaThichAsync(
                maNguoiDung,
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
    // 4. LAY CHI TIET BAI VIET
    // GET /api/bai-viet/{maBaiViet}
    // =====================================================

    [HttpGet("{maBaiViet:guid}")]
    [AllowAnonymous]
    public async Task<IActionResult> LayChiTietBaiViet(
        Guid maBaiViet,
        CancellationToken huyBo)
    {
        Guid? maNguoiXem = null;

        if (ThuLayMaNguoiDung(out var maDangNhap))
        {
            maNguoiXem = maDangNhap;
        }

        try
        {
            var ketQua = await _dichVuBaiViet.LayChiTietBaiVietAsync(
                maBaiViet,
                maNguoiXem,
                huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // =====================================================
    // 5. CAP NHAT NOI DUNG BAI VIET
    // PUT /api/bai-viet/{maBaiViet}
    // =====================================================

    [HttpPut("{maBaiViet:guid}")]
    [Authorize]
    public async Task<IActionResult> CapNhatNoiDung(
        Guid maBaiViet,
        [FromBody] CapNhatNoiDungBaiVietDTO duLieu,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuBaiViet.CapNhatNoiDungAsync(
                maNguoiDung,
                maBaiViet,
                duLieu.NoiDung,
                huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // =====================================================
    // 6. XOA BAI VIET
    // DELETE /api/bai-viet/{maBaiViet}
    // =====================================================

    [HttpDelete("{maBaiViet:guid}")]
    [Authorize]
    public async Task<IActionResult> XoaBaiViet(
        Guid maBaiViet,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            await _dichVuBaiViet.XoaBaiVietAsync(
                maNguoiDung,
                maBaiViet,
                huyBo);

            return NoContent();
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