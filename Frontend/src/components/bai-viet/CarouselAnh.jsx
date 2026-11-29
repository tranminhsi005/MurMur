import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";

const variants = {
  enter: (direction) => ({
    x: direction > 0 ? "100%" : "-100%",
    opacity: 0,
    scale: 0.98,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: {
      x: { type: "spring", stiffness: 340, damping: 32 },
      opacity: { duration: 0.25 },
      scale: { duration: 0.25 },
    },
  },
  exit: (direction) => ({
    x: direction < 0 ? "100%" : "-100%",
    opacity: 0,
    scale: 0.98,
    transition: {
      x: { type: "spring", stiffness: 340, damping: 32 },
      opacity: { duration: 0.2 },
      scale: { duration: 0.2 },
    },
  }),
};

function CarouselAnh({ danhSachAnh = [] }) {
  const [viTriHienTai, setViTriHienTai] = useState(0);
  const [huongChuyen, setHuongChuyen] = useState(0);

  if (!danhSachAnh || danhSachAnh.length === 0) {
    return null;
  }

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

  const anhHienTai = danhSachAnh[viTriHienTai];

  return (
    <div className="group relative mt-4 aspect-[4/3] max-h-[500px] w-full select-none overflow-hidden rounded-2xl bg-neutral-950 sm:aspect-[16/10]">
      {/* Khung chuyển ảnh dạng slide với cử chỉ vuốt chạm / kéo */}
      <AnimatePresence initial={false} custom={huongChuyen} mode="popLayout">
        <motion.div
          key={anhHienTai.maAnhBaiViet || viTriHienTai}
          custom={huongChuyen}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.4}
          onDragEnd={function (_, { offset, velocity }) {
            const swipe = Math.abs(offset.x) * velocity.x;
            if (swipe < -120 || offset.x < -60) {
              chuyenTrang(1);
            } else if (swipe > 120 || offset.x > 60) {
              chuyenTrang(-1);
            }
          }}
          className="absolute inset-0 flex h-full w-full cursor-grab items-center justify-center active:cursor-grabbing"
        >
          <img
            src={anhHienTai.duongDanAnh}
            alt={`Ảnh bài viết ${viTriHienTai + 1}`}
            loading="lazy"
            draggable={false}
            className="h-full w-full object-cover transition duration-300"
          />
        </motion.div>
      </AnimatePresence>

      {/* Huy hiệu số thứ tự ảnh (Badge: Ví dụ 1 / 4) */}
      <div className="absolute right-3.5 top-3.5 z-20 flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs font-bold text-white shadow-sm backdrop-blur-md">
        <span>{viTriHienTai + 1}</span>
        <span className="opacity-50">/</span>
        <span className="opacity-80">{tongSo}</span>
      </div>

      {/* Nút lùi ảnh (Previous) */}
      <motion.button
        type="button"
        onClick={function (event) {
          event.stopPropagation();
          chuyenTrang(-1);
        }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        className="absolute left-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white shadow-lg backdrop-blur-md transition hover:bg-black/85"
        aria-label="Ảnh trước"
      >
        <ChevronLeft size={20} />
      </motion.button>

      {/* Nút tiến ảnh (Next) */}
      <motion.button
        type="button"
        onClick={function (event) {
          event.stopPropagation();
          chuyenTrang(1);
        }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        className="absolute right-3 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white shadow-lg backdrop-blur-md transition hover:bg-black/85"
        aria-label="Ảnh tiếp theo"
      >
        <ChevronRight size={20} />
      </motion.button>

      {/* Chấm phân trang (Pagination Dots với thanh viên thuốc nảy) */}
      <div className="absolute bottom-3.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/45 px-3 py-1.5 backdrop-blur-md">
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
              className="flex items-center justify-center p-0.5 focus:outline-none"
              aria-label={`Xem ảnh ${index + 1}`}
            >
              <span
                className={`block rounded-full transition-all duration-300 ${
                  laActive
                    ? "h-2 w-5 bg-white shadow-sm"
                    : "h-2 w-2 bg-white/50 hover:bg-white/80"
                }`}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default CarouselAnh;
