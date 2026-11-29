import { useEffect, useState } from "react";

import { useOutletContext } from "react-router-dom";

import { AnimatePresence, motion } from "motion/react";

import {
  RefreshCw,
  MessageCircle,
  Plus,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../contexts/AuthContext";

import { layBangTin } from "../api/baiVietApi";

import Avatar from "../components/common/Avatar";

import BaiVietCard from "../components/bai-viet/BaiVietCard";

import TaoBaiVietModal from "../components/bai-viet/TaoBaiVietModal";

const KICH_THUOC_TRANG = 10;

const DUONG_CONG = [0.22, 1, 0.36, 1];

// Khối nội dung hiện lần lượt: truyền custom={thứ tự} để lệch thời gian.
const khoiHienLen = {
  an: { opacity: 0, y: 20 },
  hien: function (thuTu = 0) {
    return {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: DUONG_CONG, delay: thuTu * 0.08 },
    };
  },
};

// Skeleton khi tải bảng tin lần đầu.
function BaiVietSkeleton() {
  return (
    <div className="animate-pulse border-b border-neutral-100 px-5 py-6">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-full bg-neutral-200" />

        <div className="flex-1 space-y-2">
          <div className="h-3 w-32 rounded bg-neutral-200" />

          <div className="h-3 w-20 rounded bg-neutral-100" />
        </div>
      </div>

      <div className="mt-5 space-y-3">
        <div className="h-3 w-full rounded bg-neutral-100" />

        <div className="h-3 w-4/5 rounded bg-neutral-100" />

        <div className="h-3 w-2/3 rounded bg-neutral-100" />
      </div>
    </div>
  );
}

function layThongBaoLoi(error) {
  const duLieuLoi = error.response?.data;

  return (
    duLieuLoi?.thong_bao ||
    duLieuLoi?.detail ||
    duLieuLoi?.title ||
    "Không thể tải bảng tin. Vui lòng thử lại."
  );
}

