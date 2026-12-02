import { useEffect, useId, useRef, useState } from "react";
import { ImagePlus, LoaderCircle, Send, Trash2 } from "lucide-react";
import { motion } from "motion/react";

import { taoBaiViet } from "../../api/baiVietApi";
import Avatar from "../common/Avatar";
import Modal from "../common/Modal";
import AlertBanner from "../common/AlertBanner";

const SO_ANH_TOI_DA = 5;
const DUNG_LUONG_TOI_DA = 5 * 1024 * 1024;
const SO_KY_TU_TOI_DA = 500;
const CAC_LOAI_ANH_HOP_LE = ["image/jpeg", "image/png", "image/webp"];

function TaoBaiVietModal({ nguoiDung, onDong, onTaoThanhCong }) {
  const formId = useId();
  const [noiDung, setNoiDung] = useState("");
  const [danhSachAnh, setDanhSachAnh] = useState([]);
  const [dangGui, setDangGui] = useState(false);
  const [tienDo, setTienDo] = useState(0);
  const [thongBaoLoi, setThongBaoLoi] = useState("");

  const inputAnhRef = useRef(null);
  const danhSachAnhRef = useRef([]);

  useEffect(
    function () {
      danhSachAnhRef.current = danhSachAnh;
    },
    [danhSachAnh],
  );

  // Thu hồi URL preview khi component bị hủy.
  useEffect(function () {
    return function () {
      danhSachAnhRef.current.forEach(function (anh) {
        URL.revokeObjectURL(anh.previewUrl);
      });
    };
  }, []);

  function layThongBaoLoi(error) {
    const duLieuLoi = error.response?.data;

    return (
      duLieuLoi?.thong_bao ||
      duLieuLoi?.detail ||
      duLieuLoi?.title ||
      "Không thể tạo bài viết. Vui lòng thử lại."
    );
  }

  function xuLyChonAnh(event) {
    const cacFile = Array.from(event.target.files || []);
    setThongBaoLoi("");

    if (danhSachAnh.length + cacFile.length > SO_ANH_TOI_DA) {
      setThongBaoLoi("Mỗi bài viết chỉ được đính kèm tối đa 5 ảnh.");
      event.target.value = "";
      return;
    }

    for (const file of cacFile) {
      if (!CAC_LOAI_ANH_HOP_LE.includes(file.type)) {
        setThongBaoLoi(
          `File "${file.name}" không đúng định dạng JPEG, PNG hoặc WebP.`,
        );
        event.target.value = "";
        return;
      }

      if (file.size <= 0) {
        setThongBaoLoi(`File "${file.name}" không hợp lệ.`);
        event.target.value = "";
        return;
      }

      if (file.size > DUNG_LUONG_TOI_DA) {
        setThongBaoLoi(`Ảnh "${file.name}" vượt quá dung lượng 5 MB.`);
        event.target.value = "";
        return;
      }
    }

    const danhSachMoi = cacFile.map(function (file) {
      return {
        id: crypto.randomUUID(),
        file: file,
        previewUrl: URL.createObjectURL(file),
      };
    });

    setDanhSachAnh(function (danhSachCu) {
      return [...danhSachCu, ...danhSachMoi];
    });

    event.target.value = "";
  }

  function xuLyXoaAnh(id) {
    const anhCanXoa = danhSachAnh.find(function (anh) {
      return anh.id === id;
    });

    if (anhCanXoa) {
      URL.revokeObjectURL(anhCanXoa.previewUrl);
    }

    setDanhSachAnh(function (danhSachCu) {
      return danhSachCu.filter(function (anh) {
        return anh.id !== id;
      });
    });
  }

  async function xuLyTaoBaiViet(event) {
    event.preventDefault();
    setThongBaoLoi("");

    const noiDungChuan = noiDung.trim();

    if (noiDungChuan.length > SO_KY_TU_TOI_DA) {
      setThongBaoLoi("Nội dung bài viết không được vượt quá 500 ký tự.");
      return;
    }

    if (!noiDungChuan && danhSachAnh.length === 0) {
      setThongBaoLoi("Bạn cần nhập nội dung hoặc chọn ít nhất một ảnh.");
      return;
    }

    const formData = new FormData();

    if (noiDungChuan) {
      formData.append("noiDung", noiDungChuan);
    }

    danhSachAnh.forEach(function (anh) {
      formData.append("anh", anh.file);
    });

    setDangGui(true);

    try {
      const ketQua = await taoBaiViet(formData, {
        onUploadProgress: function (progressEvent) {
          if (progressEvent.total) {
            setTienDo(
              Math.round((progressEvent.loaded / progressEvent.total) * 100),
            );
          }
        },
      });

      onTaoThanhCong(ketQua);
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangGui(false);
      setTienDo(0);
    }
  }

  const submitFooter = (
    <button
      type="submit"
      form={formId}
      disabled={dangGui}
      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent-solid py-3 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
    >
      {dangGui ? (
        <>
          <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />
          <span>Đang đăng bài...</span>
        </>
      ) : (
        <>
          <Send size={17} aria-hidden="true" />
          <span>Đăng bài viết</span>
        </>
      )}
    </button>
  );

  return (
    <Modal
      title="Tạo bài viết"
      size="lg"
      locked={dangGui}
      onClose={onDong}
      footer={submitFooter}
    >
      <form id={formId} onSubmit={xuLyTaoBaiViet}>
        {dangGui && (
          <div className="border-b border-border-subtle px-5 py-3">
            <div className="mb-1.5 flex justify-between text-xs font-medium tabular-nums text-ink-muted">
              <span>Đang tải lên...</span>
              <span>{tienDo}%</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-surface-subtle">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${tienDo}%` }}
                className="h-full rounded-full bg-accent-solid"
              />
            </div>
          </div>
        )}

        <div className="space-y-5 p-5">
          {/* Người đăng */}
          <div className="flex items-center gap-3">
            <Avatar
              src={nguoiDung?.duongDanAnhDaiDien}
              name={nguoiDung?.hoTen}
            />

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink-primary">
                {nguoiDung?.hoTen}
              </p>

              <p className="truncate text-xs text-ink-subtle">
                @{nguoiDung?.tenDangNhap}
              </p>
            </div>
          </div>

          {/* Nội dung */}
          <div>
            <label htmlFor={`${formId}-content`} className="sr-only">
              Nội dung bài viết
            </label>
            <textarea
              id={`${formId}-content`}
              autoFocus
              value={noiDung}
              onChange={function (event) {
                setNoiDung(event.target.value.slice(0, SO_KY_TU_TOI_DA));
                setThongBaoLoi("");
              }}
              placeholder="Bạn đang nghĩ gì?"
              rows={5}
              maxLength={SO_KY_TU_TOI_DA}
              className="min-h-36 w-full resize-y rounded-xl border border-transparent bg-transparent text-base leading-7 text-ink-primary outline-none placeholder:text-ink-subtle focus:border-border-subtle focus:bg-surface-subtle/50 focus:p-3"
            />

            <div className="mt-1.5 text-right text-xs tabular-nums text-ink-subtle">
              {noiDung.length}/{SO_KY_TU_TOI_DA}
            </div>
          </div>

          {/* Chọn ảnh */}
          <div className="rounded-xl border border-dashed border-border-control p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <ImagePlus
                  size={19}
                  className="shrink-0 text-ink-muted"
                  aria-hidden="true"
                />

                <div>
                  <p className="text-sm font-semibold text-ink-primary">
                    Thêm hình ảnh
                  </p>

                  <p className="text-xs text-ink-subtle">
                    JPEG, PNG, WebP · Tối đa 5 MB/ảnh
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={function () {
                  inputAnhRef.current?.click();
                }}
                disabled={dangGui || danhSachAnh.length >= SO_ANH_TOI_DA}
                className="min-h-10 rounded-lg border border-border-control bg-surface-card px-3.5 py-2 text-xs font-semibold text-ink-primary transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40"
              >
                Chọn ảnh
              </button>

              <input
                ref={inputAnhRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                hidden
                onChange={xuLyChonAnh}
              />
            </div>

            {danhSachAnh.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {danhSachAnh.map(function (anh) {
                  return (
                    <div
                      key={anh.id}
                      className="group relative overflow-hidden rounded-xl border border-border-subtle bg-surface-subtle"
                    >
                      <img
                        src={anh.previewUrl}
                        alt={anh.file.name}
                        className="aspect-square w-full object-cover"
                      />

                      <button
                        type="button"
                        onClick={function () {
                          xuLyXoaAnh(anh.id);
                        }}
                        disabled={dangGui}
                        className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/75 text-white transition hover:bg-danger-text"
                        aria-label={`Xóa ảnh ${anh.file.name}`}
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>

                      <div className="truncate bg-surface-card px-2 py-1 text-[11px] text-ink-subtle">
                        {anh.file.name}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <p className="mt-3 text-right text-xs tabular-nums text-ink-subtle">
              {danhSachAnh.length}/{SO_ANH_TOI_DA} ảnh
            </p>
          </div>

          {thongBaoLoi && <AlertBanner variant="error" message={thongBaoLoi} />}
        </div>
      </form>
    </Modal>
  );
}

export default TaoBaiVietModal;
