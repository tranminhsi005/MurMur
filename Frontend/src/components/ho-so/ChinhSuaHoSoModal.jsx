import { useId, useState } from "react";
import { LoaderCircle, Save } from "lucide-react";

import { capNhatHoSo } from "../../api/nguoiDungApi";
import Modal from "../common/Modal";
import AlertBanner from "../common/AlertBanner";

function ChinhSuaHoSoModal({ hoSo, onDong, onCapNhatThanhCong }) {
  const formId = useId();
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

  return (
    <Modal
      title="Chỉnh sửa hồ sơ"
      size="md"
      locked={dangLuu}
      onClose={onDong}
      footer={
        <button
          type="submit"
          form={formId}
          disabled={dangLuu}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent-solid py-3 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:opacity-50"
        >
          {dangLuu ? (
            <>
              <LoaderCircle
                size={17}
                className="animate-spin"
                aria-hidden="true"
              />
              <span>Đang lưu...</span>
            </>
          ) : (
            <>
              <Save size={17} aria-hidden="true" />
              <span>Lưu thay đổi</span>
            </>
          )}
        </button>
      }
    >
      <form id={formId} onSubmit={xuLyLuu} className="space-y-5 p-5">
        <div>
          <label
            htmlFor={`${formId}-fullname`}
            className="mb-2 block text-sm font-semibold text-ink-secondary"
          >
            Họ và tên
          </label>

          <input
            id={`${formId}-fullname`}
            type="text"
            name="hoTen"
            value={duLieu.hoTen}
            onChange={xuLyThayDoi}
            maxLength={100}
            required
            className="min-h-12 w-full rounded-xl border border-border-control bg-surface-subtle px-4 py-3 text-base text-ink-primary outline-none transition focus:border-accent-solid focus:bg-surface-card sm:text-sm"
          />

          <p className="mt-1 text-right text-xs tabular-nums text-ink-subtle">
            {duLieu.hoTen.length}/100
          </p>
        </div>

        <div>
          <label
            htmlFor={`${formId}-bio`}
            className="mb-2 block text-sm font-semibold text-ink-secondary"
          >
            Tiểu sử
          </label>

          <textarea
            id={`${formId}-bio`}
            name="tieuSu"
            value={duLieu.tieuSu}
            onChange={xuLyThayDoi}
            maxLength={500}
            rows={5}
            placeholder="Giới thiệu một chút về bản thân..."
            className="w-full resize-y rounded-xl border border-border-control bg-surface-subtle px-4 py-3 text-base leading-6 text-ink-primary outline-none transition placeholder:text-ink-subtle focus:border-accent-solid focus:bg-surface-card sm:text-sm"
          />

          <p className="mt-1 text-right text-xs tabular-nums text-ink-subtle">
            {duLieu.tieuSu.length}/500
          </p>
        </div>

        {thongBaoLoi && <AlertBanner variant="error" message={thongBaoLoi} />}
      </form>
    </Modal>
  );
}

export default ChinhSuaHoSoModal;
