// Bộ biểu tượng cảm xúc nhanh dùng chung cho Chat và Bình luận.
export const CAC_CAM_XUC = ["❤️", "😂", "😮", "😢", "😡", "👍"];

export function cungMa(a, b) {
  if (!a || !b) {
    return false;
  }

  return String(a).toLowerCase() === String(b).toLowerCase();
}

// Cập nhật danh sách cảm xúc lạc quan (optimistic) khi người dùng bấm chọn 1 emoji.
export function tinhCamXucSauKhiThaCuaToi(danhSachCu, bieuTuong, maToi) {
  const danhSach = danhSachCu || [];

  const emojiCu = danhSach.find(function (cx) {
    return cx.cuaToi;
  })?.bieuTuong;

  let moi = danhSach
    .map(function (cx) {
      if (!cx.cuaToi) {
        return cx;
      }

      return {
        ...cx,
        soLuong: cx.soLuong - 1,
        cuaToi: false,
        danhSachMaNguoiDung: (cx.danhSachMaNguoiDung || []).filter(
          function (ma) {
            return !cungMa(ma, maToi);
          },
        ),
      };
    })
    .filter(function (cx) {
      return cx.soLuong > 0;
    });

  if (emojiCu !== bieuTuong) {
    const daCo = moi.some(function (cx) {
      return cx.bieuTuong === bieuTuong;
    });

    if (daCo) {
      moi = moi.map(function (cx) {
        return cx.bieuTuong === bieuTuong
          ? {
              ...cx,
              soLuong: cx.soLuong + 1,
              cuaToi: true,
              danhSachMaNguoiDung: [...(cx.danhSachMaNguoiDung || []), maToi],
            }
          : cx;
      });
    } else {
      moi = [
        ...moi,
        {
          bieuTuong,
          soLuong: 1,
          cuaToi: true,
          danhSachMaNguoiDung: [maToi],
        },
      ];
    }
  }

  return moi;
}
