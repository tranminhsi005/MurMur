import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { DropdownMenu } from "radix-ui";
import { AnimatePresence, motion } from "motion/react";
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
import { createBurst } from "../../effects/sampleAnimations";
import { thoiGianTuongDoi } from "../../utils/thoiGian";
import Avatar from "../common/Avatar";
import AlertBanner from "../common/AlertBanner";
import BinhLuanSection from "../binh-luan/BinhLuanSection";
import ChinhSuaBaiVietModal from "./ChinhSuaBaiVietModal";
import ChiaSeModal from "./ChiaSeModal";
import CarouselAnh from "./CarouselAnh";
import XemAnhModal from "./XemAnhModal";

function BaiVietCard({
  baiViet,
  nguoiDung,
  macDinhMoBinhLuan = false,
  maBinhLuanNoiBat = null,
  onCapNhat,
  onXoa,
}) {
  const [daThich, setDaThich] = useState(baiViet.daThich);
  const [soLuotThich, setSoLuotThich] = useState(baiViet.soLuotThich);
  const [soBinhLuan, setSoBinhLuan] = useState(baiViet.soBinhLuan);
  const [soLuotChiaSe, setSoLuotChiaSe] = useState(baiViet.soLuotChiaSe);
  const [daChiaSeLai, setDaChiaSeLai] = useState(baiViet.daChiaSeLai);

  const [dangThich, setDangThich] = useState(false);
  const [dangXoaBaiViet, setDangXoaBaiViet] = useState(false);

  const [moBinhLuan, setMoBinhLuan] = useState(Boolean(macDinhMoBinhLuan));
  const [moSuaBaiViet, setMoSuaBaiViet] = useState(false);
  const [moChiaSe, setMoChiaSe] = useState(false);
  const [anhXemIndex, setAnhXemIndex] = useState(null);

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
  const laChuBaiViet = nguoiDung?.maNguoiDung === nguoiDang.maNguoiDung;

  async function xuLyThich(event) {
    if (dangThich) {
      return;
    }

    const buttonRect = event.currentTarget?.getBoundingClientRect();
    const trangThaiCu = daThich;

    setDangThich(true);
    setThongBaoLoi("");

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

      if (!trangThaiCu && buttonRect) {
        createBurst(
          buttonRect.left + buttonRect.width / 2,
          buttonRect.top + buttonRect.height / 2,
        );
      }
    } catch (error) {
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

  function xuLyCapNhatThanhCong(ketQua) {
    onCapNhat(ketQua);
    setMoSuaBaiViet(false);
  }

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

    if (ketQua.loaiChiaSe === "xoa_chia_se_kem_noi_dung") {
      setSoLuotChiaSe(function (soLuongCu) {
        return Math.max(0, soLuongCu - 1);
      });
    }
  }

  const hoSoUrl = `/ho-so/${encodeURIComponent(nguoiDang.tenDangNhap || "")}`;

  return (
    <article className="relative border-b border-border-subtle bg-surface-card px-4 py-5 transition-colors hover:bg-surface-subtle/35 sm:px-5 sm:py-6">
      <div className="flex items-start gap-3">
        <Link
          to={hoSoUrl}
          className="shrink-0 rounded-full transition-opacity hover:opacity-85"
        >
          <Avatar src={nguoiDang.duongDanAnhDaiDien} name={nguoiDang.hoTen} />
        </Link>

        <div className="min-w-0 flex-1">
          {/* Header bài viết */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              to={hoSoUrl}
              className="truncate text-sm font-bold text-ink-primary underline-offset-4 hover:underline"
            >
              {nguoiDang.hoTen || "Người dùng MurMur"}
            </Link>

            <Link
              to={hoSoUrl}
              className="hidden truncate text-xs text-ink-subtle hover:underline sm:inline"
            >
              @{nguoiDang.tenDangNhap}
            </Link>

            <span className="text-xs text-ink-subtle" aria-hidden="true">
              ·
            </span>

            <Link
              to={`/bai-viet/${baiViet.maBaiViet}`}
              className="shrink-0 text-xs text-ink-subtle underline-offset-4 hover:text-ink-primary hover:underline"
            >
              {thoiGianTuongDoi(baiViet.ngayTao)}
            </Link>

            {/* Menu bài viết (Radix DropdownMenu hỗ trợ keyboard + click ngoài + Esc) */}
            {laChuBaiViet && (
              <div className="ml-auto shrink-0">
                <DropdownMenu.Root modal={false}>
                  <DropdownMenu.Trigger asChild>
                    <button
                      type="button"
                      className="flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary"
                      aria-label="Tùy chọn bài viết"
                    >
                      <MoreHorizontal size={18} aria-hidden="true" />
                    </button>
                  </DropdownMenu.Trigger>

                  <DropdownMenu.Portal>
                    <DropdownMenu.Content
                      align="end"
                      sideOffset={4}
                      className="z-50 w-44 overflow-hidden rounded-xl border border-border-subtle bg-surface-card p-1 text-ink-primary shadow-xl"
                    >
                      <DropdownMenu.Item
                        onSelect={function () {
                          setMoSuaBaiViet(true);
                        }}
                        className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary outline-none transition hover:bg-surface-hover focus:bg-surface-hover"
                      >
                        <Pencil size={15} aria-hidden="true" />
                        <span>Chỉnh sửa</span>
                      </DropdownMenu.Item>

                      <DropdownMenu.Item
                        disabled={dangXoaBaiViet}
                        onSelect={xuLyXoaBaiViet}
                        className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-danger-text outline-none transition hover:bg-danger-bg focus:bg-danger-bg disabled:opacity-50"
                      >
                        <Trash2 size={15} aria-hidden="true" />
                        <span>Xóa bài viết</span>
                      </DropdownMenu.Item>
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
              </div>
            )}
          </div>

          <p className="mt-0.5 truncate text-xs text-ink-subtle sm:hidden">
            @{nguoiDang.tenDangNhap}
          </p>

          {/* Nội dung */}
          {baiViet.noiDung && (
            <p className="mt-2.5 whitespace-pre-wrap break-words text-[15px] leading-7 text-ink-secondary sm:text-sm">
              {baiViet.noiDung}
            </p>
          )}

          {/* Ảnh bài viết */}
          {danhSachAnh.length >= 3 ? (
            <CarouselAnh
              danhSachAnh={danhSachAnh}
              onChonAnh={function (index) {
                setAnhXemIndex(index);
              }}
            />
          ) : danhSachAnh.length === 2 ? (
            <div className="mt-3.5 grid grid-cols-2 gap-2 overflow-hidden rounded-2xl">
              {danhSachAnh.map(function (anh, index) {
                return (
                  <button
                    key={anh.maAnhBaiViet || index}
                    type="button"
                    onClick={function () {
                      setAnhXemIndex(index);
                    }}
                    aria-label={`Xem ảnh ${index + 1} phóng to`}
                    className="aspect-square overflow-hidden rounded-xl border border-border-subtle bg-surface-subtle"
                  >
                    <img
                      src={anh.duongDanAnh}
                      alt={`Ảnh bài viết ${index + 1}`}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-300 hover:scale-[1.03]"
                    />
                  </button>
                );
              })}
            </div>
          ) : danhSachAnh.length === 1 ? (
            <button
              type="button"
              onClick={function () {
                setAnhXemIndex(0);
              }}
              aria-label="Xem ảnh bài viết phóng to"
              className="mt-3.5 block w-full overflow-hidden rounded-2xl border border-border-subtle bg-surface-subtle"
            >
              <img
                src={danhSachAnh[0].duongDanAnh}
                alt="Ảnh bài viết"
                loading="lazy"
                className="max-h-[520px] w-full object-contain transition duration-300 hover:scale-[1.01]"
              />
            </button>
          ) : null}

          {/* Nút tương tác */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle pt-3">
            <IconButton
              type="button"
              disabled={dangThich}
              onClick={xuLyThich}
              aria-pressed={daThich}
              whileTap={{ scale: 0.88 }}
              className={`flex min-h-10 items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                daThich
                  ? "text-like"
                  : "text-ink-muted hover:bg-surface-hover hover:text-like"
              }`}
            >
              {dangThich ? (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Heart
                  size={17}
                  aria-hidden="true"
                  className={daThich ? "animate-pop fill-current text-like" : ""}
                />
              )}

              <span>{daThich ? "Đã thích" : "Thích"}</span>
              <span className="tabular-nums">{soLuotThich}</span>
            </IconButton>

            <button
              type="button"
              onClick={function () {
                setMoBinhLuan(!moBinhLuan);
              }}
              aria-expanded={moBinhLuan}
              className={`flex min-h-10 items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                moBinhLuan
                  ? "bg-surface-hover text-ink-primary"
                  : "text-ink-muted hover:bg-surface-hover hover:text-ink-primary"
              }`}
            >
              <MessageCircle size={17} aria-hidden="true" />
              <span>Bình luận</span>
              <span className="tabular-nums">{soBinhLuan}</span>
            </button>

            <button
              type="button"
              onClick={function () {
                setMoChiaSe(true);
              }}
              aria-pressed={daChiaSeLai}
              className={`flex min-h-10 items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold transition ${
                daChiaSeLai
                  ? "text-success-text"
                  : "text-ink-muted hover:bg-surface-hover hover:text-ink-primary"
              }`}
            >
              <Repeat2 size={17} aria-hidden="true" />
              <span>Chia sẻ</span>
              <span className="tabular-nums">{soLuotChiaSe}</span>
            </button>
          </div>

          {thongBaoLoi && (
            <AlertBanner
              variant="error"
              message={thongBaoLoi}
              className="mt-3 text-xs"
            />
          )}
        </div>
      </div>

      {/* Khu vực bình luận */}
      <AnimatePresence>
        {moBinhLuan && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <BinhLuanSection
              maBaiViet={baiViet.maBaiViet}
              nguoiDung={nguoiDung}
              maBinhLuanNoiBat={maBinhLuanNoiBat}
              onSoBinhLuanThayDoi={function (chenhLech) {
                setSoBinhLuan(function (soLuongCu) {
                  return Math.max(0, soLuongCu + chenhLech);
                });
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Lightbox xem ảnh phóng to */}
      {anhXemIndex !== null && (
        <XemAnhModal
          danhSachAnh={danhSachAnh}
          viTriBanDau={anhXemIndex}
          onDong={function () {
            setAnhXemIndex(null);
          }}
        />
      )}

      {/* Modal sửa bài viết */}
      {moSuaBaiViet && (
        <ChinhSuaBaiVietModal
          baiViet={baiViet}
          onDong={function () {
            setMoSuaBaiViet(false);
          }}
          onCapNhatThanhCong={xuLyCapNhatThanhCong}
        />
      )}

      {/* Modal chia sẻ */}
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
    </article>
  );
}

export default BaiVietCard;
