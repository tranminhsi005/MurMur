
using Microsoft.AspNetCore.Authorization;
using Microsoft.OpenApi;
using Swashbuckle.AspNetCore.SwaggerGen;

namespace MurMur.API.Helpers
{
    public class YeuCauJwtOperationFilter : IOperationFilter
    {
        public void Apply(
            OpenApiOperation thaoTac,
            OperationFilterContext nguCanh
        )
        {
            var metadata = nguCanh.ApiDescription
                .ActionDescriptor.EndpointMetadata;

            // Kiểm tra API có cho phép truy cập ẩn danh không.
            var choPhepAnDanh = metadata
                .OfType<IAllowAnonymous>()
                .Any();

            // Kiểm tra API có yêu cầu đăng nhập không.
            var yeuCauDangNhap = metadata
                .OfType<IAuthorizeData>()
                .Any();

            if (!yeuCauDangNhap || choPhepAnDanh)
            {
                return;
            }

            thaoTac.Security ??=
                new List<OpenApiSecurityRequirement>();

            thaoTac.Security.Add(
                new OpenApiSecurityRequirement
                {
                    [
                        new OpenApiSecuritySchemeReference(
                            "Bearer",
                            nguCanh.Document
                        )
                    ] = new List<string>()
                }
            );
        }
    }
}
