import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { RefreshCw, MessageCircle, Plus, LoaderCircle } from "lucide-react";

import { useAuth } from "../contexts/AuthContext";
import { layBangTin } from "../api/baiVietApi";
import Avatar from "../components/common/Avatar";
import AlertBanner from "../components/common/AlertBanner";
import EmptyState from "../components/common/EmptyState";
import Toast from "../components/common/Toast";
import BaiVietCard from "../components/bai-viet/BaiVietCard";
import TaoBaiVietModal from "../components/bai-viet/TaoBaiVietModal";

const KICH_THUOC_TRANG = 10;
const DUONG_CONG = [0.22, 1, 0.36, 1];

// Skeleton khi tải bảng tin lần đầu.
function BaiVietSkeleton() {
  return (
    <div className="animate-pulse border-b border-border-subtle px-4 py-6 sm:px-5">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-full bg-surface-subtle" />

        <div className="flex-1 space-y-2">
          <div className="h-3 w-32 rounded bg-surface-subtle" />
          <div className="h-3 w-20 rounded bg-surface-subtle" />
        </div>
      </div>

      <div className="mt-5 space-y-2.5">
        <div className="h-3 w-full rounded bg-surface-subtle" />
        <div className="h-3 w-4/5 rounded bg-surface-subtle" />
        <div className="h-3 w-2/3 rounded bg-surface-subtle" />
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
  const { dangKyTaoBaiViet } = useOutletContext();

  const [danhSachBaiViet, setDanhSachBaiViet] = useState([]);
  const [trangHienTai, setTrangHienTai] = useState(1);
  const [tongSoTrang, setTongSoTrang] = useState(0);
  const [tongSoKetQua, setTongSoKetQua] = useState(0);

  const [dangTai, setDangTai] = useState(true);
  const [dangTaiThem, setDangTaiThem] = useState(false);
  const [thongBaoLoi, setThongBaoLoi] = useState("");

  const [moModalTaoBaiViet, setMoModalTaoBaiViet] = useState(false);
  const [thongBao, setThongBao] = useState("");
  const [lanTaiLai, setLanTaiLai] = useState(0);

  useEffect(
    function () {
      return dangKyTaoBaiViet(function () {
        setMoModalTaoBaiViet(true);
      });
    },
    [dangKyTaoBaiViet],
  );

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

  function xuLyTaiLai() {
    setDanhSachBaiViet([]);
    setTrangHienTai(1);
    setTongSoTrang(0);
    setLanTaiLai(function (giaTri) {
      return giaTri + 1;
    });
  }

  return (
    <>
      <div>
        {/* Tiêu đề bảng tin */}
        <section className="px-4 pb-4 pt-6 sm:px-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ink-subtle">
                Your community
              </p>

              <h2 className="mt-1.5 text-2xl font-black tracking-tight text-ink-primary">
                Bảng tin
              </h2>

              <p className="mt-1 text-sm text-ink-muted">
                Những suy nghĩ mới nhất từ cộng đồng.
              </p>
            </div>

            <motion.button
              type="button"
              onClick={xuLyTaiLai}
              disabled={dangTai}
              aria-label="Tải lại bảng tin"
              title="Tải lại bảng tin"
              whileTap={{ scale: 0.9 }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-surface-card text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary disabled:opacity-40"
            >
              <RefreshCw
                size={18}
                aria-hidden="true"
                className={dangTai ? "animate-spin" : ""}
              />
            </motion.button>
          </div>
        </section>

        {/* Khung tạo bài viết nhanh */}
        <section className="border-y border-border-subtle bg-surface-subtle/35 px-4 py-4 sm:px-5 sm:py-5">
          <div className="flex items-center gap-3">
            <Avatar
              src={nguoiDung?.duongDanAnhDaiDien}
              name={nguoiDung?.hoTen}
            />

            <motion.button
              type="button"
              onClick={function () {
                setMoModalTaoBaiViet(true);
              }}
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.99 }}
              className="min-h-11 flex-1 rounded-full border border-border-subtle bg-surface-card px-4 py-2.5 text-left text-sm text-ink-subtle transition hover:border-border-control hover:text-ink-secondary sm:px-5"
            >
              Bạn đang nghĩ gì?
            </motion.button>
          </div>

          <div className="mt-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-ink-subtle">
              <MessageCircle size={15} aria-hidden="true" />
              <span>Chia sẻ suy nghĩ của bạn với cộng đồng.</span>
            </div>

            <motion.button
              type="button"
              onClick={function () {
                setMoModalTaoBaiViet(true);
              }}
              whileTap={{ scale: 0.95 }}
              className="flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-border-subtle bg-surface-card px-3 py-1.5 text-xs font-semibold text-ink-primary transition hover:bg-surface-hover"
            >
              <Plus size={15} aria-hidden="true" />
              <span>Tạo bài viết</span>
            </motion.button>
          </div>
        </section>

        {/* Thông tin số bài viết */}
        {!dangTai && !thongBaoLoi && (
          <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3.5 sm:px-5">
            <span className="text-sm font-bold text-ink-primary">
              Bài viết mới
            </span>

            <span className="text-xs font-medium tabular-nums text-ink-subtle">
              {tongSoKetQua} bài viết
            </span>
          </div>
        )}

        {/* Lỗi tải bài viết */}
        {thongBaoLoi && (
          <div className="px-4 py-5 sm:px-5">
            <AlertBanner
              variant="error"
              title="Có lỗi xảy ra"
              message={thongBaoLoi}
              onRetry={xuLyTaiLai}
            />
          </div>
        )}

        {/* Skeleton */}
        {dangTai && (
          <div role="status" aria-busy="true" aria-label="Đang tải bảng tin">
            <BaiVietSkeleton />
            <BaiVietSkeleton />
            <BaiVietSkeleton />
          </div>
        )}

        {/* Không có bài viết */}
        {!dangTai && !thongBaoLoi && danhSachBaiViet.length === 0 && (
          <EmptyState
            icon={MessageCircle}
            title="Bảng tin đang trống"
            description="Hiện chưa có bài viết nào từ bạn hoặc những người bạn đang theo dõi. Hãy bắt đầu bằng bài viết đầu tiên."
            action={
              <button
                type="button"
                onClick={function () {
                  setMoModalTaoBaiViet(true);
                }}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-accent-solid px-5 py-2.5 text-sm font-semibold text-on-accent transition hover:bg-accent-hover"
              >
                <Plus size={18} aria-hidden="true" />
                <span>Viết bài đầu tiên</span>
              </button>
            }
          />
        )}

        {/* Danh sách bài viết */}
        {!dangTai && !thongBaoLoi && danhSachBaiViet.length > 0 && (
          <div className="relative">
            <AnimatePresence mode="popLayout">
              {danhSachBaiViet.map(function (baiViet, viTri) {
                return (
                  <motion.div
                    key={baiViet.maBaiViet}
                    layout="position"
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{
                      opacity: 0,
                      scale: 0.98,
                      transition: { duration: 0.2 },
                    }}
                    transition={{
                      duration: 0.4,
                      ease: DUONG_CONG,
                      delay: Math.min(viTri % KICH_THUOC_TRANG, 5) * 0.04,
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
              <button
                type="button"
                onClick={xuLyTaiThem}
                disabled={dangTaiThem}
                className="inline-flex min-h-11 min-w-44 items-center justify-center gap-2 rounded-xl border border-border-control bg-surface-card px-5 py-2.5 text-sm font-semibold text-ink-primary transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {dangTaiThem ? (
                  <>
                    <LoaderCircle
                      size={17}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                    <span>Đang tải...</span>
                  </>
                ) : (
                  "Tải thêm bài viết"
                )}
              </button>

              <p className="mt-3 text-xs tabular-nums text-ink-subtle">
                Đã hiển thị {danhSachBaiViet.length} / {tongSoKetQua} bài viết
              </p>
            </div>
          )}

        {!dangTai &&
          !thongBaoLoi &&
          danhSachBaiViet.length > 0 &&
          trangHienTai >= tongSoTrang && (
            <p className="px-5 py-8 text-center text-xs text-ink-subtle">
              Bạn đã xem hết bài viết trong bảng tin.
            </p>
          )}
      </div>

      <Toast message={thongBao} />

      {moModalTaoBaiViet && (
        <TaoBaiVietModal
          nguoiDung={nguoiDung}
          onDong={function () {
            setMoModalTaoBaiViet(false);
          }}
          onTaoThanhCong={xuLyTaoThanhCong}
        />
      )}
    </>
  );
}

export default BangTin;
