import { useEffect, useState } from "react";

import { Send, Reply, Pencil, Trash2, X, LoaderCircle } from "lucide-react";

import {
  layDanhSachBinhLuan,
  taoBinhLuan,
  capNhatBinhLuan,
  xoaBinhLuan,
} from "../../api/baiVietApi";

import Avatar from "../common/Avatar";

// Chuyển ngày thành thời gian tương đối.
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

function layThongBaoLoi(error) {
  const duLieuLoi = error.response?.data;

  return (
    duLieuLoi?.thong_bao ||
    duLieuLoi?.detail ||
    duLieuLoi?.title ||
    "Đã xảy ra lỗi. Vui lòng thử lại."
  );
}

function BinhLuanSection({ maBaiViet, nguoiDung, onSoBinhLuanThayDoi }) {
  const [danhSach, setDanhSach] = useState([]);

  const [trang, setTrang] = useState(1);

  const [tongSoTrang, setTongSoTrang] = useState(0);

  const [dangTai, setDangTai] = useState(true);

  const [dangTaiThem, setDangTaiThem] = useState(false);

  const [dangGui, setDangGui] = useState(false);

  // Nội dung bình luận mới.
  const [noiDungMoi, setNoiDungMoi] = useState("");

  // Nếu có ID thì đang trả lời bình luận gốc.
  const [maBinhLuanCha, setMaBinhLuanCha] = useState(null);

  // Chỉnh sửa bình luận.
  const [maBinhLuanDangSua, setMaBinhLuanDangSua] = useState(null);

  const [noiDungDangSua, setNoiDungDangSua] = useState("");

  // Thông báo.
  const [thongBaoLoi, setThongBaoLoi] = useState("");

  const [dangXuLyBinhLuan, setDangXuLyBinhLuan] = useState(false);

  // ==========================================
  // 1. LẤY DANH SÁCH BÌNH LUẬN
  // ==========================================

  useEffect(
    function () {
      let daHuy = false;

      async function taiBinhLuan() {
        setDangTai(true);
        setThongBaoLoi("");

        try {
          const ketQua = await layDanhSachBinhLuan(maBaiViet, 1, 10);

          if (daHuy) {
            return;
          }

          setDanhSach(ketQua.danhSach || []);

          setTrang(ketQua.trang || 1);

          setTongSoTrang(ketQua.tongSoTrang || 0);
        } catch (error) {
          if (!daHuy) {
            setThongBaoLoi(layThongBaoLoi(error));
          }
        } finally {
          if (!daHuy) {
            setDangTai(false);
          }
        }
      }

      taiBinhLuan();

      return function () {
        daHuy = true;
      };
    },
    [maBaiViet],
  );

  // ==========================================
  // 2. GỬI BÌNH LUẬN HOẶC TRẢ LỜI
  // ==========================================

  async function xuLyGuiBinhLuan(event) {
    event.preventDefault();

    const noiDung = noiDungMoi.trim();

    if (!noiDung) {
      setThongBaoLoi("Vui lòng nhập nội dung bình luận.");
      return;
    }

    if (noiDung.length > 1000) {
      setThongBaoLoi("Bình luận không được vượt quá 1000 ký tự.");
      return;
    }

    setDangGui(true);
    setThongBaoLoi("");

    try {
      const ketQua = await taoBinhLuan(maBaiViet, {
        noiDung,
        maBinhLuanCha: maBinhLuanCha,
      });

      if (maBinhLuanCha) {
        // Thêm câu trả lời vào đúng bình luận gốc.
        setDanhSach(function (danhSachCu) {
          return danhSachCu.map(function (binhLuan) {
            if (binhLuan.maBinhLuan !== maBinhLuanCha) {
              return binhLuan;
            }

            return {
              ...binhLuan,

              cacCauTraLoi: [...(binhLuan.cacCauTraLoi || []), ketQua],
            };
          });
        });
      } else {
        // Thêm bình luận gốc vào cuối danh sách.
        setDanhSach(function (danhSachCu) {
          return [...danhSachCu, ketQua];
        });
      }

      onSoBinhLuanThayDoi(1);

      setNoiDungMoi("");
      setMaBinhLuanCha(null);
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangGui(false);
    }
  }

  // ==========================================
  // 3. TẢI THÊM BÌNH LUẬN GỐC
  // ==========================================

  async function xuLyTaiThem() {
    if (dangTaiThem || trang >= tongSoTrang) {
      return;
    }

    setDangTaiThem(true);
    setThongBaoLoi("");

    try {
      const trangTiepTheo = trang + 1;

      const ketQua = await layDanhSachBinhLuan(maBaiViet, trangTiepTheo, 10);

      setDanhSach(function (danhSachCu) {
        return [...danhSachCu, ...(ketQua.danhSach || [])];
      });

      setTrang(ketQua.trang || trangTiepTheo);

      setTongSoTrang(ketQua.tongSoTrang || 0);
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangTaiThem(false);
    }
  }

  // ==========================================
  // 4. BẮT ĐẦU CHỈNH SỬA
  // ==========================================

  function batDauSua(binhLuan) {
    setMaBinhLuanDangSua(binhLuan.maBinhLuan);

    setNoiDungDangSua(binhLuan.noiDung);

    setThongBaoLoi("");
  }

  // ==========================================
  // 5. LƯU CHỈNH SỬA
  // ==========================================

  async function xuLyLuuSua(maBinhLuan) {
    const noiDung = noiDungDangSua.trim();

    if (!noiDung) {
      setThongBaoLoi("Nội dung bình luận không được để trống.");
      return;
    }

    setDangXuLyBinhLuan(true);
    setThongBaoLoi("");

    try {
      const ketQua = await capNhatBinhLuan(maBinhLuan, noiDung);

      function capNhatTrongDanhSach(danhSachCu) {
        return danhSachCu.map(function (binhLuan) {
          // Cập nhật bình luận gốc nhưng giữ nguyên câu trả lời.
          if (binhLuan.maBinhLuan === maBinhLuan) {
            return {
              ...ketQua,
              cacCauTraLoi: binhLuan.cacCauTraLoi || [],
            };
          }

          // Cập nhật câu trả lời bên trong bình luận gốc.
          return {
            ...binhLuan,

            cacCauTraLoi: (binhLuan.cacCauTraLoi || []).map(
              function (cauTraLoi) {
                if (cauTraLoi.maBinhLuan === maBinhLuan) {
                  return ketQua;
                }

                return cauTraLoi;
              },
            ),
          };
        });
      }

      setDanhSach(capNhatTrongDanhSach);

      setMaBinhLuanDangSua(null);
      setNoiDungDangSua("");
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangXuLyBinhLuan(false);
    }
  }

  // ==========================================
  // 6. XÓA BÌNH LUẬN
  // ==========================================

  async function xuLyXoaBinhLuan(binhLuan) {
    const xacNhan = window.confirm("Bạn có chắc chắn muốn xóa bình luận này?");

    if (!xacNhan) {
      return;
    }

    setDangXuLyBinhLuan(true);
    setThongBaoLoi("");

    try {
      await xoaBinhLuan(binhLuan.maBinhLuan);

      function danhDauDaXoa(danhSachCu) {
        return danhSachCu.map(function (item) {
          if (item.maBinhLuan === binhLuan.maBinhLuan) {
            return {
              ...item,
              daXoa: true,
              noiDung: "Bình luận đã bị xóa.",
            };
          }

          return {
            ...item,

            cacCauTraLoi: (item.cacCauTraLoi || []).map(function (cauTraLoi) {
              if (cauTraLoi.maBinhLuan === binhLuan.maBinhLuan) {
                return {
                  ...cauTraLoi,
                  daXoa: true,
                  noiDung: "Bình luận đã bị xóa.",
                };
              }

              return cauTraLoi;
            }),
          };
        });
      }

      setDanhSach(danhDauDaXoa);

      onSoBinhLuanThayDoi(-1);

      if (maBinhLuanCha === binhLuan.maBinhLuan) {
        setMaBinhLuanCha(null);
        setNoiDungMoi("");
      }

      if (maBinhLuanDangSua === binhLuan.maBinhLuan) {
        setMaBinhLuanDangSua(null);
        setNoiDungDangSua("");
      }
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangXuLyBinhLuan(false);
    }
  }

  // ==========================================
  // 7. HIỂN THỊ MỘT BÌNH LUẬN
  // ==========================================

  function renderBinhLuan(binhLuan, laTraLoi = false) {
    const nguoiBinhLuan = binhLuan.nguoiBinhLuan || {};

    const laChuBinhLuan = nguoiDung?.maNguoiDung === nguoiBinhLuan.maNguoiDung;

    const dangSua = maBinhLuanDangSua === binhLuan.maBinhLuan;

    return (
      <div
        key={binhLuan.maBinhLuan}
        className={
          laTraLoi ? "ml-8 mt-4 border-l-2 border-neutral-100 pl-4" : "mt-5"
        }
      >
        <div className="flex items-start gap-3">
          <Avatar
            src={nguoiBinhLuan.duongDanAnhDaiDien}
            name={nguoiBinhLuan.hoTen}
            size={laTraLoi ? "h-8 w-8" : "h-10 w-10"}
          />

          <div className="min-w-0 flex-1">
            {/* Tên và thời gian */}

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-sm font-bold text-neutral-900">
                {nguoiBinhLuan.hoTen || "Người dùng"}
              </span>

              <span className="text-xs text-neutral-400">
                @{nguoiBinhLuan.tenDangNhap}
              </span>

              <span className="text-xs text-neutral-300">·</span>

              <span className="text-xs text-neutral-400">
                {dinhDangThoiGian(binhLuan.ngayTao)}
              </span>
            </div>

            {/* Nội dung */}

            {dangSua ? (
              <div className="mt-2">
                <textarea
                  value={noiDungDangSua}
                  maxLength={1000}
                  onChange={function (event) {
                    setNoiDungDangSua(event.target.value);
                  }}
                  rows={3}
                  className="w-full resize-none rounded-xl border border-neutral-200 p-3 text-sm outline-none focus:border-black"
                />

                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    disabled={dangXuLyBinhLuan}
                    onClick={function () {
                      xuLyLuuSua(binhLuan.maBinhLuan);
                    }}
                    className="rounded-lg bg-black px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                  >
                    Lưu
                  </button>

                  <button
                    type="button"
                    onClick={function () {
                      setMaBinhLuanDangSua(null);
                      setNoiDungDangSua("");
                    }}
                    className="rounded-lg bg-neutral-100 px-3 py-2 text-xs font-semibold text-neutral-700"
                  >
                    Hủy
                  </button>
                </div>
              </div>
            ) : (
              <p
                className={`mt-1 whitespace-pre-wrap break-words text-sm leading-6 ${
                  binhLuan.daXoa
                    ? "italic text-neutral-400"
                    : "text-neutral-700"
                }`}
              >
                {binhLuan.noiDung}
              </p>
            )}

            {/* Các thao tác */}

            {!dangSua && (
              <div className="mt-2 flex flex-wrap items-center gap-4">
                {!laTraLoi && !binhLuan.daXoa && (
                  <button
                    type="button"
                    onClick={function () {
                      setMaBinhLuanCha(binhLuan.maBinhLuan);

                      setThongBaoLoi("");
                    }}
                    className="flex items-center gap-1 text-xs font-semibold text-neutral-500 hover:text-black"
                  >
                    <Reply size={14} />
                    Trả lời
                  </button>
                )}

                {laChuBinhLuan && !binhLuan.daXoa && (
                  <>
                    <button
                      type="button"
                      onClick={function () {
                        batDauSua(binhLuan);
                      }}
                      className="flex items-center gap-1 text-xs font-semibold text-neutral-500 hover:text-black"
                    >
                      <Pencil size={13} />
                      Sửa
                    </button>

                    <button
                      type="button"
                      disabled={dangXuLyBinhLuan}
                      onClick={function () {
                        xuLyXoaBinhLuan(binhLuan);
                      }}
                      className="flex items-center gap-1 text-xs font-semibold text-neutral-500 hover:text-red-600"
                    >
                      <Trash2 size={13} />
                      Xóa
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Các câu trả lời của bình luận gốc */}

        {!laTraLoi &&
          (binhLuan.cacCauTraLoi || []).map(function (cauTraLoi) {
            return renderBinhLuan(cauTraLoi, true);
          })}
      </div>
    );
  }

  // ==========================================
  // 8. GIAO DIỆN
  // ==========================================

  const binhLuanDangTraLoi = maBinhLuanCha
    ? danhSach.find(function (item) {
        return item.maBinhLuan === maBinhLuanCha;
      })
    : null;

  return (
    <section className="border-t border-neutral-100 bg-neutral-50/50 px-5 py-5">
      <h3 className="text-sm font-bold text-neutral-900">Bình luận</h3>

      {/* Danh sách */}

      {dangTai && (
        <div className="py-6 text-center text-sm text-neutral-400">
          <LoaderCircle size={19} className="mx-auto mb-2 animate-spin" />
          Đang tải bình luận...
        </div>
      )}

      {!dangTai && danhSach.length === 0 && (
        <p className="py-6 text-center text-sm text-neutral-400">
          Chưa có bình luận nào. Hãy là người đầu tiên!
        </p>
      )}

      {!dangTai && danhSach.length > 0 && (
        <div>
          {danhSach.map(function (binhLuan) {
            return renderBinhLuan(binhLuan);
          })}
        </div>
      )}

      {/* Tải thêm bình luận gốc */}

      {!dangTai && trang < tongSoTrang && (
        <button
          type="button"
          disabled={dangTaiThem}
          onClick={xuLyTaiThem}
          className="mt-5 text-xs font-semibold text-neutral-500 hover:text-black disabled:opacity-50"
        >
          {dangTaiThem ? "Đang tải..." : "Xem thêm bình luận"}
        </button>
      )}

      {/* Lỗi */}

      {thongBaoLoi && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600"
        >
          {thongBaoLoi}
        </div>
      )}

      {/* Form nhập bình luận */}

      <form onSubmit={xuLyGuiBinhLuan} className="mt-6">
        {maBinhLuanCha && (
          <div className="mb-2 flex items-center justify-between rounded-lg bg-neutral-100 px-3 py-2">
            <span className="text-xs text-neutral-600">
              Đang trả lời bình luận của{" "}
              <strong>{binhLuanDangTraLoi?.nguoiBinhLuan?.hoTen}</strong>
            </span>

            <button
              type="button"
              onClick={function () {
                setMaBinhLuanCha(null);
              }}
              className="text-neutral-500 hover:text-black"
            >
              <X size={15} />
            </button>
          </div>
        )}

        <div className="flex items-start gap-3">
          <Avatar
            src={nguoiDung?.duongDanAnhDaiDien}
            name={nguoiDung?.hoTen}
            size="h-9 w-9"
          />

          <div className="flex-1">
            <textarea
              value={noiDungMoi}
              onChange={function (event) {
                setNoiDungMoi(event.target.value.slice(0, 1000));
              }}
              placeholder={
                maBinhLuanCha ? "Viết câu trả lời..." : "Viết bình luận..."
              }
              rows={2}
              maxLength={1000}
              className="w-full resize-none rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-black"
            />

            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs text-neutral-400">
                {noiDungMoi.length}/1000
              </span>

              <button
                type="submit"
                disabled={dangGui || !noiDungMoi.trim()}
                className="flex items-center gap-2 rounded-lg bg-black px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {dangGui ? (
                  <LoaderCircle size={15} className="animate-spin" />
                ) : (
                  <Send size={14} />
                )}
                Gửi
              </button>
            </div>
          </div>
        </div>
      </form>
    </section>
  );
}

export default BinhLuanSection;
