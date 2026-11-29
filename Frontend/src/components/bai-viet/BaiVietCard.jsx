import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { createBurst } from "../../effects/sampleAnimations";
import { IconButton } from "@animate-ui/react/primitives/buttons/icon";

import {
  Heart,
  MessageCircle,
  Repeat2,
  MoreHorizontal,
  Pencil,
  Trash2,
  LoaderCircle,
} from "lucide-react";

import { thichBaiViet, boThichBaiViet, xoaBaiViet } from "../../api/baiVietApi";

import Avatar from "../common/Avatar";

import BinhLuanSection from "../binh-luan/BinhLuanSection";

import ChinhSuaBaiVietModal from "./ChinhSuaBaiVietModal";

import ChiaSeModal from "./ChiaSeModal";

import CarouselAnh from "./CarouselAnh";

// ==========================================
// HÀM ĐỊNH DẠNG THỜI GIAN
// ==========================================

function dinhDangThoiGian(ngayTao) {
  const thoiDiem = new Date(ngayTao).getTime();

  if (!Number.isFinite(thoiDiem)) {
    return "";
  }

  const chenhLech = Date.now() - thoiDiem;

  const phut = Math.floor(chenhLech / 60000);
  const gio = Math.floor(chenhLech / 3600000);
  const ngay = Math.floor(chenhLech / 86400000);

  if (chenhLech < 60000) {
    return "Vừa xong";
  }

  if (phut < 60) {
    return `${phut} phút trước`;
  }

  if (gio < 24) {
    return `${gio} giờ trước`;
  }

  if (ngay < 7) {
    return `${ngay} ngày trước`;
  }

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(ngayTao));
}

// ==========================================
// COMPONENT BÀI VIẾT
// ==========================================

