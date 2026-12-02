import { useRef, useState } from "react";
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

function CarouselAnh({ danhSachAnh = [], onChonAnh }) {
  const [viTriHienTai, setViTriHienTai] = useState(0);
  const [huongChuyen, setHuongChuyen] = useState(0);
  const daKeoRef = useRef(false);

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
    <div className="group relative mt-4 aspect-[4/3] max-h-[500px] w-full select-none overflow-hidden rounded-2xl border border-border-subtle bg-neutral-950 sm:aspect-[16/10]">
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
          onDragStart={function () {
            daKeoRef.current = true;
          }}
          onDragEnd={function (_, { offset, velocity }) {
            const swipe = Math.abs(offset.x) * velocity.x;
            if (swipe < -120 || offset.x < -60) {
              chuyenTrang(1);
            } else if (swipe > 120 || offset.x > 60) {
              chuyenTrang(-1);
            }
            window.setTimeout(function () {
              daKeoRef.current = false;
            }, 0);
          }}
          className="absolute inset-0 flex h-full w-full cursor-grab items-center justify-center active:cursor-grabbing"
        >
          <button
            type="button"
            onClick={function () {
              if (!daKeoRef.current && onChonAnh) {
                onChonAnh(viTriHienTai);
              }
            }}
            aria-label={`Xem ảnh ${viTriHienTai + 1} phóng to`}
            className="h-full w-full focus-visible:outline-offset-[-3px]"
          >
            <img
              src={anhHienTai.duongDanAnh}
              alt={`Ảnh bài viết ${viTriHienTai + 1}`}
              loading="lazy"
              draggable={false}
              className="h-full w-full object-cover transition duration-300"
            />
          </button>
        </motion.div>
      </AnimatePresence>

      {/* Huy hiệu số thứ tự ảnh */}
      <div className="pointer-events-none absolute right-3 top-3 z-20 flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-xs font-bold tabular-nums text-white shadow-sm backdrop-blur-md">
        <span>{viTriHienTai + 1}</span>
        <span className="opacity-60">/</span>
        <span className="opacity-85">{tongSo}</span>
      </div>

      {/* Nút lùi ảnh */}
      <motion.button
        type="button"
        onClick={function (event) {
          event.stopPropagation();
          chuyenTrang(-1);
        }}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        className="absolute left-2.5 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white shadow-lg backdrop-blur-md transition hover:bg-black/85"
        aria-label="Ảnh trước"
      >
        <ChevronLeft size={20} aria-hidden="true" />
      </motion.button>

      {/* Nút tiến ảnh */}
      <motion.button
        type="button"
        onClick={function (event) {
          event.stopPropagation();
          chuyenTrang(1);
        }}
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        className="absolute right-2.5 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white shadow-lg backdrop-blur-md transition hover:bg-black/85"
        aria-label="Ảnh tiếp theo"
      >
        <ChevronRight size={20} aria-hidden="true" />
      </motion.button>

      {/* Chấm phân trang */}
      <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 backdrop-blur-md">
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
              className="flex h-6 min-w-5 items-center justify-center px-0.5"
              aria-label={`Xem ảnh ${index + 1}`}
            >
              <span
                className={`block rounded-full transition-all duration-300 ${
                  laActive
                    ? "h-2 w-5 bg-white shadow-sm"
                    : "h-2 w-2 bg-white/55 hover:bg-white/85"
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
