import { useState } from "react";
import { createPortal } from "react-dom";

import { X, Repeat2, Quote, LoaderCircle } from "lucide-react";

import { taoChiaSe, layDanhSachChiaSe, xoaChiaSe } from "../../api/baiVietApi";

import Avatar from "../common/Avatar";

function ChiaSeModal({ baiViet, nguoiDung, onDong, onThanhCong }) {
  const [noiDungKemTheo, setNoiDungKemTheo] = useState("");

  const [dangXuLy, setDangXuLy] = useState(false);

  const [thongBaoLoi, setThongBaoLoi] = useState("");

  const [thongBaoThanhCong, setThongBaoThanhCong] = useState("");

  function layLoi(error) {
    const duLieuLoi = error.response?.data;

    return (
      duLieuLoi?.thong_bao ||
      duLieuLoi?.detail ||
      duLieuLoi?.title ||
      "Không thể thực hiện chia sẻ."
    );
  }

  // Tìm lượt repost của người đang đăng nhập.
  // Backend chưa trả ma_luot_chia_se hiện tại
  // trong BaiVietResponseDTO nên cần truy vấn danh sách.
  async function timLuotRepostCuaToi() {
    let trang = 1;
    let tongSoTrang = 1;

    while (trang <= tongSoTrang) {
      const ketQua = await layDanhSachChiaSe(baiViet.maBaiViet, trang, 30);

      const danhSach = ketQua.danhSach || [];

      const luotChiaSe = danhSach.find(function (item) {
        return (
          item.loaiChiaSe === "chia_se_lai" &&
          item.nguoiChiaSe?.maNguoiDung === nguoiDung.maNguoiDung
        );
      });

      if (luotChiaSe) {
        return luotChiaSe;
      }

      tongSoTrang = ketQua.tongSoTrang || 0;

      trang++;
    }

    return null;
  }

  // Repost hoặc bỏ repost.
  async function xuLyChiaSeLai() {
    setDangXuLy(true);
    setThongBaoLoi("");
    setThongBaoThanhCong("");

    try {
      if (baiViet.daChiaSeLai) {
        // Tìm mã lượt chia sẻ hiện tại.
        const luotChiaSe = await timLuotRepostCuaToi();

        if (!luotChiaSe) {
          throw new Error("Không tìm thấy lượt chia sẻ của bạn.");
        }

        await xoaChiaSe(luotChiaSe.maLuotChiaSe);

        setThongBaoThanhCong("Đã bỏ chia sẻ lại bài viết.");

        onThanhCong({
          loaiChiaSe: "xoa_chia_se_lai",
        });
      } else {
        await taoChiaSe(baiViet.maBaiViet, {
          loaiChiaSe: "chia_se_lai",
          noiDungKemTheo: null,
        });

        setThongBaoThanhCong("Đã chia sẻ lại bài viết.");

        onThanhCong({
          loaiChiaSe: "chia_se_lai",
        });
      }
    } catch (error) {
      setThongBaoLoi(error.response ? layLoi(error) : error.message);
    } finally {
      setDangXuLy(false);
    }
  }

  // Trích dẫn bài viết.
  async function xuLyTrichDan(event) {
    event.preventDefault();

    const noiDung = noiDungKemTheo.trim();

    if (!noiDung) {
      setThongBaoLoi("Vui lòng nhập nội dung trước khi trích dẫn.");

      return;
    }

    if (noiDung.length > 500) {
      setThongBaoLoi("Nội dung trích dẫn không được vượt quá 500 ký tự.");

      return;
    }

    setDangXuLy(true);
    setThongBaoLoi("");

    try {
      await taoChiaSe(baiViet.maBaiViet, {
        loaiChiaSe: "chia_se_kem_noi_dung",
        noiDungKemTheo: noiDung,
      });

      setThongBaoThanhCong("Đã tạo lượt trích dẫn.");

      onThanhCong({
        loaiChiaSe: "chia_se_kem_noi_dung",
      });
    } catch (error) {
      setThongBaoLoi(layLoi(error));
    } finally {
      setDangXuLy(false);
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 px-3 py-5 backdrop-blur-sm animate-modal-backdrop"
      onMouseDown={function (event) {
        if (event.target === event.currentTarget && !dangXuLy) {
          onDong();
        }
      }}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-2xl animate-modal-spring">
        {/* Header */}

        <div className="sticky top-0 flex items-center justify-between border-b border-neutral-100 bg-white px-5 py-4">
          <h2 className="font-bold text-neutral-950">Chia sẻ bài viết</h2>

          <button
            type="button"
            onClick={onDong}
            disabled={dangXuLy}
            className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100"
          >
            <X size={19} />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* Người dùng */}

          <div className="flex items-center gap-3">
            <Avatar src={nguoiDung.duongDanAnhDaiDien} name={nguoiDung.hoTen} />

            <div>
              <p className="text-sm font-bold text-neutral-900">
                {nguoiDung.hoTen}
              </p>

              <p className="text-xs text-neutral-500">
                @{nguoiDung.tenDangNhap}
              </p>
            </div>
          </div>

          {/* Repost */}

          <div className="rounded-xl border border-neutral-200 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-100">
                <Repeat2 size={20} />
              </div>

              <div className="flex-1">
                <h3 className="text-sm font-bold text-neutral-900">
                  Chia sẻ lại
                </h3>

                <p className="mt-1 text-xs leading-5 text-neutral-500">
                  Chia sẻ trực tiếp bài viết này đến những người theo dõi bạn.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={dangXuLy}
              onClick={xuLyChiaSeLai}
              className={`mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition disabled:opacity-50 ${
                baiViet.daChiaSeLai
                  ? "border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100"
                  : "bg-black text-white hover:bg-neutral-800"
              }`}
            >
              {dangXuLy ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Repeat2 size={17} />
              )}

              {baiViet.daChiaSeLai ? "Bỏ chia sẻ lại" : "Chia sẻ lại ngay"}
            </button>
          </div>

          {/* Quote */}

          <form
            onSubmit={xuLyTrichDan}
            className="rounded-xl border border-neutral-200 p-4"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-100">
                <Quote size={20} />
              </div>

              <div>
                <h3 className="text-sm font-bold text-neutral-900">
                  Trích dẫn bài viết
                </h3>

                <p className="mt-1 text-xs leading-5 text-neutral-500">
                  Thêm suy nghĩ của bạn trước khi trích dẫn bài viết gốc.
                </p>
              </div>
            </div>

            <textarea
              value={noiDungKemTheo}
              onChange={function (event) {
                setNoiDungKemTheo(event.target.value.slice(0, 500));

                setThongBaoLoi("");
              }}
              maxLength={500}
              rows={4}
              placeholder="Bạn nghĩ gì về bài viết này?"
              className="mt-4 w-full resize-none rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-sm leading-6 outline-none focus:border-black"
            />

            <div className="mt-2 text-right text-xs text-neutral-400">
              {noiDungKemTheo.length}/500
            </div>

            <button
              type="submit"
              disabled={dangXuLy || !noiDungKemTheo.trim()}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-black px-4 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {dangXuLy ? (
                <LoaderCircle size={17} className="animate-spin" />
              ) : (
                <Quote size={17} />
              )}
              Đăng trích dẫn
            </button>
          </form>

          {/* Thông báo */}

          {thongBaoLoi && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600"
            >
              {thongBaoLoi}
            </div>
          )}

          {thongBaoThanhCong && (
            <div className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700">
              {thongBaoThanhCong}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default ChiaSeModal;
