import { useEffect, useRef } from "react";

import { thueKetNoi, khoiDongKetNoi, traKetNoi } from "../api/hub";

// Dùng: useHub({ ReceiveMessage: (tinNhan) => {...}, ... })
// Tên sự kiện cố định theo lần mount; hàm xử lý luôn là bản mới nhất.
export function useHub(cacSuKien) {
  const moiNhat = useRef(cacSuKien);

  useEffect(function () {
    moiNhat.current = cacSuKien;
  });

  useEffect(function () {
    const ketNoi = thueKetNoi();

    const danhSach = Object.keys(moiNhat.current).map(function (ten) {
      function xuLy(...thamSo) {
        moiNhat.current[ten]?.(...thamSo);
      }

      ketNoi.on(ten, xuLy);

      return [ten, xuLy];
    });

    khoiDongKetNoi();

    return function () {
      danhSach.forEach(function ([ten, xuLy]) {
        ketNoi.off(ten, xuLy);
      });

      traKetNoi();
    };
  }, []);
}
