import { useState } from "react";
import { createPortal } from "react-dom";

import { X, Save, LoaderCircle } from "lucide-react";

import { capNhatHoSo } from "../../api/nguoiDungApi";

function ChinhSuaHoSoModal({ hoSo, onDong, onCapNhatThanhCong }) {
  const [duLieu, setDuLieu] = useState({
    hoTen: hoSo.hoTen || "",
    tieuSu: hoSo.tieuSu || "",
  });

  const [dangLuu, setDangLuu] = useState(false);

  const [thongBaoLoi, setThongBaoLoi] = useState("");

  function xuLyThayDoi(event) {
    const { name, value } = event.target;

    setDuLieu(function (duLieuCu) {
      return {
        ...duLieuCu,
        [name]: value,
      };
    });
  }

  async function xuLyLuu(event) {
    event.preventDefault();

    const hoTen = duLieu.hoTen.trim();
    const tieuSu = duLieu.tieuSu.trim();

    if (!hoTen || hoTen.length > 100) {
      setThongBaoLoi("Họ tên phải có từ 1 đến 100 ký tự.");
      return;
    }

    if (tieuSu.length > 500) {
      setThongBaoLoi("Tiểu sử không được vượt quá 500 ký tự.");
      return;
    }

    setDangLuu(true);
    setThongBaoLoi("");

    try {
      const ketQua = await capNhatHoSo({
        hoTen,
        tieuSu: tieuSu || null,
      });

      onCapNhatThanhCong(ketQua);
    } catch (error) {
      const duLieuLoi = error.response?.data;

      setThongBaoLoi(
        duLieuLoi?.thong_bao ||
          duLieuLoi?.detail ||
          duLieuLoi?.title ||
          "Không thể cập nhật hồ sơ.",
      );
    } finally {
      setDangLuu(false);
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[140] flex items-center justify-center bg-black/50 px-3 py-5 backdrop-blur-sm animate-modal-backdrop"
      onMouseDown={function (event) {
        if (event.target === event.currentTarget && !dangLuu) {
          onDong();
        }
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl animate-modal-spring">
        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
          <h2 className="font-bold text-neutral-950">Chỉnh sửa hồ sơ</h2>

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
          <div className="space-y-5 p-5">
            {/* Họ tên */}

            <div>
              <label className="mb-2 block text-sm font-semibold text-neutral-700">
                Họ và tên
              </label>

              <input
                type="text"
                name="hoTen"
                value={duLieu.hoTen}
                onChange={xuLyThayDoi}
                maxLength={100}
                required
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm outline-none focus:border-black focus:bg-white"
              />

              <p className="mt-1 text-right text-xs text-neutral-400">
                {duLieu.hoTen.length}/100
              </p>
            </div>

            {/* Tiểu sử */}

            <div>
              <label className="mb-2 block text-sm font-semibold text-neutral-700">
                Tiểu sử
              </label>

              <textarea
                name="tieuSu"
                value={duLieu.tieuSu}
                onChange={xuLyThayDoi}
                maxLength={500}
                rows={5}
                placeholder="Giới thiệu một chút về bản thân..."
                className="w-full resize-none rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm leading-6 outline-none focus:border-black focus:bg-white"
              />

              <p className="mt-1 text-right text-xs text-neutral-400">
                {duLieu.tieuSu.length}/500
              </p>
            </div>

            {thongBaoLoi && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-600"
              >
                {thongBaoLoi}
              </div>
            )}
          </div>

          <div className="border-t border-neutral-100 p-5">
            <button
              type="submit"
              disabled={dangLuu}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-black py-3 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:opacity-50"
            >
              {dangLuu ? (
                <>
                  <LoaderCircle size={17} className="animate-spin" />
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

export default ChinhSuaHoSoModal;
