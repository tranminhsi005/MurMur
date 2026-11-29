import { useState } from "react";
import { createPortal } from "react-dom";

import { X, Save, LoaderCircle } from "lucide-react";

import { capNhatNoiDungBaiViet } from "../../api/baiVietApi";

function ChinhSuaBaiVietModal({ baiViet, onDong, onCapNhatThanhCong }) {
  const [noiDung, setNoiDung] = useState(baiViet.noiDung || "");

  const [dangLuu, setDangLuu] = useState(false);

  const [thongBaoLoi, setThongBaoLoi] = useState("");

  async function xuLyLuu(event) {
    event.preventDefault();

    const noiDungChuan = noiDung.trim();

    if (
      !noiDungChuan &&
      (!baiViet.danhSachAnh || baiViet.danhSachAnh.length === 0)
    ) {
      setThongBaoLoi("Bài viết phải có nội dung hoặc ít nhất một ảnh.");
      return;
    }

    setDangLuu(true);
    setThongBaoLoi("");

    try {
      const ketQua = await capNhatNoiDungBaiViet(
        baiViet.maBaiViet,
        noiDungChuan || null,
      );

      onCapNhatThanhCong(ketQua);
    } catch (error) {
      const duLieuLoi = error.response?.data;

      setThongBaoLoi(
        duLieuLoi?.thong_bao ||
          duLieuLoi?.detail ||
          duLieuLoi?.title ||
          "Không thể cập nhật bài viết.",
      );
    } finally {
      setDangLuu(false);
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 px-3 py-5 backdrop-blur-sm animate-modal-backdrop"
      onMouseDown={function (event) {
        if (event.target === event.currentTarget && !dangLuu) {
          onDong();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl animate-modal-spring"
      >
        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
          <h2 className="font-bold text-neutral-950">Chỉnh sửa bài viết</h2>

          <button
            type="button"
            disabled={dangLuu}
            onClick={onDong}
            className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100"
          >
            <X size={19} />
          </button>
        </div>

        <form onSubmit={xuLyLuu}>
          <div className="p-5">
            <textarea
              value={noiDung}
              onChange={function (event) {
                setNoiDung(event.target.value.slice(0, 500));
              }}
              maxLength={500}
              rows={6}
              placeholder="Nội dung bài viết..."
              className="w-full resize-none rounded-xl border border-neutral-200 p-4 text-sm leading-7 outline-none focus:border-black"
            />

            <div className="mt-2 text-right text-xs text-neutral-400">
              {noiDung.length}/500 ký tự
            </div>

            {baiViet.danhSachAnh?.length > 0 && (
              <div className="mt-4 grid grid-cols-4 gap-2">
                {baiViet.danhSachAnh.map(function (anh) {
                  return (
                    <img
                      key={anh.maAnhBaiViet}
                      src={anh.duongDanAnh}
                      alt="Ảnh bài viết"
                      className="aspect-square w-full rounded-lg object-cover"
                    />
                  );
                })}
              </div>
            )}

            {thongBaoLoi && (
              <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
                {thongBaoLoi}
              </p>
            )}
          </div>

          <div className="border-t border-neutral-100 p-5">
            <button
              type="submit"
              disabled={dangLuu}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-black py-3 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-50"
            >
              {dangLuu ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Đang lưu...
                </>
              ) : (
                <>
                  <Save size={17} />
                  Lưu thay đổi
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

export default ChinhSuaBaiVietModal;
