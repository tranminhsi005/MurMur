
using MurMur.API.DTOs.XacThuc;

namespace MurMur.API.Services.Interfaces;

public interface IDichVuXacThuc
{
    // Gui OTP de xac minh email khi dang ky.
    Task<KetQuaGuiOtpDTO> GuiOtpDangKyAsync(
        DangKyOtpDTO duLieu,
        string? diaChiIp,
        CancellationToken huyBo = default
    );

    // Xac thuc OTP dang ky va kich hoat tai khoan.
    Task<KetQuaDangNhapDTO> XacThucOtpDangKyAsync(
        XacThucOtpDTO duLieu,
        CancellationToken huyBo = default
    );

    // Dang nhap bang email va mat khau.
    Task<KetQuaDangNhapDTO> DangNhapAsync(
        DangNhapDTO duLieu,
        CancellationToken huyBo = default
    );
}
