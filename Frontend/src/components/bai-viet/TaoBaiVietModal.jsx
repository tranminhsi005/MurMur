import { useEffect, useRef, useState } from "react";

import { ImagePlus, X, LoaderCircle, Send, Trash2 } from "lucide-react";

import { taoBaiViet } from "../../api/baiVietApi";
import {
  Content as DialogContent,
  Overlay as DialogOverlay,
  Portal as DialogPortal,
  Root as DialogRoot,
} from "@animate-ui/react/primitives/radix-ui/dialog";
import { motion } from "motion/react";

import Avatar from "../common/Avatar";

const SO_ANH_TOI_DA = 5;
const DUNG_LUONG_TOI_DA = 5 * 1024 * 1024;
const SO_KY_TU_TOI_DA = 500;

const CAC_LOAI_ANH_HOP_LE = ["image/jpeg", "image/png", "image/webp"];

function TaoBaiVietModal({ nguoiDung, onDong, onTaoThanhCong }) {
  const [noiDung, setNoiDung] = useState("");

  const [danhSachAnh, setDanhSachAnh] = useState([]);

  const [dangGui, setDangGui] = useState(false);
  const [tienDo, setTienDo] = useState(0);

  const [thongBaoLoi, setThongBaoLoi] = useState("");

  const inputAnhRef = useRef(null);

  const danhSachAnhRef = useRef([]);

  // Lưu danh sách ảnh mới nhất để giải phóng preview khi đóng modal.
  danhSachAnhRef.current = danhSachAnh;

  useEffect(
    function () {
      function xuLyPhimTat(event) {
        if (event.key === "Escape" && !dangGui) {
          onDong();
        }
      }

      window.addEventListener("keydown", xuLyPhimTat);

      return function () {
        window.removeEventListener("keydown", xuLyPhimTat);
      };
    },
    [dangGui, onDong],
  );

  // Thu hồi URL preview khi component bị hủy.
  useEffect(function () {
    return function () {
      danhSachAnhRef.current.forEach(function (anh) {
        URL.revokeObjectURL(anh.previewUrl);
      });
    };
  }, []);

  // Đọc thông báo lỗi từ backend.
  function layThongBaoLoi(error) {
    const duLieuLoi = error.response?.data;

    return (
      duLieuLoi?.thong_bao ||
      duLieuLoi?.detail ||
      duLieuLoi?.title ||
      "Không thể tạo bài viết. Vui lòng thử lại."
    );
  }

  // Chọn ảnh từ máy tính.
  function xuLyChonAnh(event) {
    const cacFile = Array.from(event.target.files || []);

    setThongBaoLoi("");

    if (danhSachAnh.length + cacFile.length > SO_ANH_TOI_DA) {
      setThongBaoLoi("Mỗi bài viết chỉ được đính kèm tối đa 5 ảnh.");

      event.target.value = "";
      return;
    }

    // Kiểm tra toàn bộ file trước khi thêm.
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

    // Cho phép chọn lại cùng một file sau khi xóa.
    event.target.value = "";
  }

  // Xóa ảnh khỏi danh sách đang chọn.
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

  // Đăng bài viết.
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
      // Tên trường phải là "anh" theo BaiVietController.
      formData.append("anh", anh.file);
    });

    setDangGui(true);

    try {
      const ketQua = await taoBaiViet(formData, {
        onUploadProgress: function (event) {
          if (event.total) setTienDo(Math.round((event.loaded / event.total) * 100));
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

  return (
    <DialogRoot open onOpenChange={(open) => !open && !dangGui && onDong()}>
      <DialogPortal>
        <DialogOverlay className="fixed inset-0 z-[100] bg-black/50 px-3 py-5 backdrop-blur-sm animate-modal-backdrop" />
        <DialogContent
          role="dialog"
          aria-labelledby="tieuDeTaoBaiViet"
          className="fixed left-1/2 top-1/2 z-[101] max-h-[90vh] w-[calc(100%-1.5rem)] max-w-xl -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl bg-white shadow-2xl animate-modal-spring"
        >
        {/* Header */}

        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
          <h2
            id="tieuDeTaoBaiViet"
            className="text-lg font-bold text-neutral-950"
          >
            Tạo bài viết
          </h2>

          <button
            type="button"
            onClick={onDong}
            disabled={dangGui}
            className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-black disabled:opacity-40"
            aria-label="Đóng"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={xuLyTaoBaiViet}>
          {dangGui && <div className="px-5 pt-4"><div className="mb-1 flex justify-between text-xs text-neutral-500"><span>Đang tải lên...</span><span>{tienDo}%</span></div><div className="h-2 overflow-hidden rounded-full bg-neutral-100"><motion.div initial={{ width: 0 }} animate={{ width: `${tienDo}%` }} className="h-full rounded-full bg-black" /></div></div>}
          <div className="max-h-[65vh] space-y-5 overflow-y-auto p-5">
            {/* Người đăng */}

            <div className="flex items-center gap-3">
              <Avatar
                src={nguoiDung?.duongDanAnhDaiDien}
                name={nguoiDung?.hoTen}
              />

              <div>
                <p className="text-sm font-bold text-neutral-900">
                  {nguoiDung?.hoTen}
                </p>

                <p className="text-xs text-neutral-500">
                  @{nguoiDung?.tenDangNhap}
                </p>
              </div>
            </div>

            {/* Nội dung */}

            <div>
              <textarea
                value={noiDung}
                onChange={function (event) {
                  setNoiDung(event.target.value.slice(0, SO_KY_TU_TOI_DA));

                  setThongBaoLoi("");
                }}
                placeholder="Bạn đang nghĩ gì?"
                rows={5}
                maxLength={SO_KY_TU_TOI_DA}
                className="min-h-36 w-full resize-none border-0 bg-white text-base leading-7 text-neutral-900 outline-none placeholder:text-neutral-400"
              />

              <div className="flex justify-end text-xs text-neutral-400">
                {noiDung.length}/{SO_KY_TU_TOI_DA}
              </div>
            </div>

            {/* Chọn ảnh */}

            <div className="rounded-xl border border-dashed border-neutral-300 p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <ImagePlus size={19} className="text-neutral-600" />

                  <div>
                    <p className="text-sm font-semibold text-neutral-800">
                      Thêm hình ảnh
                    </p>

                    <p className="text-xs text-neutral-400">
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
                  className="rounded-lg border border-neutral-200 px-3 py-2 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40"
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
                        className="group relative overflow-hidden rounded-xl border border-neutral-200"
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
                          className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-red-600"
                          aria-label="Xóa ảnh"
                        >
                          <Trash2 size={15} />
                        </button>

                        <div className="truncate bg-white px-2 py-1 text-[10px] text-neutral-500">
                          {anh.file.name}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <p className="mt-3 text-right text-xs text-neutral-400">
                {danhSachAnh.length}/{SO_ANH_TOI_DA} ảnh
              </p>
            </div>

            {/* Lỗi */}

            {thongBaoLoi && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
              >
                {thongBaoLoi}
              </div>
            )}
          </div>

          {/* Footer */}

          <div className="border-t border-neutral-100 p-5">
            <button
              type="submit"
              disabled={dangGui}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-black py-3.5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {dangGui ? (
                <>
                  <LoaderCircle size={18} className="animate-spin" />
                  Đang đăng bài...
                </>
              ) : (
                <>
                  <Send size={17} />
                  Đăng bài viết
                </>
              )}
            </button>
          </div>
        </form>
        </DialogContent>
      </DialogPortal>
    </DialogRoot>
  );
}

export default TaoBaiVietModal;
