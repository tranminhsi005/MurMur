using MurMur.API.DTOs.XacThuc;
using MurMur.API.Models;

namespace MurMur.API.Services.Interfaces;

public interface IDichVuToken
{
    KetQuaDangNhapDTO TaoToken(NguoiDung nguoiDung);
}