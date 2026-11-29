import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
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

  function chuyenTrang(huongMoi) {
    setHuongChuyen(huongMoi);
    setViTriHienTai((cu) => {
      const tiepTheo = cu + huongMoi;
      if (tiepTheo < 0) return tongSo - 1;
      if (tiepTheo >= tongSo) return 0;
      return tiepTheo;
    });
  }

  function nhayDenTrang(viTriMoi) {
    if (viTriMoi === viTriHienTai) return;
    setHuongChuyen(viTriMoi > viTriHienTai ? 1 : -1);
    setViTriHienTai(viTriMoi);
  }

  // Khóa cuộn trang khi mở modal xem ảnh và lắng nghe phím tắt Esc / Mũi tên
  useEffect(() => {
    const overflowGoc = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function xuLyPhim(event) {
      if (event.key === "Escape") {
        onDong();
      } else if (event.key === "ArrowLeft") {
        chuyenTrang(-1);
      } else if (event.key === "ArrowRight") {
        chuyenTrang(1);
      }
    }

    window.addEventListener("keydown", xuLyPhim);

    return () => {
      document.body.style.overflow = overflowGoc;
      window.removeEventListener("keydown", xuLyPhim);
    };
  }, [onDong, tongSo]);

  if (!danhSachAnh || danhSachAnh.length === 0) {
    return null;
  }

  const anhHienTai = danhSachAnh[viTriHienTai];

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-[200] flex flex-col items-center justify-between bg-black/90 p-4 backdrop-blur-xl"
      onClick={function (event) {
        if (event.target === event.currentTarget) {
          onDong();
        }
      }}
    >
      {/* Header Modal: Huy hiệu đếm số + Nút đóng */}
      <div className="z-30 flex w-full max-w-5xl items-center justify-between px-2 pt-2">
        <div className="rounded-full bg-white/10 px-4 py-1.5 text-xs font-bold text-white shadow-sm backdrop-blur-md">
          <span>{viTriHienTai + 1}</span>
          <span className="mx-1 opacity-50">/</span>
          <span className="opacity-80">{tongSo} ảnh</span>
        </div>

        <motion.button
          type="button"
          onClick={onDong}
          whileHover={{ scale: 1.1, rotate: 90 }}
          whileTap={{ scale: 0.9 }}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition hover:bg-white/20"
          aria-label="Đóng"
        >
          <X size={22} />
        </motion.button>
      </div>

      {/* Vùng hiển thị ảnh chính với Carousel & điều hướng */}
      <div className="relative flex flex-1 w-full max-w-5xl items-center justify-center overflow-hidden py-4">
        {/* Nút lùi ảnh (chỉ hiện khi có từ 2 ảnh trở lên) */}
        {tongSo > 1 && (
          <motion.button
            type="button"
            onClick={function (event) {
              event.stopPropagation();
              chuyenTrang(-1);
            }}
            whileHover={{ scale: 1.12, x: -2 }}
            whileTap={{ scale: 0.9 }}
            className="absolute left-2 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white shadow-xl backdrop-blur-md transition hover:bg-white/25 sm:left-4"
            aria-label="Ảnh trước"
          >
            <ChevronLeft size={28} />
          </motion.button>
        )}

        {/* Khung ảnh động với hiệu ứng chuyển hướng và cử chỉ vuốt chạm */}
        <div className="relative flex h-full w-full items-center justify-center">
          <AnimatePresence initial={false} custom={huongChuyen} mode="popLayout">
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
              className="flex h-full max-h-[75vh] w-full items-center justify-center cursor-grab active:cursor-grabbing select-none"
            >
              <img
                src={anhHienTai.duongDanAnh}
                alt={`Ảnh chi tiết ${viTriHienTai + 1}`}
                draggable={false}
                className="max-h-[75vh] max-w-[90vw] rounded-xl object-contain shadow-2xl drop-shadow-[0_10px_25px_rgba(0,0,0,0.6)]"
              />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Nút tiến ảnh (chỉ hiện khi có từ 2 ảnh trở lên) */}
        {tongSo > 1 && (
          <motion.button
            type="button"
            onClick={function (event) {
              event.stopPropagation();
              chuyenTrang(1);
            }}
            whileHover={{ scale: 1.12, x: 2 }}
            whileTap={{ scale: 0.9 }}
            className="absolute right-2 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white shadow-xl backdrop-blur-md transition hover:bg-white/25 sm:right-4"
            aria-label="Ảnh tiếp theo"
          >
            <ChevronRight size={28} />
          </motion.button>
        )}
      </div>

      {/* Thanh thumbnail thu nhỏ ở dưới cùng cho phép chọn nhanh ảnh */}
      {tongSo > 1 && (
        <div className="z-30 flex max-w-full items-center gap-2 overflow-x-auto pb-2 px-4 scrollbar-none">
          {danhSachAnh.map(function (anh, index) {
            const laActive = index === viTriHienTai;
            return (
              <motion.button
                key={anh.maAnhBaiViet || index}
                type="button"
                onClick={function (event) {
                  event.stopPropagation();
                  nhayDenTrang(index);
                }}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.95 }}
                className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-lg transition duration-200 ${
                  laActive
                    ? "ring-2 ring-white ring-offset-2 ring-offset-black scale-105"
                    : "opacity-45 hover:opacity-85"
                }`}
                aria-label={`Chọn ảnh ${index + 1}`}
              >
                <img
                  src={anh.duongDanAnh}
                  alt={`Thumbnail ${index + 1}`}
                  draggable={false}
                  className="h-full w-full object-cover"
                />
              </motion.button>
            );
          })}
        </div>
      )}
    </motion.div>,
    document.body,
  );
}

export default XemAnhModal;
