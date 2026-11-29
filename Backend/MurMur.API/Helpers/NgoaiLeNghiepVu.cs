namespace MurMur.API.Helpers;

public class NgoaiLeNghiepVu : Exception
{
    public int MaTrangThaiHttp { get; }

    public NgoaiLeNghiepVu(int maTrangThaiHttp, string thongBao)
        : base(thongBao)
    {
        MaTrangThaiHttp = maTrangThaiHttp;
    }
}