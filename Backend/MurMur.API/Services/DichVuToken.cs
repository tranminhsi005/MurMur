using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;

using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

using MurMur.API.DTOs.XacThuc;
using MurMur.API.Models;
using MurMur.API.Options;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Services;

public class DichVuToken : IDichVuToken
{
    private readonly CauHinhJwt _cauHinh;
    private readonly IDichVuLuuTru _dichVuLuuTru;

    public DichVuToken(
        IOptions<CauHinhJwt> cauHinh,
        IDichVuLuuTru dichVuLuuTru)
    {
        _cauHinh = cauHinh.Value;
        _dichVuLuuTru = dichVuLuuTru;
    }

    public KetQuaDangNhapDTO TaoToken(NguoiDung nguoiDung)
    {
        // Tao khoa ky JWT.
        var khoaBiMat = Encoding.UTF8.GetBytes(
            _cauHinh.Secret
        );

        var khoaKy = new SymmetricSecurityKey(khoaBiMat);

        var thongTinKy = new SigningCredentials(
            khoaKy,
            SecurityAlgorithms.HmacSha256
        );

        var thoiDiemTao = DateTime.UtcNow;

        var thoiDiemHetHan = thoiDiemTao.AddMinutes(
            _cauHinh.ExpiryMinutes
        );

        // Danh sach Claims.
        var danhSachClaim = new List<Claim>
        {
            new(
                JwtRegisteredClaimNames.Sub,
                nguoiDung.MaNguoiDung.ToString()
            ),

            new(
                "ma_nguoi_dung",
                nguoiDung.MaNguoiDung.ToString()
            ),

            new(
                JwtRegisteredClaimNames.Email,
                nguoiDung.DiaChiEmail
            ),

            new(
                "ten_dang_nhap",
                nguoiDung.TenDangNhap
            ),

            new(
                "vai_tro",
                nguoiDung.VaiTro
            ),

            new(
                JwtRegisteredClaimNames.Jti,
                Guid.NewGuid().ToString()
            )
        };

        // Tao JWT.
        var token = new JwtSecurityToken(
            issuer: _cauHinh.Issuer,
            audience: _cauHinh.Audience,
            claims: danhSachClaim,
            notBefore: thoiDiemTao,
            expires: thoiDiemHetHan,
            signingCredentials: thongTinKy
        );

        var chuoiToken =
            new JwtSecurityTokenHandler().WriteToken(token);

        // Tra ket qua.
        return new KetQuaDangNhapDTO
        {
            AccessToken = chuoiToken,

            ThoiDiemHetHan = thoiDiemHetHan,

            NguoiDung = new NguoiDungXacThucDTO
            {
                MaNguoiDung = nguoiDung.MaNguoiDung,
                TenDangNhap = nguoiDung.TenDangNhap,
                DiaChiEmail = nguoiDung.DiaChiEmail,
                HoTen = nguoiDung.HoTen,
                VaiTro = nguoiDung.VaiTro,
                // DB chỉ lưu đường dẫn trong bucket → đổi sang URL công khai
                // giống mọi API khác, nếu không ảnh sẽ không tải được.
                DuongDanAnhDaiDien =
                    _dichVuLuuTru.TaoUrlCongKhai(
                        nguoiDung.DuongDanAnhDaiDien)
            }
        };
    }
}