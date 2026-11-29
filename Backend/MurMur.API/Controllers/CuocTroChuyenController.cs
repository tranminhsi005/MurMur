
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using MurMur.API.DTOs.CuocTroChuyen;
using MurMur.API.Helpers;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Controllers;

[ApiController]
[Route("api/cuoc-tro-chuyen")]
[Authorize]
public class CuocTroChuyenController : ControllerBase
{
    private readonly IDichVuCuocTroChuyen _dichVuCuocTroChuyen;

    public CuocTroChuyenController(
        IDichVuCuocTroChuyen dichVuCuocTroChuyen)
    {
        _dichVuCuocTroChuyen = dichVuCuocTroChuyen;
    }

    // =====================================================
    // 1. TAO HOAC MO CHAT CA NHAN
    // POST /api/cuoc-tro-chuyen/ca-nhan
    // =====================================================

    [HttpPost("ca-nhan")]
    public async Task<IActionResult> TaoCuocTroChuyenCaNhan(
        [FromBody] TaoCuocTroChuyenDTO duLieu,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuCuocTroChuyen
                .TaoHoacLayCuocTroChuyenCaNhanAsync(
                    maNguoiDung,
                    duLieu.MaNguoiDungDoiThoai,
                    huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // =====================================================
    // 2. TAO NHOM CHAT
    // POST /api/cuoc-tro-chuyen/nhom
    // =====================================================

    [HttpPost("nhom")]
    public async Task<IActionResult> TaoNhomChat(
        [FromBody] TaoNhomChatDTO duLieu,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuCuocTroChuyen.TaoNhomChatAsync(
                maNguoiDung,
                duLieu,
                huyBo);

            return CreatedAtAction(
                nameof(LayChiTietCuocTroChuyen),
                new
                {
                    maCuocTroChuyen = ketQua.MaCuocTroChuyen
                },
                ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // =====================================================
    // 3. LAY DANH SACH HOI THOAI
    // GET /api/cuoc-tro-chuyen
    // =====================================================

    [HttpGet]
    public async Task<IActionResult> LayDanhSachCuocTroChuyen(
        [FromQuery] int trang = 1,
        [FromQuery] int kichThuocTrang = 20,
        CancellationToken huyBo = default)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuCuocTroChuyen
                .LayDanhSachCuocTroChuyenAsync(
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
    // 4. LAY CHI TIET HOI THOAI
    // GET /api/cuoc-tro-chuyen/{maCuocTroChuyen}
    // =====================================================

    [HttpGet("{maCuocTroChuyen:guid}")]
    public async Task<IActionResult> LayChiTietCuocTroChuyen(
        Guid maCuocTroChuyen,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuCuocTroChuyen
                .LayChiTietCuocTroChuyenAsync(
                    maNguoiDung,
                    maCuocTroChuyen,
                    huyBo);

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // =====================================================
    // 5. THEM THANH VIEN
    // POST /api/cuoc-tro-chuyen/{id}/thanh-vien
    // =====================================================

    [HttpPost("{maCuocTroChuyen:guid}/thanh-vien")]
    public async Task<IActionResult> ThemThanhVien(
        Guid maCuocTroChuyen,
        [FromBody] ThemThanhVienNhomDTO duLieu,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuCuocTroChuyen.ThemThanhVienAsync(
                maNguoiDung,
                maCuocTroChuyen,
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
    // 6. XOA THANH VIEN
    // DELETE /api/cuoc-tro-chuyen/{id}/thanh-vien/{maNguoiDung}
    // =====================================================

    [HttpDelete(
        "{maCuocTroChuyen:guid}/thanh-vien/{maNguoiDungBiXoa:guid}")]
    public async Task<IActionResult> XoaThanhVien(
        Guid maCuocTroChuyen,
        Guid maNguoiDungBiXoa,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            await _dichVuCuocTroChuyen.XoaThanhVienAsync(
                maNguoiDung,
                maCuocTroChuyen,
                maNguoiDungBiXoa,
                huyBo);

            return NoContent();
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // =====================================================
    // 7. ROI NHOM
    // POST /api/cuoc-tro-chuyen/{id}/roi-nhom
    // =====================================================

    [HttpPost("{maCuocTroChuyen:guid}/roi-nhom")]
    public async Task<IActionResult> RoiNhom(
        Guid maCuocTroChuyen,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            await _dichVuCuocTroChuyen.RoiNhomAsync(
                maNguoiDung,
                maCuocTroChuyen,
                huyBo);

            return NoContent();
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return TraLoiLoiNghiepVu(loi);
        }
    }

    // =====================================================
    // 8. DOI TEN NHOM
    // PUT /api/cuoc-tro-chuyen/{id}/thong-tin
    // =====================================================

    [HttpPut("{maCuocTroChuyen:guid}/thong-tin")]
    public async Task<IActionResult> CapNhatThongTinNhom(
        Guid maCuocTroChuyen,
        [FromBody] CapNhatThongTinNhomDTO duLieu,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            var ketQua = await _dichVuCuocTroChuyen
                .CapNhatThongTinNhomAsync(
                    maNguoiDung,
                    maCuocTroChuyen,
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
    // 9. DANH DAU DA DOC
    // PUT /api/cuoc-tro-chuyen/{id}/da-doc
    // =====================================================

    [HttpPut("{maCuocTroChuyen:guid}/da-doc")]
    public async Task<IActionResult> DanhDauDaDoc(
        Guid maCuocTroChuyen,
        CancellationToken huyBo)
    {
        if (!ThuLayMaNguoiDung(out var maNguoiDung))
        {
            return Unauthorized();
        }

        try
        {
            await _dichVuCuocTroChuyen.DanhDauDaDocAsync(
                maNguoiDung,
                maCuocTroChuyen,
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
