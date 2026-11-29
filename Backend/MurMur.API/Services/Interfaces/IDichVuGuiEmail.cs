namespace MurMur.API.Services.Interfaces;

public interface IDichVuGuiEmail
{
    Task GuiOtpAsync(
        string diaChiEmail,
        string maOtp,
        CancellationToken huyBo = default);
}