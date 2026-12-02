using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MurMur.API.DTOs.BaiViet;
using MurMur.API.DTOs.BinhLuan;
using MurMur.API.DTOs.ChiaSe;
using MurMur.API.Helpers;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Controllers;

[ApiController]
[Route("api")]
public class BaiVietTuongTacController : ControllerBase
{
    private readonly IDichVuTuongTacBaiViet _dichVuTuongTac;

    public BaiVietTuongTacController(
        IDichVuTuongTacBaiViet dichVuTuongTac)
    {
        _dichVuTuongTac = dichVuTuongTac;
    }

    // =====================================================
    // 1. TAO BINH LUAN
    // POST /api/bai-viet/{maBaiViet}/binh-luan
    // =====================================================

    [HttpPost("bai-viet/{maBaiViet:guid}/binh-luan")]
    [Authorize]
    public async Task<IActionResult> TaoBinhLuan(
        Guid maBaiViet,
        [FromBody] TaoBinhLuanDTO duLieu,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuTuongTac.TaoBinhLuanAsync(
                maNguoiDung,
                maBaiViet,
                duLieu,
                huyBo);

            return Created(
                $"/api/bai-viet/{maBaiViet}/binh-luan",
                ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // =====================================================
    // 2. LAY DANH SACH BINH LUAN
    // GET /api/bai-viet/{maBaiViet}/binh-luan
    // =====================================================

    [HttpGet("bai-viet/{maBaiViet:guid}/binh-luan")]
    [AllowAnonymous]
    public async Task<IActionResult> LayDanhSachBinhLuan(
        Guid maBaiViet,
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
            var ketQua = await _dichVuTuongTac
                .LayDanhSachBinhLuanAsync(
                    maBaiViet,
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
    // 3. CAP NHAT BINH LUAN
    // PUT /api/binh-luan/{maBinhLuan}
    // =====================================================

    [HttpPut("binh-luan/{maBinhLuan:guid}")]
    [Authorize]
    public async Task<IActionResult> CapNhatBinhLuan(
        Guid maBinhLuan,
        [FromBody] CapNhatBinhLuanDTO duLieu,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuTuongTac
                .CapNhatBinhLuanAsync(
                    maNguoiDung,
                    maBinhLuan,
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
    // 4. XOA BINH LUAN
    // DELETE /api/binh-luan/{maBinhLuan}
    // =====================================================

    [HttpDelete("binh-luan/{maBinhLuan:guid}")]
    [Authorize]
    public async Task<IActionResult> XoaBinhLuan(
        Guid maBinhLuan,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            await _dichVuTuongTac.XoaBinhLuanAsync(
                maNguoiDung,
                maBinhLuan,
                huyBo);

            return NoContent();
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // =====================================================
    // 4B. THA / DOI / GO CAM XUC BINH LUAN
    // PUT /api/binh-luan/{maBinhLuan}/cam-xuc
    // =====================================================

    [HttpPut("binh-luan/{maBinhLuan:guid}/cam-xuc")]
    [Authorize]
    public async Task<IActionResult> CapNhatCamXucBinhLuan(
        Guid maBinhLuan,
        [FromBody] CapNhatCamXucBinhLuanDTO duLieu,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuTuongTac
                .CapNhatCamXucBinhLuanAsync(
                    maNguoiDung,
                    maBinhLuan,
                    duLieu,
                    huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // =====================================================
    // 5. THICH BAI VIET
    // POST /api/bai-viet/{maBaiViet}/thich
    // =====================================================

    [HttpPost("bai-viet/{maBaiViet:guid}/thich")]
    [Authorize]
    public async Task<IActionResult> ThichBaiViet(
        Guid maBaiViet,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuTuongTac.ThichBaiVietAsync(
                maNguoiDung,
                maBaiViet,
                huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // =====================================================
    // 6. BO THICH BAI VIET
    // DELETE /api/bai-viet/{maBaiViet}/thich
    // =====================================================

    [HttpDelete("bai-viet/{maBaiViet:guid}/thich")]
    [Authorize]
    public async Task<IActionResult> BoThichBaiViet(
        Guid maBaiViet,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuTuongTac.BoThichBaiVietAsync(
                maNguoiDung,
                maBaiViet,
                huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // =====================================================
    // 7. TAO CHIA SE
    // POST /api/bai-viet/{maBaiViet}/chia-se
    // =====================================================

    [HttpPost("bai-viet/{maBaiViet:guid}/chia-se")]
    [Authorize]
    public async Task<IActionResult> TaoChiaSe(
        Guid maBaiViet,
        [FromBody] TaoChiaSeDTO duLieu,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuTuongTac.TaoChiaSeAsync(
                maNguoiDung,
                maBaiViet,
                duLieu,
                huyBo);

            return Created(
                $"/api/bai-viet/{maBaiViet}/chia-se",
                ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // =====================================================
    // 8. LAY DANH SACH CHIA SE
    // GET /api/bai-viet/{maBaiViet}/chia-se
    // =====================================================

    [HttpGet("bai-viet/{maBaiViet:guid}/chia-se")]
    [AllowAnonymous]
    public async Task<IActionResult> LayDanhSachChiaSe(
        Guid maBaiViet,
        [FromQuery] int trang = 1,
        [FromQuery] int kichThuocTrang = 10,
        CancellationToken huyBo = default)
    {
        try
        {
            var ketQua = await _dichVuTuongTac
                .LayDanhSachChiaSeAsync(
                    maBaiViet,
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
    // 9. XOA CHIA SE
    // DELETE /api/chia-se/{maLuotChiaSe}
    // =====================================================

    [HttpDelete("chia-se/{maLuotChiaSe:guid}")]
    [Authorize]
    public async Task<IActionResult> XoaChiaSe(
        Guid maLuotChiaSe,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            await _dichVuTuongTac.XoaChiaSeAsync(
                maNguoiDung,
                maLuotChiaSe,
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