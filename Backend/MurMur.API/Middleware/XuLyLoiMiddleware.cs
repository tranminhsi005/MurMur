using Microsoft.AspNetCore.Http;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MurMur.API.Helpers;
using Npgsql;

namespace MurMur.API.Middleware;

public class XuLyLoiMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<XuLyLoiMiddleware> _logger;

    public XuLyLoiMiddleware(
        RequestDelegate next,
        ILogger<XuLyLoiMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext nguCanh)
    {
        try
        {
            await _next(nguCanh);
        }
        catch (OperationCanceledException) when (nguCanh.RequestAborted.IsCancellationRequested)
        {
            // Client đã ngắt kết nối; không cố ghi response nữa.
        }
        catch (Exception loi)
        {
            if (nguCanh.Response.HasStarted)
            {
                throw;
            }

            var (maTrangThai, tieuDe, chiTiet) = PhanLoaiLoi(loi);

            if (maTrangThai >= 500)
            {
                _logger.LogError(
                    loi,
                    "Loi khong xu ly duoc. TraceId: {TraceId}",
                    nguCanh.TraceIdentifier);
            }
            else
            {
                _logger.LogWarning(
                    "Yeu cau bi tu choi. HTTP {MaTrangThai}; Path {Path}; TraceId {TraceId}; LoaiLoi {LoaiLoi}",
                    maTrangThai,
                    nguCanh.Request.Path,
                    nguCanh.TraceIdentifier,
                    loi.GetType().Name);
            }

            nguCanh.Response.Clear();
            nguCanh.Response.StatusCode = maTrangThai;
            var problem = new ProblemDetails
            {
                Status = maTrangThai,
                Title = tieuDe,
                Detail = chiTiet,
                Instance = nguCanh.Request.Path
            };

            problem.Extensions["traceId"] = nguCanh.TraceIdentifier;

            nguCanh.Response.ContentType = "application/problem+json; charset=utf-8";

            await nguCanh.Response.WriteAsJsonAsync(problem);
        }
    }

    private static (int MaTrangThai, string TieuDe, string ChiTiet)
        PhanLoaiLoi(Exception loi)
    {
        if (loi is NgoaiLeNghiepVu loiNghiepVu)
        {
            var maTrangThai = loiNghiepVu.MaTrangThaiHttp;

            if (maTrangThai < 400 || maTrangThai > 599)
            {
                maTrangThai = StatusCodes.Status400BadRequest;
            }

            return (
                maTrangThai,
                LayTieuDe(maTrangThai),
                loiNghiepVu.Message);
        }

        if (loi is ValidationException)
        {
            return (
                StatusCodes.Status400BadRequest,
                "Dữ liệu không hợp lệ.",
                loi.Message);
        }

        if (loi is BadHttpRequestException loiHttp)
        {
            return (
                loiHttp.StatusCode,
                LayTieuDe(loiHttp.StatusCode),
                "Yêu cầu gửi lên không hợp lệ.");
        }

        if (loi is DbUpdateException { InnerException: PostgresException postgres } &&
            postgres.SqlState == PostgresErrorCodes.UniqueViolation)
        {
            return (
                StatusCodes.Status409Conflict,
                "Dữ liệu bị trùng.",
                "Dữ liệu đã tồn tại hoặc vi phạm ràng buộc duy nhất.");
        }

        if (loi is DbUpdateException)
        {
            return (
                StatusCodes.Status500InternalServerError,
                "Không thể lưu dữ liệu.",
                "Đã xảy ra lỗi khi lưu dữ liệu. Vui lòng thử lại sau.");
        }

        if (loi is UnauthorizedAccessException)
        {
            return (
                StatusCodes.Status403Forbidden,
                "Không có quyền truy cập.",
                "Bạn không có quyền thực hiện thao tác này.");
        }

        return (
            StatusCodes.Status500InternalServerError,
            "Lỗi máy chủ.",
            "Đã xảy ra lỗi không mong muốn. Vui lòng thử lại sau.");
    }

    private static string LayTieuDe(int maTrangThai)
    {
        return maTrangThai switch
        {
            StatusCodes.Status400BadRequest => "Yêu cầu không hợp lệ.",
            StatusCodes.Status401Unauthorized => "Chưa xác thực.",
            StatusCodes.Status403Forbidden => "Không có quyền truy cập.",
            StatusCodes.Status404NotFound => "Không tìm thấy tài nguyên.",
            StatusCodes.Status409Conflict => "Dữ liệu bị xung đột.",
            StatusCodes.Status422UnprocessableEntity => "Dữ liệu không thể xử lý.",
            StatusCodes.Status429TooManyRequests => "Quá nhiều yêu cầu.",
            StatusCodes.Status503ServiceUnavailable => "Dịch vụ tạm thời không khả dụng.",
            _ => "Yêu cầu không thể xử lý."
        };
    }
}
