import { useId, useState } from "react";
import { LoaderCircle, Save } from "lucide-react";

import { capNhatNoiDungBaiViet } from "../../api/baiVietApi";
import Modal from "../common/Modal";
import AlertBanner from "../common/AlertBanner";

function ChinhSuaBaiVietModal({ baiViet, onDong, onCapNhatThanhCong }) {
  const formId = useId();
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

  return (
    <Modal
      title="Chỉnh sửa bài viết"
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
                size={18}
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
      <form id={formId} onSubmit={xuLyLuu} className="space-y-4 p-5">
        <div>
          <label
            htmlFor={`${formId}-edit-content`}
            className="mb-2 block text-sm font-semibold text-ink-secondary"
          >
            Nội dung bài viết
          </label>
          <textarea
            id={`${formId}-edit-content`}
            autoFocus
            value={noiDung}
            onChange={function (event) {
              setNoiDung(event.target.value.slice(0, 500));
              setThongBaoLoi("");
            }}
            maxLength={500}
            rows={6}
            placeholder="Nội dung bài viết..."
            className="w-full resize-y rounded-xl border border-border-control bg-surface-subtle p-4 text-base leading-7 text-ink-primary outline-none transition placeholder:text-ink-subtle focus:border-accent-solid focus:bg-surface-card sm:text-sm"
          />

          <div className="mt-2 text-right text-xs tabular-nums text-ink-subtle">
            {noiDung.length}/500 ký tự
          </div>
        </div>

        {baiViet.danhSachAnh?.length > 0 && (
          <div className="grid grid-cols-4 gap-2">
            {baiViet.danhSachAnh.map(function (anh) {
              return (
                <img
                  key={anh.maAnhBaiViet}
                  src={anh.duongDanAnh}
                  alt="Ảnh đính kèm bài viết"
                  className="aspect-square w-full rounded-lg border border-border-subtle object-cover"
                />
              );
            })}
          </div>
        )}

        {thongBaoLoi && <AlertBanner variant="error" message={thongBaoLoi} />}
      </form>
    </Modal>
  );
}

export default ChinhSuaBaiVietModal;
