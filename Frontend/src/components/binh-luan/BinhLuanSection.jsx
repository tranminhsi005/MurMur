import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Send,
  Reply,
  Pencil,
  Trash2,
  X,
  LoaderCircle,
  Smile,
} from "lucide-react";

import {
  layDanhSachBinhLuan,
  taoBinhLuan,
  capNhatBinhLuan,
  xoaBinhLuan,
  capNhatCamXucBinhLuan,
} from "../../api/baiVietApi";
import { thoiGianTuongDoi } from "../../utils/thoiGian";
import { CAC_CAM_XUC, tinhCamXucSauKhiThaCuaToi } from "../../utils/camXuc";
import Avatar from "../common/Avatar";
import AlertBanner from "../common/AlertBanner";

function layThongBaoLoi(error) {
  const duLieuLoi = error.response?.data;

  return (
    duLieuLoi?.thong_bao ||
    duLieuLoi?.detail ||
    duLieuLoi?.title ||
    "Đã xảy ra lỗi. Vui lòng thử lại."
  );
}

function BinhLuanSection({
  maBaiViet,
  nguoiDung,
  maBinhLuanNoiBat = null,
  onSoBinhLuanThayDoi,
}) {
  const inputId = useId();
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

  // Bảng chọn cảm xúc đang mở + bình luận được làm nổi bật từ thông báo.
  const [maMoBangCamXuc, setMaMoBangCamXuc] = useState(null);
  const [maDangNoiBat, setMaDangNoiBat] = useState(null);
  const vungCamXucRef = useRef(null);

  // Thông báo.
  const [thongBaoLoi, setThongBaoLoi] = useState("");
  const [dangXuLyBinhLuan, setDangXuLyBinhLuan] = useState(false);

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

  useEffect(
    function () {
      if (!maMoBangCamXuc) {
        return;
      }

      function xuLyDong(event) {
        if (event.type === "keydown") {
          if (event.key === "Escape") {
            setMaMoBangCamXuc(null);
          }
          return;
        }

        if (
          vungCamXucRef.current &&
          !vungCamXucRef.current.contains(event.target)
        ) {
          setMaMoBangCamXuc(null);
        }
      }

      document.addEventListener("mousedown", xuLyDong);
      document.addEventListener("touchstart", xuLyDong);
      document.addEventListener("keydown", xuLyDong);

      return function () {
        document.removeEventListener("mousedown", xuLyDong);
        document.removeEventListener("touchstart", xuLyDong);
        document.removeEventListener("keydown", xuLyDong);
      };
    },
    [maMoBangCamXuc],
  );

  useEffect(
    function () {
      if (dangTai || !maBinhLuanNoiBat) {
        return;
      }

      const phanTu = document.getElementById(`binh-luan-${maBinhLuanNoiBat}`);

      if (!phanTu) {
        return;
      }

      phanTu.scrollIntoView({ behavior: "smooth", block: "center" });

      const boBat = setTimeout(function () {
        setMaDangNoiBat(maBinhLuanNoiBat);
      }, 0);

      const boTat = setTimeout(function () {
        setMaDangNoiBat(null);
      }, 2200);

      return function () {
        clearTimeout(boBat);
        clearTimeout(boTat);
      };
    },
    [dangTai, maBinhLuanNoiBat],
  );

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

  function batDauSua(binhLuan) {
    setMaBinhLuanDangSua(binhLuan.maBinhLuan);
    setNoiDungDangSua(binhLuan.noiDung);
    setThongBaoLoi("");
  }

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
          if (binhLuan.maBinhLuan === maBinhLuan) {
            return {
              ...ketQua,
              cacCauTraLoi: binhLuan.cacCauTraLoi || [],
            };
          }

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

  function capNhatCamXucTrongDanhSach(maBinhLuan, danhSachCamXuc) {
    setDanhSach(function (danhSachCu) {
      return danhSachCu.map(function (item) {
        if (item.maBinhLuan === maBinhLuan) {
          return { ...item, danhSachCamXuc };
        }

        if (!(item.cacCauTraLoi || []).length) {
          return item;
        }

        return {
          ...item,
          cacCauTraLoi: item.cacCauTraLoi.map(function (cauTraLoi) {
            return cauTraLoi.maBinhLuan === maBinhLuan
              ? { ...cauTraLoi, danhSachCamXuc }
              : cauTraLoi;
          }),
        };
      });
    });
  }

  async function xuLyThaCamXuc(binhLuan, bieuTuong) {
    const maToi = nguoiDung?.maNguoiDung;

    if (binhLuan.daXoa || !maToi) {
      return;
    }

    const danhSachTruoc = binhLuan.danhSachCamXuc || [];
    const danhSachLacQuan = tinhCamXucSauKhiThaCuaToi(
      danhSachTruoc,
      bieuTuong,
      maToi,
    );

    setMaMoBangCamXuc(null);
    setThongBaoLoi("");
    capNhatCamXucTrongDanhSach(binhLuan.maBinhLuan, danhSachLacQuan);

    try {
      const ketQua = await capNhatCamXucBinhLuan(
        binhLuan.maBinhLuan,
        bieuTuong,
      );
      capNhatCamXucTrongDanhSach(
        binhLuan.maBinhLuan,
        ketQua.danhSachCamXuc || [],
      );
    } catch (error) {
      capNhatCamXucTrongDanhSach(binhLuan.maBinhLuan, danhSachTruoc);
      setThongBaoLoi(layThongBaoLoi(error));
    }
  }

  function renderBinhLuan(binhLuan, laTraLoi = false) {
    const nguoiBinhLuan = binhLuan.nguoiBinhLuan || {};
    const laChuBinhLuan = nguoiDung?.maNguoiDung === nguoiBinhLuan.maNguoiDung;
    const dangSua = maBinhLuanDangSua === binhLuan.maBinhLuan;
    const danhSachCamXuc = binhLuan.daXoa ? [] : binhLuan.danhSachCamXuc || [];
    const camXucCuaToi = danhSachCamXuc.find(function (cx) {
      return cx.cuaToi;
    })?.bieuTuong;
    const dangMoBangCamXuc = maMoBangCamXuc === binhLuan.maBinhLuan;
    const dangNoiBat = maDangNoiBat === binhLuan.maBinhLuan;
    const hoSoUrl = nguoiBinhLuan.tenDangNhap
      ? `/ho-so/${encodeURIComponent(nguoiBinhLuan.tenDangNhap)}`
      : null;

    return (
      <div
        key={binhLuan.maBinhLuan}
        id={`binh-luan-${binhLuan.maBinhLuan}`}
        className={`${
          laTraLoi ? "ml-7 mt-4 border-l-2 border-border-subtle pl-4" : "mt-5"
        } rounded-xl transition-shadow duration-300 ${
          dangNoiBat ? "bg-surface-hover/50 p-2 ring-2 ring-accent-solid" : ""
        }`}
      >
        <div className="flex items-start gap-3">
          {hoSoUrl ? (
            <Link to={hoSoUrl} className="shrink-0 rounded-full hover:opacity-85">
              <Avatar
                src={nguoiBinhLuan.duongDanAnhDaiDien}
                name={nguoiBinhLuan.hoTen}
                size={laTraLoi ? "h-8 w-8" : "h-9 w-9"}
              />
            </Link>
          ) : (
            <Avatar
              src={nguoiBinhLuan.duongDanAnhDaiDien}
              name={nguoiBinhLuan.hoTen}
              size={laTraLoi ? "h-8 w-8" : "h-9 w-9"}
            />
          )}

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              {hoSoUrl ? (
                <Link
                  to={hoSoUrl}
                  className="text-sm font-bold text-ink-primary underline-offset-4 hover:underline"
                >
                  {nguoiBinhLuan.hoTen || "Người dùng"}
                </Link>
              ) : (
                <span className="text-sm font-bold text-ink-primary">
                  {nguoiBinhLuan.hoTen || "Người dùng"}
                </span>
              )}

              <span className="text-xs text-ink-subtle">
                @{nguoiBinhLuan.tenDangNhap}
              </span>

              <span className="text-xs text-ink-subtle" aria-hidden="true">
                ·
              </span>

              <span className="text-xs text-ink-subtle">
                {thoiGianTuongDoi(binhLuan.ngayTao)}
              </span>
            </div>

            {dangSua ? (
              <div className="mt-2">
                <label
                  htmlFor={`${inputId}-edit-${binhLuan.maBinhLuan}`}
                  className="sr-only"
                >
                  Chỉnh sửa bình luận
                </label>
                <textarea
                  id={`${inputId}-edit-${binhLuan.maBinhLuan}`}
                  value={noiDungDangSua}
                  maxLength={1000}
                  onChange={function (event) {
                    setNoiDungDangSua(event.target.value);
                  }}
                  rows={3}
                  className="w-full resize-y rounded-xl border border-border-control bg-surface-card p-3 text-base text-ink-primary outline-none focus:border-accent-solid sm:text-sm"
                />

                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    disabled={dangXuLyBinhLuan}
                    onClick={function () {
                      xuLyLuuSua(binhLuan.maBinhLuan);
                    }}
                    className="min-h-9 rounded-lg bg-accent-solid px-3.5 py-1.5 text-xs font-semibold text-on-accent transition hover:bg-accent-hover disabled:opacity-50"
                  >
                    Lưu
                  </button>

                  <button
                    type="button"
                    onClick={function () {
                      setMaBinhLuanDangSua(null);
                      setNoiDungDangSua("");
                    }}
                    className="min-h-9 rounded-lg border border-border-subtle bg-surface-card px-3.5 py-1.5 text-xs font-semibold text-ink-secondary transition hover:bg-surface-hover"
                  >
                    Hủy
                  </button>
                </div>
              </div>
            ) : (
              <p
                className={`mt-1 whitespace-pre-wrap break-words text-sm leading-6 ${
                  binhLuan.daXoa
                    ? "italic text-ink-subtle"
                    : "text-ink-secondary"
                }`}
              >
                {binhLuan.noiDung}
              </p>
            )}

            {!dangSua && !binhLuan.daXoa && danhSachCamXuc.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {danhSachCamXuc.map(function (cx) {
                  return (
                    <button
                      key={cx.bieuTuong}
                      type="button"
                      onClick={function () {
                        xuLyThaCamXuc(binhLuan, cx.bieuTuong);
                      }}
                      title={
                        cx.cuaToi
                          ? "Bấm để gỡ cảm xúc"
                          : "Bấm để thả cùng cảm xúc"
                      }
                      aria-pressed={cx.cuaToi}
                      className={`inline-flex items-center gap-1 rounded-full border bg-surface-card px-2 py-0.5 text-xs transition ${
                        cx.cuaToi
                          ? "border-accent-solid font-bold text-ink-primary"
                          : "border-border-subtle text-ink-secondary hover:border-border-control"
                      }`}
                    >
                      <span>{cx.bieuTuong}</span>
                      <span className="tabular-nums">{cx.soLuong}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {!dangSua && (
              <div className="mt-2 flex flex-wrap items-center gap-2.5">
                {!binhLuan.daXoa && (
                  <div
                    ref={dangMoBangCamXuc ? vungCamXucRef : undefined}
                    className="relative"
                  >
                    <button
                      type="button"
                      onClick={function () {
                        setMaMoBangCamXuc(function (cu) {
                          return cu === binhLuan.maBinhLuan
                            ? null
                            : binhLuan.maBinhLuan;
                        });
                      }}
                      aria-expanded={dangMoBangCamXuc}
                      className={`inline-flex min-h-8 items-center gap-1 rounded-md px-1.5 text-xs font-semibold transition ${
                        camXucCuaToi
                          ? "bg-surface-hover text-ink-primary"
                          : "text-ink-muted hover:bg-surface-hover hover:text-ink-primary"
                      }`}
                    >
                      {camXucCuaToi ? (
                        <span className="text-sm leading-none">
                          {camXucCuaToi}
                        </span>
                      ) : (
                        <Smile size={13} aria-hidden="true" />
                      )}
                      <span>{camXucCuaToi ? "Đã thả" : "Cảm xúc"}</span>
                    </button>

                    {dangMoBangCamXuc && (
                      <div className="absolute bottom-full left-0 z-30 mb-1.5 flex gap-0.5 rounded-full border border-border-subtle bg-surface-card px-2 py-1 shadow-lg">
                        {CAC_CAM_XUC.map(function (bieuTuong) {
                          const dangDung = camXucCuaToi === bieuTuong;

                          return (
                            <button
                              key={bieuTuong}
                              type="button"
                              onClick={function () {
                                xuLyThaCamXuc(binhLuan, bieuTuong);
                              }}
                              aria-label={`Thả cảm xúc ${bieuTuong}`}
                              aria-pressed={dangDung}
                              className={`flex h-8 w-8 items-center justify-center rounded-full text-lg transition hover:scale-110 ${
                                dangDung
                                  ? "bg-surface-hover"
                                  : "hover:bg-surface-subtle"
                              }`}
                            >
                              {bieuTuong}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {!laTraLoi && !binhLuan.daXoa && (
                  <button
                    type="button"
                    onClick={function () {
                      setMaBinhLuanCha(binhLuan.maBinhLuan);
                      setThongBaoLoi("");
                    }}
                    className="inline-flex min-h-8 items-center gap-1 rounded-md px-1.5 text-xs font-semibold text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary"
                  >
                    <Reply size={13} aria-hidden="true" />
                    <span>Trả lời</span>
                  </button>
                )}

                {laChuBinhLuan && !binhLuan.daXoa && (
                  <>
                    <button
                      type="button"
                      onClick={function () {
                        batDauSua(binhLuan);
                      }}
                      className="inline-flex min-h-8 items-center gap-1 rounded-md px-1.5 text-xs font-semibold text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary"
                    >
                      <Pencil size={13} aria-hidden="true" />
                      <span>Sửa</span>
                    </button>

                    <button
                      type="button"
                      disabled={dangXuLyBinhLuan}
                      onClick={function () {
                        xuLyXoaBinhLuan(binhLuan);
                      }}
                      className="inline-flex min-h-8 items-center gap-1 rounded-md px-1.5 text-xs font-semibold text-ink-muted transition hover:bg-danger-bg hover:text-danger-text"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      <span>Xóa</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>

        {!laTraLoi &&
          (binhLuan.cacCauTraLoi || []).map(function (cauTraLoi) {
            return renderBinhLuan(cauTraLoi, true);
          })}
      </div>
    );
  }

  const binhLuanDangTraLoi = maBinhLuanCha
    ? danhSach.find(function (item) {
        return item.maBinhLuan === maBinhLuanCha;
      })
    : null;

  return (
    <section className="mt-4 rounded-2xl border border-border-subtle bg-surface-subtle/60 px-4 py-4 sm:px-5 sm:py-5">
      <h3 className="text-sm font-bold text-ink-primary">Bình luận</h3>

      {dangTai && (
        <div
          role="status"
          className="py-6 text-center text-sm text-ink-muted"
        >
          <LoaderCircle
            size={19}
            className="mx-auto mb-2 animate-spin"
            aria-hidden="true"
          />
          Đang tải bình luận...
        </div>
      )}

      {!dangTai && danhSach.length === 0 && (
        <p className="py-6 text-center text-sm text-ink-muted">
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

      {!dangTai && trang < tongSoTrang && (
        <button
          type="button"
          disabled={dangTaiThem}
          onClick={xuLyTaiThem}
          className="mt-4 min-h-9 rounded-lg px-2 text-xs font-semibold text-ink-muted transition hover:text-ink-primary disabled:opacity-50"
        >
          {dangTaiThem ? "Đang tải..." : "Xem thêm bình luận"}
        </button>
      )}

      {thongBaoLoi && (
        <AlertBanner
          variant="error"
          message={thongBaoLoi}
          className="mt-4"
        />
      )}

      {/* Form nhập bình luận */}
      <form onSubmit={xuLyGuiBinhLuan} className="mt-5">
        {maBinhLuanCha && (
          <div className="mb-2.5 flex items-center justify-between rounded-xl border border-border-subtle bg-surface-card px-3 py-2">
            <span className="text-xs text-ink-muted">
              Đang trả lời bình luận của{" "}
              <strong className="text-ink-primary">
                {binhLuanDangTraLoi?.nguoiBinhLuan?.hoTen}
              </strong>
            </span>

            <button
              type="button"
              onClick={function () {
                setMaBinhLuanCha(null);
              }}
              aria-label="Hủy trả lời bình luận"
              className="flex h-7 w-7 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary"
            >
              <X size={15} aria-hidden="true" />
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
            <label htmlFor={`${inputId}-new-comment`} className="sr-only">
              {maBinhLuanCha ? "Viết câu trả lời" : "Viết bình luận"}
            </label>
            <textarea
              id={`${inputId}-new-comment`}
              value={noiDungMoi}
              onChange={function (event) {
                setNoiDungMoi(event.target.value.slice(0, 1000));
              }}
              placeholder={
                maBinhLuanCha ? "Viết câu trả lời..." : "Viết bình luận..."
              }
              rows={2}
              maxLength={1000}
              className="w-full resize-y rounded-xl border border-border-control bg-surface-card px-3.5 py-2.5 text-base text-ink-primary outline-none transition placeholder:text-ink-subtle focus:border-accent-solid sm:text-sm"
            />

            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs tabular-nums text-ink-subtle">
                {noiDungMoi.length}/1000
              </span>

              <button
                type="submit"
                disabled={dangGui || !noiDungMoi.trim()}
                className="flex min-h-9 items-center gap-2 rounded-lg bg-accent-solid px-4 py-2 text-xs font-semibold text-on-accent transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {dangGui ? (
                  <LoaderCircle
                    size={15}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <Send size={14} aria-hidden="true" />
                )}
                <span>Gửi</span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </section>
  );
}

export default BinhLuanSection;