function BaiVietCard({ baiViet, nguoiDung, onCapNhat, onXoa }) {
  // Trạng thái tương tác.
  const [daThich, setDaThich] = useState(baiViet.daThich);

  const [soLuotThich, setSoLuotThich] = useState(baiViet.soLuotThich);

  const [soBinhLuan, setSoBinhLuan] = useState(baiViet.soBinhLuan);

  const [soLuotChiaSe, setSoLuotChiaSe] = useState(baiViet.soLuotChiaSe);

  const [daChiaSeLai, setDaChiaSeLai] = useState(baiViet.daChiaSeLai);

  // Trạng thái loading.
  const [dangThich, setDangThich] = useState(false);

  const [dangXoaBaiViet, setDangXoaBaiViet] = useState(false);

  // Mở các khu vực.
  const [moBinhLuan, setMoBinhLuan] = useState(false);

  const [moMenu, setMoMenu] = useState(false);

  const [moSuaBaiViet, setMoSuaBaiViet] = useState(false);

  const [moChiaSe, setMoChiaSe] = useState(false);

  // Thông báo lỗi tương tác.
  const [thongBaoLoi, setThongBaoLoi] = useState("");

  // Đồng bộ khi bài viết từ API được cập nhật.
  useEffect(
    function () {
      setDaThich(baiViet.daThich);

      setSoLuotThich(baiViet.soLuotThich);

      setSoBinhLuan(baiViet.soBinhLuan);

      setSoLuotChiaSe(baiViet.soLuotChiaSe);

      setDaChiaSeLai(baiViet.daChiaSeLai);
    },
    [
      baiViet.daThich,
      baiViet.soLuotThich,
      baiViet.soBinhLuan,
      baiViet.soLuotChiaSe,
      baiViet.daChiaSeLai,
    ],
  );

  const nguoiDang = baiViet.nguoiDang || {};

  const danhSachAnh = baiViet.danhSachAnh || [];

  // Chỉ chủ sở hữu mới được sửa hoặc xóa.
  const laChuBaiViet = nguoiDung?.maNguoiDung === nguoiDang.maNguoiDung;

  // ==========================================
  // 1. THÍCH / BỎ THÍCH
  // ==========================================

  async function xuLyThich() {
    if (dangThich) {
      return;
    }

    const trangThaiCu = daThich;

    setDangThich(true);
    setThongBaoLoi("");

    // Cập nhật giao diện trước, gọi API sau.
    setDaThich(!trangThaiCu);

    setSoLuotThich(function (soLuongCu) {
      return Math.max(0, soLuongCu + (trangThaiCu ? -1 : 1));
    });

    try {
      const ketQua = trangThaiCu
        ? await boThichBaiViet(baiViet.maBaiViet)
        : await thichBaiViet(baiViet.maBaiViet);

      setDaThich(ketQua.daThich);

      setSoLuotThich(ketQua.soLuotThich);
      if (!trangThaiCu) {
        const button = document.activeElement;
        const rect = button?.getBoundingClientRect();
        if (rect) createBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
      }
    } catch (error) {
      // Nếu API lỗi, trả giao diện về trạng thái cũ.
      setDaThich(trangThaiCu);

      setSoLuotThich(function (soLuongCu) {
        return Math.max(0, soLuongCu + (trangThaiCu ? 1 : -1));
      });

      const duLieuLoi = error.response?.data;

      setThongBaoLoi(
        duLieuLoi?.thong_bao ||
          duLieuLoi?.detail ||
          "Không thể cập nhật lượt thích.",
      );
    } finally {
      setDangThich(false);
    }
  }

  // ==========================================
  // 2. XÓA BÀI VIẾT
  // ==========================================

  async function xuLyXoaBaiViet() {
    const xacNhan = window.confirm("Bạn có chắc chắn muốn xóa bài viết này?");

    if (!xacNhan) {
      return;
    }

    setDangXoaBaiViet(true);
    setThongBaoLoi("");

    try {
      await xoaBaiViet(baiViet.maBaiViet);

      onXoa(baiViet.maBaiViet);
    } catch (error) {
      const duLieuLoi = error.response?.data;

      setThongBaoLoi(
        duLieuLoi?.thong_bao || duLieuLoi?.detail || "Không thể xóa bài viết.",
      );
    } finally {
      setDangXoaBaiViet(false);
    }
  }

  // ==========================================
  // 3. CẬP NHẬT BÀI VIẾT
  // ==========================================

  function xuLyCapNhatThanhCong(ketQua) {
    onCapNhat(ketQua);

    setMoSuaBaiViet(false);
    setMoMenu(false);
  }

  // ==========================================
  // 4. CẬP NHẬT SỐ LƯỢT CHIA SẺ
  // ==========================================

  function xuLyChiaSeThanhCong(ketQua) {
    if (ketQua.loaiChiaSe === "chia_se_lai") {
      if (!daChiaSeLai) {
        setSoLuotChiaSe(function (soLuongCu) {
          return soLuongCu + 1;
        });

        setDaChiaSeLai(true);
      }
    }

    if (ketQua.loaiChiaSe === "xoa_chia_se_lai") {
      setSoLuotChiaSe(function (soLuongCu) {
        return Math.max(0, soLuongCu - 1);
      });

      setDaChiaSeLai(false);
    }

    if (ketQua.loaiChiaSe === "chia_se_kem_noi_dung") {
      setSoLuotChiaSe(function (soLuongCu) {
        return soLuongCu + 1;
      });
    }
  }

  // ==========================================
  // 5. GIAO DIỆN
  // ==========================================

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      data-reveal="post"
      className="relative border-b border-neutral-100 bg-white px-5 py-6 transition hover:bg-neutral-50/40"
    >
      {/* ================================ */}
      {/* HEADER BÀI VIẾT */}
      {/* ================================ */}

      <div className="flex items-start gap-3">
        <Link
          to={`/ho-so/${encodeURIComponent(nguoiDang.tenDangNhap)}`}
          className="shrink-0 transition-opacity hover:opacity-80"
        >
          <Avatar src={nguoiDang.duongDanAnhDaiDien} name={nguoiDang.hoTen} />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Link
              to={`/ho-so/${encodeURIComponent(nguoiDang.tenDangNhap)}`}
              className="truncate text-sm font-bold text-neutral-950 hover:underline"
            >
              {nguoiDang.hoTen || "Người dùng MurMur"}
            </Link>

            <Link
              to={`/ho-so/${encodeURIComponent(nguoiDang.tenDangNhap)}`}
              className="truncate text-xs text-neutral-400 hover:underline"
            >
              @{nguoiDang.tenDangNhap}
            </Link>

            <span className="text-xs text-neutral-300">·</span>

            <span className="shrink-0 text-xs text-neutral-400">
              {dinhDangThoiGian(baiViet.ngayTao)}
            </span>

            {/* Menu bài viết */}

            {laChuBaiViet && (
              <div className="relative ml-auto shrink-0">
                <button
                  type="button"
                  onClick={function () {
                    setMoMenu(!moMenu);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-neutral-400 transition hover:bg-neutral-100 hover:text-black"
                  aria-label="Tùy chọn bài viết"
                >
                  <MoreHorizontal size={19} />
                </button>

                {moMenu && (
                  <div className="absolute right-0 top-9 z-30 w-44 overflow-hidden rounded-xl border border-neutral-200 bg-white p-1 shadow-xl">
                    <button
                      type="button"
                      onClick={function () {
                        setMoSuaBaiViet(true);
                        setMoMenu(false);
                      }}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-neutral-700 hover:bg-neutral-100"
                    >
                      <Pencil size={16} />
                      Chỉnh sửa
                    </button>

                    <button
                      type="button"
                      disabled={dangXoaBaiViet}
                      onClick={xuLyXoaBaiViet}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 size={16} />
                      Xóa bài viết
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ================================ */}
          {/* NỘI DUNG */}
          {/* ================================ */}

          {baiViet.noiDung && (
            <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-neutral-800">
              {baiViet.noiDung}
            </p>
          )}

          {/* ================================ */}
          {/* ẢNH BÀI VIẾT (CAROUSEL NẾU TỪ 3 ẢNH TRỞ LÊN) */}
          {/* ================================ */}

          {danhSachAnh.length >= 3 ? (
            <CarouselAnh danhSachAnh={danhSachAnh} />
          ) : danhSachAnh.length === 2 ? (
            <div className="mt-4 grid grid-cols-2 gap-2 overflow-hidden rounded-2xl">
              {danhSachAnh.map(function (anh, index) {
                return (
                  <div
                    key={anh.maAnhBaiViet || index}
                    className="aspect-square overflow-hidden rounded-xl bg-neutral-100"
                  >
                    <img
                      src={anh.duongDanAnh}
                      alt={`Ảnh bài viết ${index + 1}`}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 hover:scale-[1.03]"
                    />
                  </div>
                );
              })}
            </div>
          ) : danhSachAnh.length === 1 ? (
            <div className="mt-4 max-h-[520px] overflow-hidden rounded-2xl bg-neutral-100">
              <img
                src={danhSachAnh[0].duongDanAnh}
                alt="Ảnh bài viết"
                loading="lazy"
                className="max-h-[520px] w-full object-contain transition duration-300 hover:scale-[1.01]"
              />
            </div>
          ) : null}

          {/* ================================ */}
          {/* NÚT TƯƠNG TÁC */}
          {/* ================================ */}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
            {/* Thích */}

            <IconButton
              type="button"
              disabled={dangThich}
              onClick={xuLyThich}
              whileTap={{ scale: 0.88 }}
              className={`flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                daThich
                  ? "text-red-500"
                  : "text-neutral-500 hover:bg-neutral-100 hover:text-red-500"
              }`}
            >
              {dangThich ? (
                <LoaderCircle size={18} className="animate-spin" />
              ) : (
                <Heart
                  size={18}
                  className={daThich ? "fill-red-500 text-red-500 animate-pop" : ""}
                />
              )}

              {daThich ? "Đã thích" : "Thích"}

              <span>{soLuotThich}</span>
            </IconButton>

            {/* Bình luận */}

            <button
              type="button"
              onClick={function () {
                setMoBinhLuan(!moBinhLuan);
              }}
              className={`flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold transition ${
                moBinhLuan
                  ? "bg-neutral-100 text-black"
                  : "text-neutral-500 hover:bg-neutral-100 hover:text-black"
              }`}
            >
              <MessageCircle size={18} />
              Bình luận
              <span>{soBinhLuan}</span>
            </button>

            {/* Chia sẻ */}

            <button
              type="button"
              onClick={function () {
                setMoChiaSe(true);
              }}
              className={`flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-semibold transition ${
                daChiaSeLai
                  ? "text-green-700"
                  : "text-neutral-500 hover:bg-neutral-100 hover:text-black"
              }`}
            >
              <Repeat2 size={18} />
              Chia sẻ
              <span>{soLuotChiaSe}</span>
            </button>
          </div>

          {/* Lỗi thao tác */}

          {thongBaoLoi && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600"
            >
              {thongBaoLoi}
            </div>
          )}
        </div>
      </div>

      {/* ================================ */}
      {/* KHU VỰC BÌNH LUẬN */}
      {/* ================================ */}

      <AnimatePresence>
        {moBinhLuan && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <BinhLuanSection
              maBaiViet={baiViet.maBaiViet}
              nguoiDung={nguoiDung}
              onSoBinhLuanThayDoi={function (chenhLech) {
                setSoBinhLuan(function (soLuongCu) {
                  return Math.max(0, soLuongCu + chenhLech);
                });
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* ================================ */}
      {/* MODAL SỬA BÀI VIẾT */}
      {/* ================================ */}

      {moSuaBaiViet && (
        <ChinhSuaBaiVietModal
          baiViet={baiViet}
          onDong={function () {
            setMoSuaBaiViet(false);
          }}
          onCapNhatThanhCong={xuLyCapNhatThanhCong}
        />
      )}

      {/* ================================ */}
      {/* MODAL CHIA SẺ */}
      {/* ================================ */}

      {moChiaSe && (
        <ChiaSeModal
          baiViet={{
            ...baiViet,
            daChiaSeLai: daChiaSeLai,
          }}
          nguoiDung={nguoiDung}
          onDong={function () {
            setMoChiaSe(false);
          }}
          onThanhCong={xuLyChiaSeThanhCong}
        />
      )}
    </motion.article>
  );
}

export default BaiVietCard;
