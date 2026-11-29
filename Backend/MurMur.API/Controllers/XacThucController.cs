using System.Security.Claims;

using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;

using MurMur.API.Data;
using MurMur.API.DTOs.XacThuc;
using MurMur.API.Helpers;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Controllers;

[ApiController]
[Route("api/xac-thuc")]
public class XacThucController : ControllerBase
{
    private readonly IDichVuXacThuc _dichVuXacThuc;
    private readonly AppDbContext _coSoDuLieu;
    private readonly IDichVuLuuTru _dichVuLuuTru;

    public XacThucController(
        IDichVuXacThuc dichVuXacThuc,
        AppDbContext coSoDuLieu,
        IDichVuLuuTru dichVuLuuTru)
    {
        _dichVuXacThuc = dichVuXacThuc;
        _coSoDuLieu = coSoDuLieu;
        _dichVuLuuTru = dichVuLuuTru;
    }

    // =================================================
    // 1. DANG KY - GUI OTP
    // =================================================

    [HttpPost("dang-ky/gui-otp")]
    [AllowAnonymous]
    [EnableRateLimiting("OtpGui")]
    public async Task<IActionResult> GuiOtpDangKy(
        [FromBody] DangKyOtpDTO duLieu,
        CancellationToken huyBo)
    {
        try
        {
            var ketQua = await _dichVuXacThuc
                .GuiOtpDangKyAsync(
                    duLieu,
                    HttpContext.Connection.RemoteIpAddress?.ToString(),
                    huyBo
                );

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return StatusCode(
                loi.MaTrangThaiHttp,
                new
                {
                    thanh_cong = false,
                    thong_bao = loi.Message
                }
            );
        }
    }

    // =================================================
    // 2. DANG KY - XAC THUC OTP
    // =================================================

    [HttpPost("dang-ky/xac-thuc-otp")]
    [AllowAnonymous]
    [EnableRateLimiting("OtpXacThuc")]
    public async Task<IActionResult> XacThucOtpDangKy(
        [FromBody] XacThucOtpDTO duLieu,
        CancellationToken huyBo)
    {
        try
        {
            var ketQua = await _dichVuXacThuc
                .XacThucOtpDangKyAsync(
                    duLieu,
                    huyBo
                );

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return StatusCode(
                loi.MaTrangThaiHttp,
                new
                {
                    thanh_cong = false,
                    thong_bao = loi.Message
                }
            );
        }
    }

    // =================================================
    // 3. DANG NHAP - EMAIL VA MAT KHAU
    // =================================================

    [HttpPost("dang-nhap")]
    [AllowAnonymous]
    [EnableRateLimiting("DangNhap")]
    public async Task<IActionResult> DangNhap(
        [FromBody] DangNhapDTO duLieu,
        CancellationToken huyBo)
    {
        try
        {
            var ketQua = await _dichVuXacThuc
                .DangNhapAsync(
                    duLieu,
                    huyBo
                );

            return Ok(ketQua);
        }
        catch (NgoaiLeNghiepVu loi)
        {
            return StatusCode(
                loi.MaTrangThaiHttp,
                new
                {
                    thanh_cong = false,
                    thong_bao = loi.Message
                }
            );
        }
    }

    // =================================================
    // 4. LAY NGUOI DUNG HIEN TAI
    // =================================================

    [HttpGet("toi")]
    [Authorize]
    public async Task<IActionResult> LayNguoiDungHienTai(
        CancellationToken huyBo)
    {
        var maNguoiDung = User.FindFirstValue(
            "ma_nguoi_dung"
        );

        if (!Guid.TryParse(maNguoiDung, out var maHopLe))
        {
            return Unauthorized();
        }

        var nguoiDung = await _coSoDuLieu.NguoiDungs
            .AsNoTracking()
            .Where(x => x.MaNguoiDung == maHopLe)
            .Select(x => new NguoiDungXacThucDTO
            {
                MaNguoiDung = x.MaNguoiDung,
                TenDangNhap = x.TenDangNhap,
                DiaChiEmail = x.DiaChiEmail,
                HoTen = x.HoTen,
                VaiTro = x.VaiTro,
                // Tạm giữ đường dẫn thô, đổi sang URL công khai bên dưới
                // (không gọi hàm C# bên trong câu truy vấn EF).
                DuongDanAnhDaiDien = x.DuongDanAnhDaiDien
            })
            .SingleOrDefaultAsync(huyBo);

        if (nguoiDung != null)
        {
            nguoiDung.DuongDanAnhDaiDien =
                _dichVuLuuTru.TaoUrlCongKhai(
                    nguoiDung.DuongDanAnhDaiDien);
        }

        if (nguoiDung == null)
        {
            return NotFound(
                new
                {
                    thong_bao = "Khong tim thay nguoi dung."
                }
            );
        }

        return Ok(nguoiDung);
    }
}