using System.Globalization;

namespace MurMur.API.Helpers;

public static class KiemTraBieuTuongCamXuc
{
    public static bool LaMotBieuTuongCamXucHopLe(string? bieuTuong)
    {
        if (string.IsNullOrWhiteSpace(bieuTuong) || bieuTuong.Length > 16)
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
                (ma >= 0x2600 && ma <= 0x27BF) ||
                (ma >= 0x2300 && ma <= 0x23FF) ||
                (ma >= 0x2B00 && ma <= 0x2BFF) ||
                (ma >= 0x2194 && ma <= 0x21AA) ||
                (ma >= 0x25AA && ma <= 0x25FE) ||
                ma is 0x00A9 or 0x00AE or 0x203C or 0x2049 or
                0x2122 or 0x2139 or 0x24C2 or 0x2934 or
                0x2935 or 0x3030 or 0x303D or 0x3297 or 0x3299)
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
