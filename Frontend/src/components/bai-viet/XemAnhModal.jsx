import { useCallback, useEffect, useState } from "react";
import { Dialog } from "radix-ui";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";

const slideVariants = {
  enter: (direction) => ({
    x: direction > 0 ? 100 : -100,
    opacity: 0,
    scale: 0.95,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: {
      x: { type: "spring", stiffness: 350, damping: 32 },
      opacity: { duration: 0.2 },
      scale: { duration: 0.2 },
    },
  },
  exit: (direction) => ({
    x: direction < 0 ? 100 : -100,
    opacity: 0,
    scale: 0.95,
    transition: {
      x: { type: "spring", stiffness: 350, damping: 32 },
      opacity: { duration: 0.2 },
      scale: { duration: 0.2 },
    },
  }),
};

function XemAnhModal({ danhSachAnh = [], viTriBanDau = 0, onDong }) {
  const [viTriHienTai, setViTriHienTai] = useState(viTriBanDau);
  const [huongChuyen, setHuongChuyen] = useState(0);

  const tongSo = danhSachAnh.length;

  const chuyenTrang = useCallback(
    function (huongMoi) {
      if (tongSo <= 1) return;
      setHuongChuyen(huongMoi);
      setViTriHienTai((cu) => {
        const tiepTheo = cu + huongMoi;
        if (tiepTheo < 0) return tongSo - 1;
        if (tiepTheo >= tongSo) return 0;
        return tiepTheo;
      });
    },
    [tongSo],
  );

  function nhayDenTrang(viTriMoi) {
    if (viTriMoi === viTriHienTai) return;
    setHuongChuyen(viTriMoi > viTriHienTai ? 1 : -1);
    setViTriHienTai(viTriMoi);
  }

  useEffect(
    function () {
      if (tongSo <= 1) return;

      function xuLyPhim(event) {
        if (event.key === "ArrowLeft") {
          chuyenTrang(-1);
        } else if (event.key === "ArrowRight") {
          chuyenTrang(1);
        }
      }

      window.addEventListener("keydown", xuLyPhim);
      return function () {
        window.removeEventListener("keydown", xuLyPhim);
      };
    },
    [chuyenTrang, tongSo],
  );

  if (!danhSachAnh || danhSachAnh.length === 0) {
    return null;
  }

  const anhHienTai = danhSachAnh[viTriHienTai] || danhSachAnh[0];

  return (
    <Dialog.Root
      open
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onDong();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[190] bg-black/92 backdrop-blur-xl animate-modal-backdrop" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-0 z-[191] flex flex-col items-center justify-between p-4 focus:outline-none"
          onClick={function (event) {
            if (event.target === event.currentTarget) {
              onDong();
            }
          }}
        >
          <Dialog.Title className="sr-only">Xem hình ảnh phóng to</Dialog.Title>

          {/* Header Modal: Huy hiệu đếm số + Nút đóng */}
          <div className="z-30 flex w-full max-w-5xl items-center justify-between px-2 pt-2">
            <div className="rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold tabular-nums text-white shadow-sm backdrop-blur-md">
              <span>{viTriHienTai + 1}</span>
              <span className="mx-1 opacity-60">/</span>
              <span className="opacity-85">{tongSo} ảnh</span>
            </div>

            <button
              type="button"
              onClick={onDong}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition hover:bg-white/25"
              aria-label="Đóng trình xem ảnh"
            >
              <X size={22} aria-hidden="true" />
            </button>
          </div>

          {/* Vùng hiển thị ảnh chính */}
          <div className="relative flex w-full max-w-5xl flex-1 items-center justify-center overflow-hidden py-4">
            {tongSo > 1 && (
              <motion.button
                type="button"
                onClick={function (event) {
                  event.stopPropagation();
                  chuyenTrang(-1);
                }}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                className="absolute left-2 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white shadow-xl backdrop-blur-md transition hover:bg-white/25 sm:left-4"
                aria-label="Ảnh trước"
              >
                <ChevronLeft size={26} aria-hidden="true" />
              </motion.button>
            )}

            <div className="relative flex h-full w-full items-center justify-center">
              <AnimatePresence
                initial={false}
                custom={huongChuyen}
                mode="popLayout"
              >
                <motion.div
                  key={anhHienTai.maAnhBaiViet || viTriHienTai}
                  custom={huongChuyen}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  drag={tongSo > 1 ? "x" : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.3}
                  onDragEnd={function (_, { offset, velocity }) {
                    const swipe = Math.abs(offset.x) * velocity.x;
                    if (swipe < -100 || offset.x < -60) {
                      chuyenTrang(1);
                    } else if (swipe > 100 || offset.x > 60) {
                      chuyenTrang(-1);
                    }
                  }}
                  className="flex h-full max-h-[75vh] w-full cursor-grab select-none items-center justify-center active:cursor-grabbing"
                >
                  <img
                    src={anhHienTai.duongDanAnh}
                    alt={`Ảnh chi tiết ${viTriHienTai + 1}`}
                    draggable={false}
                    className="max-h-[75vh] max-w-[90vw] rounded-xl object-contain shadow-2xl"
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            {tongSo > 1 && (
              <motion.button
                type="button"
                onClick={function (event) {
                  event.stopPropagation();
                  chuyenTrang(1);
                }}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                className="absolute right-2 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-white/15 text-white shadow-xl backdrop-blur-md transition hover:bg-white/25 sm:right-4"
                aria-label="Ảnh tiếp theo"
              >
                <ChevronRight size={26} aria-hidden="true" />
              </motion.button>
            )}
          </div>

          {/* Thanh thumbnail thu nhỏ */}
          {tongSo > 1 && (
            <div className="z-30 flex max-w-full items-center gap-2 overflow-x-auto px-4 pb-2">
              {danhSachAnh.map(function (anh, index) {
                const laActive = index === viTriHienTai;
                return (
                  <button
                    key={anh.maAnhBaiViet || index}
                    type="button"
                    onClick={function (event) {
                      event.stopPropagation();
                      nhayDenTrang(index);
                    }}
                    aria-current={laActive ? "true" : undefined}
                    className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-lg transition duration-200 ${
                      laActive
                        ? "scale-105 ring-2 ring-white ring-offset-2 ring-offset-black"
                        : "opacity-50 hover:opacity-90"
                    }`}
                    aria-label={`Chọn ảnh ${index + 1}`}
                  >
                    <img
                      src={anh.duongDanAnh}
                      alt=""
                      draggable={false}
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default XemAnhModal;
