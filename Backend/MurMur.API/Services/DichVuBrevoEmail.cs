using System.Net.Http.Json;
using Microsoft.Extensions.Options;
using MurMur.API.Options;
using MurMur.API.Services.Interfaces;

namespace MurMur.API.Services;

public class DichVuBrevoEmail : IDichVuGuiEmail
{
    private readonly HttpClient _httpClient;
    private readonly CauHinhBrevo _cauHinh;
    private readonly ILogger<DichVuBrevoEmail> _boGhiLog;

    public DichVuBrevoEmail(
        HttpClient httpClient,
        IOptions<CauHinhBrevo> cauHinh,
        ILogger<DichVuBrevoEmail> boGhiLog)
    {
        _httpClient = httpClient;
        _cauHinh = cauHinh.Value;
        _boGhiLog = boGhiLog;
    }

    public async Task GuiOtpAsync(
        string diaChiEmail,
        string maOtp,
        CancellationToken huyBo = default)
    {
        if (string.IsNullOrWhiteSpace(_cauHinh.ApiKey) ||
            string.IsNullOrWhiteSpace(_cauHinh.SenderEmail))
        {
            throw new InvalidOperationException(
                "Chưa cấu hình Brevo API Key hoặc Sender Email.");
        }

        var noiDungHtml = $"""
        <!DOCTYPE html>
        <html lang="vi">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Mã xác thực MurMur</title>
        </head>
        <body style="margin:0;padding:24px;background:#f8fafc;font-family:Arial,sans-serif;color:#0f172a;">
            <div style="max-width:480px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:16px;padding:32px;">
                <h1 style="margin:0 0 8px;text-align:center;font-size:28px;">MurMur</h1>
                <p style="text-align:center;color:#64748b;margin:0 0 28px;">Mạng xã hội của những điều bạn muốn chia sẻ</p>
                <h2 style="font-size:20px;">Mã xác thực email</h2>
                <p>Xin chào,</p>
                <p>Đây là mã OTP để xác thực yêu cầu của bạn trên MurMur:</p>
                <div style="margin:24px 0;padding:18px;background:#f1f5f9;border-radius:12px;text-align:center;font-size:34px;font-weight:bold;letter-spacing:10px;">{maOtp}</div>
                <p>Mã có hiệu lực trong <strong>5 phút</strong> và chỉ được sử dụng một lần.</p>
                <p style="color:#dc2626;">Không chia sẻ mã này với bất kỳ ai. MurMur không bao giờ yêu cầu bạn cung cấp OTP qua tin nhắn hoặc điện thoại.</p>
                <hr style="border:0;border-top:1px solid #e2e8f0;margin:28px 0;">
                <p style="font-size:12px;color:#94a3b8;text-align:center;">Email tự động từ MurMur. Vui lòng không trả lời email này.</p>
            </div>
        </body>
        </html>
        """;

        var duLieuGui = new
        {
            sender = new
            {
                name = _cauHinh.SenderName,
                email = _cauHinh.SenderEmail
            },
            to = new[]
            {
                new { email = diaChiEmail }
            },
            subject = "Mã xác thực MurMur",
            htmlContent = noiDungHtml,
            textContent = $"Mã OTP MurMur của bạn là {maOtp}. Mã có hiệu lực trong 5 phút. Không chia sẻ mã này với bất kỳ ai."
        };

        using var yeuCau = new HttpRequestMessage(
            HttpMethod.Post,
            "https://api.brevo.com/v3/smtp/email");

        yeuCau.Headers.TryAddWithoutValidation(
            "api-key",
            _cauHinh.ApiKey);

        yeuCau.Headers.Accept.ParseAdd("application/json");
        yeuCau.Content = JsonContent.Create(duLieuGui);

        using var phanHoi = await _httpClient.SendAsync(
            yeuCau,
            huyBo);

        if (!phanHoi.IsSuccessStatusCode)
        {
            _boGhiLog.LogError(
                "Brevo gửi email thất bại. HTTP Status: {MaTrangThai}",
                (int)phanHoi.StatusCode);

            throw new HttpRequestException(
                $"Brevo trả về HTTP {(int)phanHoi.StatusCode}.");
        }
    }
}