function BangTin() {
  const { nguoiDung } = useAuth();

  // AppLayout truyền xuống hàm đăng ký, dùng cho nút "Tạo bài viết"
  // ở thanh bên và thanh điều hướng dưới (mobile).
  const { dangKyTaoBaiViet } = useOutletContext();

  // Danh sách bài viết.
  const [danhSachBaiViet, setDanhSachBaiViet] = useState([]);

  // Thông tin phân trang.
  const [trangHienTai, setTrangHienTai] = useState(1);

  const [tongSoTrang, setTongSoTrang] = useState(0);

  const [tongSoKetQua, setTongSoKetQua] = useState(0);

  // Trạng thái tải dữ liệu.
  const [dangTai, setDangTai] = useState(true);

  const [dangTaiThem, setDangTaiThem] = useState(false);

  const [thongBaoLoi, setThongBaoLoi] = useState("");

  // Modal tạo bài viết.
  const [moModalTaoBaiViet, setMoModalTaoBaiViet] = useState(false);

  // Thông báo thành công.
  const [thongBao, setThongBao] = useState("");

  // Sử dụng để tải lại dữ liệu.
  const [lanTaiLai, setLanTaiLai] = useState(0);

  // ================================================
  // 0. ĐĂNG KÝ NÚT "TẠO BÀI VIẾT" VỚI APPLAYOUT
  // ================================================

  useEffect(
    function () {
      // dangKyTaoBaiViet trả về hàm dọn dẹp nên return thẳng.
      return dangKyTaoBaiViet(function () {
        setMoModalTaoBaiViet(true);
      });
    },
    [dangKyTaoBaiViet],
  );

  // ================================================
  // 1. TẢI BẢNG TIN LẦN ĐẦU
  // ================================================

  useEffect(
    function () {
      const boDieuKhien = new AbortController();

      async function taiBangTin() {
        setDangTai(true);
        setThongBaoLoi("");

        try {
          const ketQua = await layBangTin(
            1,
            KICH_THUOC_TRANG,
            boDieuKhien.signal,
          );

          if (boDieuKhien.signal.aborted) {
            return;
          }

          setDanhSachBaiViet(ketQua.danhSach || []);

          setTrangHienTai(ketQua.trang || 1);

          setTongSoTrang(ketQua.tongSoTrang || 0);

          setTongSoKetQua(ketQua.tongSoKetQua || 0);
        } catch (error) {
          if (boDieuKhien.signal.aborted) {
            return;
          }

          setThongBaoLoi(layThongBaoLoi(error));
        } finally {
          if (!boDieuKhien.signal.aborted) {
            setDangTai(false);
          }
        }
      }

      taiBangTin();

      return function () {
        boDieuKhien.abort();
      };
    },
    [lanTaiLai],
  );

  // ================================================
  // 2. TẢI THÊM BÀI VIẾT
  // ================================================

  async function xuLyTaiThem() {
    if (dangTaiThem || trangHienTai >= tongSoTrang) {
      return;
    }

    setDangTaiThem(true);
    setThongBaoLoi("");

    try {
      const trangTiepTheo = trangHienTai + 1;

      const ketQua = await layBangTin(trangTiepTheo, KICH_THUOC_TRANG);

      setDanhSachBaiViet(function (danhSachCu) {
        const tapMaBaiViet = new Set(
          danhSachCu.map(function (baiViet) {
            return baiViet.maBaiViet;
          }),
        );

        const danhSachMoi = (ketQua.danhSach || []).filter(function (baiViet) {
          return !tapMaBaiViet.has(baiViet.maBaiViet);
        });

        return [...danhSachCu, ...danhSachMoi];
      });

      setTrangHienTai(ketQua.trang || trangTiepTheo);

      setTongSoTrang(ketQua.tongSoTrang || 0);

      setTongSoKetQua(ketQua.tongSoKetQua || 0);
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangTaiThem(false);
    }
  }

  // ================================================
  // 3. TẠO BÀI VIẾT THÀNH CÔNG
  // ================================================

  function xuLyTaoThanhCong(baiVietMoi) {
    setDanhSachBaiViet(function (danhSachCu) {
      return [
        baiVietMoi,
        ...danhSachCu.filter(function (baiViet) {
          return baiViet.maBaiViet !== baiVietMoi.maBaiViet;
        }),
      ];
    });

    setTongSoKetQua(function (soLuongCu) {
      return soLuongCu + 1;
    });

    setTongSoTrang(function (soTrangCu) {
      return Math.max(
        soTrangCu,
        Math.ceil((tongSoKetQua + 1) / KICH_THUOC_TRANG),
      );
    });

    setMoModalTaoBaiViet(false);

    setThongBao("Đăng bài viết thành công.");
  }

  // Cập nhật bài viết sau khi chỉnh sửa.
  function xuLyCapNhatBaiViet(baiVietCapNhat) {
    setDanhSachBaiViet(function (danhSachCu) {
      return danhSachCu.map(function (baiViet) {
        if (baiViet.maBaiViet === baiVietCapNhat.maBaiViet) {
          return baiVietCapNhat;
        }

        return baiViet;
      });
    });

    setThongBao("Cập nhật bài viết thành công.");
  }

  // Xóa bài viết khỏi bảng tin sau khi backend xác nhận.
  function xuLyXoaBaiViet(maBaiViet) {
    setDanhSachBaiViet(function (danhSachCu) {
      return danhSachCu.filter(function (baiViet) {
        return baiViet.maBaiViet !== maBaiViet;
      });
    });

    setTongSoKetQua(function (soLuongCu) {
      return Math.max(0, soLuongCu - 1);
    });

    setThongBao("Đã xóa bài viết.");
  }

  // Tự ẩn thông báo sau 3 giây.
  useEffect(
    function () {
      if (!thongBao) {
        return;
      }

      const boDem = setTimeout(function () {
        setThongBao("");
      }, 3000);

      return function () {
        clearTimeout(boDem);
      };
    },
    [thongBao],
  );

  // ================================================
  // 4. TẢI LẠI BẢNG TIN
  // ================================================

  function xuLyTaiLai() {
    setDanhSachBaiViet([]);

    setTrangHienTai(1);

    setTongSoTrang(0);

    setLanTaiLai(function (giaTri) {
      return giaTri + 1;
    });
  }

  // ================================================
  // 5. GIAO DIỆN
  // ================================================

  return (
    <>
      <div>
        {/* Tiêu đề bảng tin */}

        <motion.section
          className="px-5 pb-5 pt-7"
          variants={khoiHienLen}
          initial="an"
          animate="hien"
          custom={0}
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-400">
                YOUR COMMUNITY
              </p>

              <h2 className="mt-2 text-2xl font-black tracking-tight text-neutral-950">
                Bảng tin
              </h2>

              <p className="mt-1 text-sm text-neutral-500">
                Những suy nghĩ mới nhất từ cộng đồng.
              </p>
            </div>

            <motion.button
              onClick={xuLyTaiLai}
              disabled={dangTai}
              title="Tải lại bảng tin"
              whileTap={{ scale: 0.88 }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-neutral-200 text-neutral-500 transition hover:bg-neutral-100 hover:text-black disabled:opacity-40"
            >
              <RefreshCw size={18} className={dangTai ? "animate-spin" : ""} />
            </motion.button>
          </div>
        </motion.section>

        {/* Khung tạo bài viết nhanh */}

        <motion.section
          className="border-y border-neutral-100 px-5 py-5"
          variants={khoiHienLen}
          initial="an"
          animate="hien"
          custom={1}
        >
          <div className="flex items-center gap-3">
            <Avatar
              src={nguoiDung?.duongDanAnhDaiDien}
              name={nguoiDung?.hoTen}
            />

            <motion.button
              onClick={function () {
                setMoModalTaoBaiViet(true);
              }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
              className="flex-1 rounded-full border border-neutral-200 bg-neutral-50 px-5 py-3 text-left text-sm text-neutral-400 transition hover:border-neutral-400 hover:bg-white hover:shadow-md"
            >
              Bạn đang nghĩ gì?
            </motion.button>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-neutral-400">
              <MessageCircle size={16} />
              Chia sẻ suy nghĩ của bạn với cộng đồng.
            </div>

            <motion.button
              onClick={function () {
                setMoModalTaoBaiViet(true);
              }}
              whileTap={{ scale: 0.94 }}
              className="flex items-center gap-2 rounded-lg bg-neutral-100 px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-200"
            >
              <Plus size={15} />
              Tạo bài viết
            </motion.button>
          </div>
        </motion.section>

        {/* Thông tin số bài viết */}

        {!dangTai && !thongBaoLoi && (
          <motion.div
            className="flex items-center justify-between px-5 py-4"
            variants={khoiHienLen}
            initial="an"
            animate="hien"
            custom={2}
          >
            <span className="text-sm font-semibold text-neutral-800">
              Bài viết mới
            </span>

            <span className="text-xs text-neutral-400">
              {tongSoKetQua} bài viết
            </span>
          </motion.div>
        )}

        {/* Lỗi tải bài viết */}

        {thongBaoLoi && (
          <motion.div
            className="mx-5 my-5 rounded-2xl border border-red-200 bg-red-50 p-5"
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: "spring", stiffness: 380, damping: 26 }}
          >
            <div className="flex items-start gap-3">
              <AlertCircle size={20} className="mt-0.5 shrink-0 text-red-500" />

              <div className="flex-1">
                <p className="text-sm font-semibold text-red-700">
                  Có lỗi xảy ra
                </p>

                <p className="mt-1 text-sm leading-6 text-red-600">
                  {thongBaoLoi}
                </p>

                <button
                  onClick={xuLyTaiLai}
                  className="mt-3 text-sm font-semibold text-red-700 underline"
                >
                  Thử tải lại
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Skeleton */}

        {dangTai && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
          >
            <BaiVietSkeleton />

            <BaiVietSkeleton />

            <BaiVietSkeleton />
          </motion.div>
        )}

        {/* Không có bài viết */}

        {!dangTai && !thongBaoLoi && danhSachBaiViet.length === 0 && (
          <div className="px-5 py-20 text-center">
            <motion.div
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-400"
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 15 }}
            >
              <MessageCircle size={30} />
            </motion.div>

            <motion.div
              variants={khoiHienLen}
              initial="an"
              animate="hien"
              custom={2}
            >
              <h3 className="mt-5 text-lg font-bold text-neutral-900">
                Bảng tin đang trống
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-neutral-500">
                Hiện chưa có bài viết nào từ bạn hoặc những người bạn đang theo
                dõi. Hãy bắt đầu bằng bài viết đầu tiên.
              </p>

              <motion.button
                onClick={function () {
                  setMoModalTaoBaiViet(true);
                }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-black px-5 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
              >
                <Plus size={18} />
                Viết bài đầu tiên
              </motion.button>
            </motion.div>
          </div>
        )}

        {/* Danh sách bài viết:
            - Bài hiện lần lượt khi tải (stagger theo vị trí trong trang).
            - Bài mới đăng trượt vào đầu danh sách.
            - Bài bị xóa mờ dần, các bài bên dưới trượt lên lấp chỗ. */}

        {!dangTai && !thongBaoLoi && (
          <div className="relative">
            <AnimatePresence mode="popLayout">
              {danhSachBaiViet.map(function (baiViet, viTri) {
                return (
                  <motion.div
                    key={baiViet.maBaiViet}
                    layout="position"
                    initial={{ opacity: 0, y: 24 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{
                      opacity: 0,
                      scale: 0.96,
                      transition: { duration: 0.25 },
                    }}
                    transition={{
                      duration: 0.6,
                      ease: DUONG_CONG,
                      delay: Math.min(viTri % KICH_THUOC_TRANG, 6) * 0.06,
                      layout: { type: "spring", stiffness: 350, damping: 35 },
                    }}
                  >
                    <BaiVietCard
                      baiViet={baiViet}
                      nguoiDung={nguoiDung}
                      onCapNhat={xuLyCapNhatBaiViet}
                      onXoa={xuLyXoaBaiViet}
                    />
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}

        {/* Tải thêm */}

        {!dangTai &&
          !thongBaoLoi &&
          danhSachBaiViet.length > 0 &&
          trangHienTai < tongSoTrang && (
            <div className="px-5 py-8 text-center">
              <motion.button
                onClick={xuLyTaiThem}
                disabled={dangTaiThem}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.96 }}
                className="inline-flex min-w-40 items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-5 py-3 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {dangTaiThem ? (
                  <>
                    <LoaderCircle size={17} className="animate-spin" />
                    Đang tải...
                  </>
                ) : (
                  "Tải thêm bài viết"
                )}
              </motion.button>

              <p className="mt-3 text-xs text-neutral-400">
                Đã hiển thị {danhSachBaiViet.length} / {tongSoKetQua} bài viết
              </p>
            </div>
          )}

        {!dangTai &&
          !thongBaoLoi &&
          danhSachBaiViet.length > 0 &&
          trangHienTai >= tongSoTrang && (
            <p className="px-5 py-8 text-center text-xs text-neutral-400">
              Bạn đã xem hết bài viết trong bảng tin.
            </p>
          )}
      </div>

      {/* Thông báo thành công: nảy vào, trượt xuống khi ẩn */}

      <AnimatePresence>
        {thongBao && (
          <motion.div
            key="thong-bao"
            role="status"
            initial={{ opacity: 0, y: 30, scale: 0.85 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 420, damping: 26 }}
            className="fixed bottom-20 left-1/2 z-[110] -translate-x-1/2 rounded-xl bg-neutral-950 px-5 py-3 text-sm font-medium text-white shadow-xl lg:bottom-8"
          >
            {thongBao}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal tạo bài viết: lớp bọc làm mờ dần khi vào / ra.
          z-[100] giữ modal nằm trên header và thanh điều hướng
          trong lúc đang mờ. */}

      <AnimatePresence>
        {moModalTaoBaiViet && (
          <motion.div
            key="modal-tao-bai-viet"
            className="relative z-[100]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <TaoBaiVietModal
              nguoiDung={nguoiDung}
              onDong={function () {
                setMoModalTaoBaiViet(false);
              }}
              onTaoThanhCong={xuLyTaoThanhCong}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default BangTin;
