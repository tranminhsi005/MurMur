
namespace MurMur.API.Helpers
{
    public static class TenNhomSignalR
    {
        public static string TaoNhomCuocTroChuyen(Guid maCuocTroChuyen)
        {
            return "cuoc-tro-chuyen:" + maCuocTroChuyen.ToString("N");
        }
    }
}
