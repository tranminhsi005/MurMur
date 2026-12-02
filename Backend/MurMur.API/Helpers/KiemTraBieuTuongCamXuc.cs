using System.Globalization;

namespace MurMur.API.Helpers;

public static class KiemTraBieuTuongCamXuc
{
    public static bool LaMotBieuTuongCamXucHopLe(string? bieuTuong)
    {
        if (string.IsNullOrWhiteSpace(bieuTuong))
        {
            return false;
        }

        // Một grapheme có thể gồm nhiều Unicode Rune, ví dụ emoji có màu da,
        // cờ quốc gia hoặc chuỗi emoji nối bằng Zero Width Joiner.
        var viTriGrapheme = StringInfo.ParseCombiningCharacters(bieuTuong);

        if (viTriGrapheme.Length != 1)
        {
            return false;
        }

        var coMaEmoji = false;

        foreach (var rune in bieuTuong.EnumerateRunes())
        {
            var ma = rune.Value;

            if ((ma >= 0x1F000 && ma <= 0x1FAFF) ||
                (ma >= 0x2600 && ma <= 0x27BF))
            {
                coMaEmoji = true;
                break;
            }
        }

        // Hỗ trợ keycap: 1️⃣, 2️⃣, #️⃣, *️⃣.
        var laKeycap = bieuTuong.Contains('\u20E3') &&
            (bieuTuong[0] == '#' || bieuTuong[0] == '*' ||
             (bieuTuong[0] >= '0' && bieuTuong[0] <= '9'));

        return coMaEmoji || laKeycap;
    }
}
