import { useEffect, useState } from "react";

import { layDemChuaDoc } from "../api/thongBaoApi";

import { useHub } from "./useHub";

export function useSoThongBaoChuaDoc() {
  const [soLuong, setSoLuong] = useState(0);

  useEffect(function () {
    let daHuy = false;

    layDemChuaDoc()
      .then(function (ketQua) {
        if (!daHuy) {
          setSoLuong(ketQua?.soThongBaoChuaDoc || 0);
        }
      })
      .catch(function () {});

    return function () {
      daHuy = true;
    };
  }, []);

  // Backend tự phát số mới mỗi khi có thông báo / đánh dấu đã đọc.
  useHub({
    UnreadNotificationCountChanged: function (duLieu) {
      setSoLuong(duLieu?.soThongBaoChuaDoc ?? duLieu?.SoThongBaoChuaDoc ?? 0);
    },
  });

  return soLuong;
}
