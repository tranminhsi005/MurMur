import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { motion } from "motion/react";
import {
  CalendarDays,
  Camera,
  Pencil,
  Trash2,
  LoaderCircle,
  FileText,
  MessageCircle,
  Heart,
} from "lucide-react";

import { useAuth } from "../contexts/AuthContext";
import {
  layHoSoTheoTenDangNhap,
  capNhatAnhDaiDien,
  capNhatAnhBia,
  xoaAnhDaiDien,
  xoaAnhBia,
} from "../api/nguoiDungApi";
import { layBaiVietTheoNguoiDung, layBaiVietDaThich } from "../api/baiVietApi";

import Avatar from "../components/common/Avatar";
import AlertBanner from "../components/common/AlertBanner";
import EmptyState from "../components/common/EmptyState";
import Toast from "../components/common/Toast";
import BaiVietCard from "../components/bai-viet/BaiVietCard";
import XemAnhModal from "../components/bai-viet/XemAnhModal";
import NutTheoDoi from "../components/nguoi-dung/NutTheoDoi";
import DanhSachTheoDoiModal from "../components/nguoi-dung/DanhSachTheoDoiModal";
import ChinhSuaHoSoModal from "../components/ho-so/ChinhSuaHoSoModal";

const KICH_THUOC_TRANG = 10;
const KICH_THUOC_ANH_TOI_DA = 5 * 1024 * 1024;
const CAC_LOAI_ANH_HOP_LE = ["image/jpeg", "image/png", "image/webp"];

function layThongBaoLoi(error) {
  const duLieuLoi = error.response?.data;

  return (
    duLieuLoi?.thong_bao ||
    duLieuLoi?.detail ||
    duLieuLoi?.title ||
    error.message ||
    "Đã xảy ra lỗi. Vui lòng thử lại."
  );
}

function dinhDangNgay(ngay) {
  if (!ngay) {
    return "";
  }

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(new Date(ngay));
}

// Hiệu ứng đếm số tăng dần (tôn trọng prefers-reduced-motion).
function DemSo({ soLuong }) {
  const [so, setSo] = useState(0);

  useEffect(
    function () {
      const dich = Number(soLuong) || 0;
      const giamChuyenDong = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)",
      ).matches;
      const t0 = performance.now();
      const thoiLuong = giamChuyenDong ? 0 : 900;
      let idFrame;

      function khungHinh(now) {
        const tienDo =
          thoiLuong === 0 ? 1 : Math.min(1, (now - t0) / thoiLuong);
        const giaTri = Math.round(dich * (1 - Math.pow(1 - tienDo, 4)));
        setSo(giaTri);
        if (tienDo < 1) {
          idFrame = requestAnimationFrame(khungHinh);
        }
      }

      idFrame = requestAnimationFrame(khungHinh);
      return function () {
        cancelAnimationFrame(idFrame);
      };
    },
    [soLuong],
  );

  return <>{so.toLocaleString("vi-VN")}</>;
}

// Skeleton hồ sơ.
function HoSoSkeleton() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Đang tải hồ sơ"
      className="animate-pulse"
    >
      <div className="h-44 bg-surface-subtle md:h-60" />

      <div className="px-4 sm:px-5">
        <div className="-mt-14 h-28 w-28 rounded-full border-4 border-surface-card bg-surface-subtle" />

        <div className="mt-5 h-5 w-40 rounded bg-surface-subtle" />
        <div className="mt-3 h-3 w-28 rounded bg-surface-subtle" />
        <div className="mt-5 h-3 w-full rounded bg-surface-subtle" />
        <div className="mt-2 h-3 w-2/3 rounded bg-surface-subtle" />
      </div>
    </div>
  );
}

function HoSo() {
  const { tenDangNhap } = useParams();
  const navigate = useNavigate();
  const { nguoiDung, capNhatThongTinNguoiDung } = useAuth();

  const [hoSo, setHoSo] = useState(null);
  const [danhSachBaiViet, setDanhSachBaiViet] = useState([]);
  const [trangHienTai, setTrangHienTai] = useState(1);
  const [tongSoTrang, setTongSoTrang] = useState(0);
  const [tongSoBaiViet, setTongSoBaiViet] = useState(0);

  // Tab "Đã thích" (chỉ có ở hồ sơ của mình).
  const [tabHienTai, setTabHienTai] = useState("bai-viet");
  const [danhSachDaThich, setDanhSachDaThich] = useState([]);
  const [trangDaThich, setTrangDaThich] = useState(1);
  const [tongTrangDaThich, setTongTrangDaThich] = useState(0);
  const [tongDaThich, setTongDaThich] = useState(0);
  const [daTaiDaThich, setDaTaiDaThich] = useState(false);
  const [dangTaiDaThich, setDangTaiDaThich] = useState(false);
  const [dangTaiThemDaThich, setDangTaiThemDaThich] = useState(false);

  const [dangTai, setDangTai] = useState(true);
  const [dangTaiThem, setDangTaiThem] = useState(false);
  const [dangTaiAvatar, setDangTaiAvatar] = useState(false);
  const [dangTaiAnhBia, setDangTaiAnhBia] = useState(false);
  const [dangXoaAnh, setDangXoaAnh] = useState(false);
  const [thongBaoLoi, setThongBaoLoi] = useState("");
  const [thongBao, setThongBao] = useState("");

  const [moSuaHoSo, setMoSuaHoSo] = useState(false);
  const [loaiDanhSach, setLoaiDanhSach] = useState(null);
  const [anhPhongTo, setAnhPhongTo] = useState(null);

  const inputAvatarRef = useRef(null);
  const inputAnhBiaRef = useRef(null);

  useEffect(
    function () {
      const boDieuKhien = new AbortController();

      async function taiDuLieu() {
        setDangTai(true);
        setThongBaoLoi("");
        setHoSo(null);
        setDanhSachBaiViet([]);
        setTabHienTai("bai-viet");
        setDanhSachDaThich([]);
        setTongDaThich(0);
        setDaTaiDaThich(false);

        try {
          const [duLieuHoSo, duLieuBaiViet] = await Promise.all([
            layHoSoTheoTenDangNhap(tenDangNhap),
            layBaiVietTheoNguoiDung(
              tenDangNhap,
              1,
              KICH_THUOC_TRANG,
              boDieuKhien.signal,
            ),
          ]);

          if (boDieuKhien.signal.aborted) {
            return;
          }

          setHoSo(duLieuHoSo);
          setDanhSachBaiViet(duLieuBaiViet.danhSach || []);
          setTrangHienTai(duLieuBaiViet.trang || 1);
          setTongSoTrang(duLieuBaiViet.tongSoTrang || 0);
          setTongSoBaiViet(duLieuBaiViet.tongSoKetQua || 0);
        } catch (error) {
          if (boDieuKhien.signal.aborted) {
            return;
          }

          setThongBaoLoi(layThongBaoLoi(error));
        } finally {
          if (!boDieuKhien.signal.aborted) {
            setDangTai(false);
          }
        }
      }

      taiDuLieu();

      return function () {
        boDieuKhien.abort();
      };
    },
    [tenDangNhap],
  );

  function capNhatHoSoGiaoDien(duLieuMoi) {
    setHoSo(duLieuMoi);

    if (duLieuMoi.laTaiKhoanCuaToi) {
      capNhatThongTinNguoiDung(duLieuMoi);
    }
  }

  function xuLyCapNhatHoSoThanhCong(duLieuMoi) {
    capNhatHoSoGiaoDien(duLieuMoi);
    setMoSuaHoSo(false);
    setThongBao("Cập nhật hồ sơ thành công.");
  }

  function kiemTraFileAnh(file) {
    if (!file) {
      return "Vui lòng chọn hình ảnh.";
    }

    if (!CAC_LOAI_ANH_HOP_LE.includes(file.type)) {
      return "Chỉ chấp nhận ảnh JPEG, PNG hoặc WebP.";
    }

    if (file.size <= 0) {
      return "File ảnh không hợp lệ.";
    }

    if (file.size > KICH_THUOC_ANH_TOI_DA) {
      return "Dung lượng ảnh tối đa là 5 MB.";
    }

    return "";
  }

  async function xuLyUploadAnh(event, loaiAnh) {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    const loi = kiemTraFileAnh(file);

    if (loi) {
      setThongBaoLoi(loi);
      return;
    }

    setThongBaoLoi("");

    const formData = new FormData();
    formData.append("tep", file);

    const laAvatar = loaiAnh === "avatar";

    if (laAvatar) {
      setDangTaiAvatar(true);
    } else {
      setDangTaiAnhBia(true);
    }

    try {
      const ketQua = laAvatar
        ? await capNhatAnhDaiDien(formData)
        : await capNhatAnhBia(formData);

      capNhatHoSoGiaoDien(ketQua);
      setThongBao(
        laAvatar ? "Đổi ảnh đại diện thành công." : "Đổi ảnh bìa thành công.",
      );
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangTaiAvatar(false);
      setDangTaiAnhBia(false);
    }
  }

  async function xuLyXoaAnh(loaiAnh) {
    const laAvatar = loaiAnh === "avatar";

    const xacNhan = window.confirm(
      laAvatar
        ? "Bạn có chắc chắn muốn xóa ảnh đại diện?"
        : "Bạn có chắc chắn muốn xóa ảnh bìa?",
    );

    if (!xacNhan) {
      return;
    }

    setDangXoaAnh(true);
    setThongBaoLoi("");

    try {
      const ketQua = laAvatar ? await xoaAnhDaiDien() : await xoaAnhBia();

      capNhatHoSoGiaoDien(ketQua);
      setThongBao(laAvatar ? "Đã xóa ảnh đại diện." : "Đã xóa ảnh bìa.");
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangXoaAnh(false);
    }
  }

  function xuLyCapNhatTheoDoi(ketQua) {
    setHoSo(function (hoSoCu) {
      if (!hoSoCu) {
        return hoSoCu;
      }

      return {
        ...hoSoCu,
        dangTheoDoi: ketQua.dangTheoDoi,
        soNguoiTheoDoi: ketQua.soNguoiTheoDoi,
        soDangTheoDoi: ketQua.soDangTheoDoi,
      };
    });

    setThongBao(
      ketQua.dangTheoDoi ? "Đã theo dõi người dùng." : "Đã bỏ theo dõi.",
    );
  }

  async function xuLyTaiThemBaiViet() {
    if (dangTaiThem || trangHienTai >= tongSoTrang) {
      return;
    }

    setDangTaiThem(true);
    setThongBaoLoi("");

    try {
      const trangTiepTheo = trangHienTai + 1;
      const ketQua = await layBaiVietTheoNguoiDung(
        tenDangNhap,
        trangTiepTheo,
        KICH_THUOC_TRANG,
      );

      setDanhSachBaiViet(function (danhSachCu) {
        const tapMa = new Set(
          danhSachCu.map(function (baiViet) {
            return baiViet.maBaiViet;
          }),
        );

        const danhSachMoi = (ketQua.danhSach || []).filter(function (baiViet) {
          return !tapMa.has(baiViet.maBaiViet);
        });

        return [...danhSachCu, ...danhSachMoi];
      });

      setTrangHienTai(ketQua.trang || trangTiepTheo);
      setTongSoTrang(ketQua.tongSoTrang || 0);
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangTaiThem(false);
    }
  }

  function xuLyCapNhatBaiViet(baiVietMoi) {
    function thayBaiViet(danhSachCu) {
      return danhSachCu.map(function (baiViet) {
        if (baiViet.maBaiViet === baiVietMoi.maBaiViet) {
          return baiVietMoi;
        }

        return baiViet;
      });
    }

    setDanhSachBaiViet(thayBaiViet);
    setDanhSachDaThich(thayBaiViet);
    setThongBao("Đã cập nhật bài viết.");
  }

  function xuLyXoaBaiViet(maBaiViet) {
    function boBaiViet(danhSachCu) {
      return danhSachCu.filter(function (baiViet) {
        return baiViet.maBaiViet !== maBaiViet;
      });
    }

    setDanhSachBaiViet(boBaiViet);

    const namTrongDaThich = danhSachDaThich.some(function (baiViet) {
      return baiViet.maBaiViet === maBaiViet;
    });

    setDanhSachDaThich(boBaiViet);

    if (namTrongDaThich) {
      setTongDaThich(function (giaTri) {
        return Math.max(0, giaTri - 1);
      });
    }

    setTongSoBaiViet(function (giaTri) {
      return Math.max(0, giaTri - 1);
    });

    setThongBao("Đã xóa bài viết.");
  }

  async function taiDaThich(trang = 1) {
    const laTrangDau = trang === 1;

    if (laTrangDau) {
      setDangTaiDaThich(true);
    } else {
      setDangTaiThemDaThich(true);
    }

    setThongBaoLoi("");

    try {
      const ketQua = await layBaiVietDaThich(trang, KICH_THUOC_TRANG);

      setDanhSachDaThich(function (danhSachCu) {
        const danhSachMoi = ketQua.danhSach || [];

        if (laTrangDau) {
          return danhSachMoi;
        }

        const tapMa = new Set(
          danhSachCu.map(function (baiViet) {
            return baiViet.maBaiViet;
          }),
        );

        return [
          ...danhSachCu,
          ...danhSachMoi.filter(function (baiViet) {
            return !tapMa.has(baiViet.maBaiViet);
          }),
        ];
      });

      setTrangDaThich(ketQua.trang || trang);
      setTongTrangDaThich(ketQua.tongSoTrang || 0);
      setTongDaThich(ketQua.tongSoKetQua || 0);
      setDaTaiDaThich(true);
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangTaiDaThich(false);
      setDangTaiThemDaThich(false);
    }
  }

  function chuyenTab(tab) {
    if (tab === tabHienTai) {
      return;
    }

    setTabHienTai(tab);
    setThongBaoLoi("");

    if (tab === "da-thich") {
      taiDaThich(1);
    }
  }

  useEffect(
    function () {
      if (!thongBao) {
        return;
      }

      const boDem = setTimeout(function () {
        setThongBao("");
      }, 3000);

      return function () {
        clearTimeout(boDem);
      };
    },
    [thongBao],
  );

  const laTaiKhoanCuaToi = Boolean(hoSo?.laTaiKhoanCuaToi);
  const dangXemDaThich = laTaiKhoanCuaToi && tabHienTai === "da-thich";
  const danhSachHienThi = dangXemDaThich ? danhSachDaThich : danhSachBaiViet;
  const conTrangTiep = dangXemDaThich
    ? trangDaThich < tongTrangDaThich
    : trangHienTai < tongSoTrang;
  const dangTaiThemHienTai = dangXemDaThich ? dangTaiThemDaThich : dangTaiThem;
  const dangTaiLanDau =
    dangXemDaThich && dangTaiDaThich && danhSachDaThich.length === 0;

  const cacTab = [
    {
      ma: "bai-viet",
      nhan: "Bài viết",
      icon: FileText,
      so: tongSoBaiViet,
    },
    ...(laTaiKhoanCuaToi
      ? [
          {
            ma: "da-thich",
            nhan: "Đã thích",
            icon: Heart,
            so: daTaiDaThich ? tongDaThich : null,
          },
        ]
      : []),
  ];

  return (
    <>
      <div>
        {dangTai && <HoSoSkeleton />}

        {!dangTai && thongBaoLoi && !hoSo && (
          <div className="px-4 py-8 sm:px-5">
            <AlertBanner
              variant="error"
              title="Không thể tải hồ sơ"
              message={thongBaoLoi}
              onRetry={function () {
                navigate("/tim-kiem");
              }}
              retryLabel="Quay lại tìm kiếm"
            />
          </div>
        )}

        {!dangTai && hoSo && (
          <>
            {/* ẢNH BÌA */}
            <section className="relative">
              <div className="relative h-44 overflow-hidden bg-surface-subtle md:h-60">
                {hoSo.anhBiaUrl ? (
                  <button
                    type="button"
                    onClick={function () {
                      setAnhPhongTo({
                        danhSachAnh: [
                          {
                            maAnhBaiViet: `bia-${hoSo.maNguoiDung}`,
                            duongDanAnh: hoSo.anhBiaUrl,
                          },
                        ],
                        viTriBanDau: 0,
                      });
                    }}
                    aria-label="Xem ảnh bìa phóng to"
                    className="block h-full w-full cursor-zoom-in focus-visible:outline-none"
                  >
                    <img
                      src={hoSo.anhBiaUrl}
                      alt={`Ảnh bìa của ${hoSo.hoTen}`}
                      className="h-full w-full object-cover transition duration-700 hover:scale-[1.03]"
                    />
                  </button>
                ) : (
                  <div className="cover-animated h-full w-full" />
                )}

                {laTaiKhoanCuaToi && (
                  <div className="absolute bottom-3 right-3 z-10 flex items-center gap-2">
                    <input
                      ref={inputAnhBiaRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      hidden
                      onChange={function (event) {
                        xuLyUploadAnh(event, "cover");
                      }}
                    />

                    <button
                      type="button"
                      disabled={dangTaiAnhBia || dangXoaAnh}
                      onClick={function () {
                        inputAnhBiaRef.current?.click();
                      }}
                      className="flex min-h-9 items-center gap-2 rounded-xl border border-border-subtle bg-surface-card/95 px-3 py-2 text-xs font-semibold text-ink-primary shadow-md backdrop-blur-md transition hover:bg-surface-card disabled:opacity-50"
                    >
                      {dangTaiAnhBia ? (
                        <LoaderCircle
                          size={15}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Camera size={15} aria-hidden="true" />
                      )}

                      <span>
                        {hoSo.anhBiaUrl ? "Thay ảnh bìa" : "Thêm ảnh bìa"}
                      </span>
                    </button>

                    {hoSo.anhBiaUrl && (
                      <button
                        type="button"
                        disabled={dangXoaAnh || dangTaiAnhBia}
                        onClick={function () {
                          xuLyXoaAnh("cover");
                        }}
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-border-subtle bg-surface-card/95 text-danger-text shadow-md backdrop-blur-md transition hover:bg-danger-bg disabled:opacity-50"
                        aria-label="Xóa ảnh bìa"
                        title="Xóa ảnh bìa"
                      >
                        <Trash2 size={15} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* THÔNG TIN HỒ SƠ */}
            <section className="border-b border-border-subtle px-4 pb-6 sm:px-5">
              <div className="flex items-end justify-between gap-3">
                {/* AVATAR */}
                <div className="relative z-10 -mt-14">
                  {hoSo.anhDaiDienUrl ? (
                    <button
                      type="button"
                      onClick={function () {
                        setAnhPhongTo({
                          danhSachAnh: [
                            {
                              maAnhBaiViet: `avatar-${hoSo.maNguoiDung}`,
                              duongDanAnh: hoSo.anhDaiDienUrl,
                            },
                          ],
                          viTriBanDau: 0,
                        });
                      }}
                      aria-label="Xem ảnh đại diện phóng to"
                      className="block cursor-zoom-in rounded-full transition hover:opacity-95 focus-visible:outline-none"
                    >
                      <Avatar
                        src={hoSo.anhDaiDienUrl}
                        name={hoSo.hoTen}
                        size="h-28 w-28"
                        className="animate-pop border-4 border-surface-card shadow-md"
                      />
                    </button>
                  ) : (
                    <Avatar
                      src={hoSo.anhDaiDienUrl}
                      name={hoSo.hoTen}
                      size="h-28 w-28"
                      className="animate-pop border-4 border-surface-card shadow-md"
                    />
                  )}

                  {laTaiKhoanCuaToi && (
                    <>
                      <input
                        ref={inputAvatarRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        hidden
                        onChange={function (event) {
                          xuLyUploadAnh(event, "avatar");
                        }}
                      />

                      <button
                        type="button"
                        disabled={dangTaiAvatar || dangXoaAnh}
                        onClick={function () {
                          inputAvatarRef.current?.click();
                        }}
                        className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-surface-card bg-accent-solid text-on-accent shadow-md transition hover:bg-accent-hover disabled:opacity-50"
                        aria-label="Thay ảnh đại diện"
                        title="Thay ảnh đại diện"
                      >
                        {dangTaiAvatar ? (
                          <LoaderCircle
                            size={15}
                            className="animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Camera size={15} aria-hidden="true" />
                        )}
                      </button>

                      {hoSo.anhDaiDienUrl && (
                        <button
                          type="button"
                          disabled={dangXoaAnh || dangTaiAvatar}
                          onClick={function () {
                            xuLyXoaAnh("avatar");
                          }}
                          className="absolute -right-1 -top-1 flex h-8 w-8 items-center justify-center rounded-full border border-border-subtle bg-surface-card text-danger-text shadow-sm transition hover:bg-danger-bg disabled:opacity-50"
                          aria-label="Xóa ảnh đại diện"
                          title="Xóa ảnh đại diện"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      )}
                    </>
                  )}
                </div>

                {/* NÚT HỒ SƠ */}
                <div className="flex flex-wrap items-center justify-end gap-2 pb-1">
                  {laTaiKhoanCuaToi ? (
                    <button
                      type="button"
                      onClick={function () {
                        setMoSuaHoSo(true);
                      }}
                      className="flex min-h-10 items-center gap-2 rounded-xl border border-border-control bg-surface-card px-4 py-2 text-sm font-semibold text-ink-primary transition hover:bg-surface-hover"
                    >
                      <Pencil size={15} aria-hidden="true" />
                      <span>Chỉnh sửa hồ sơ</span>
                    </button>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={function () {
                          navigate(
                            `/tin-nhan?nguoiDung=${encodeURIComponent(hoSo.maNguoiDung)}`,
                          );
                        }}
                        className="flex min-h-10 items-center gap-2 rounded-xl bg-accent-solid px-4 py-2 text-sm font-semibold text-on-accent transition hover:bg-accent-hover"
                      >
                        <MessageCircle size={16} aria-hidden="true" />
                        <span>Nhắn tin</span>
                      </button>
                      <NutTheoDoi
                        tenDangNhap={hoSo.tenDangNhap}
                        dangTheoDoi={hoSo.dangTheoDoi}
                        onCapNhat={xuLyCapNhatTheoDoi}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Họ tên và username */}
              <div className="mt-5">
                <h2 className="text-2xl font-black tracking-tight text-ink-primary">
                  {hoSo.hoTen}
                </h2>

                <p className="mt-0.5 text-sm text-ink-subtle">
                  @{hoSo.tenDangNhap}
                </p>
              </div>

              {/* Tiểu sử */}
              {hoSo.tieuSu ? (
                <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-ink-secondary">
                  {hoSo.tieuSu}
                </p>
              ) : laTaiKhoanCuaToi ? (
                <button
                  type="button"
                  onClick={function () {
                    setMoSuaHoSo(true);
                  }}
                  className="mt-4 text-sm font-medium text-ink-subtle underline-offset-4 hover:text-ink-primary hover:underline"
                >
                  Thêm tiểu sử để giới thiệu về bạn.
                </button>
              ) : (
                <p className="mt-4 text-sm text-ink-subtle">
                  Người dùng chưa cập nhật tiểu sử.
                </p>
              )}

              {/* Ngày tham gia */}
              <div className="mt-4 flex items-center gap-2 text-xs text-ink-subtle">
                <CalendarDays size={15} aria-hidden="true" />
                <span>
                  Tham gia MurMur vào {dinhDangNgay(hoSo.ngayThamGia)}
                </span>
              </div>

              {/* THỐNG KÊ */}
              <div className="mt-5 flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={function () {
                    setLoaiDanhSach("followers");
                  }}
                  className="min-h-10 rounded-lg px-1 text-left transition hover:opacity-75"
                >
                  <span className="font-bold tabular-nums text-ink-primary">
                    <DemSo soLuong={hoSo.soNguoiTheoDoi} />
                  </span>

                  <span className="ml-1.5 text-sm text-ink-muted">
                    Người theo dõi
                  </span>
                </button>

                <button
                  type="button"
                  onClick={function () {
                    setLoaiDanhSach("following");
                  }}
                  className="min-h-10 rounded-lg px-1 text-left transition hover:opacity-75"
                >
                  <span className="font-bold tabular-nums text-ink-primary">
                    <DemSo soLuong={hoSo.soDangTheoDoi} />
                  </span>

                  <span className="ml-1.5 text-sm text-ink-muted">
                    Đang theo dõi
                  </span>
                </button>
              </div>
            </section>

            {/* TAB BÀI VIẾT / ĐÃ THÍCH */}
            <section>
              <div
                role="tablist"
                aria-label="Danh mục bài viết trên hồ sơ"
                className="flex border-b border-border-subtle"
              >
                {cacTab.map(function (tab) {
                  const Icon = tab.icon;
                  const dangChon = tab.ma === tabHienTai;

                  return (
                    <button
                      key={tab.ma}
                      type="button"
                      role="tab"
                      aria-selected={dangChon}
                      onClick={function () {
                        chuyenTab(tab.ma);
                      }}
                      className={`relative flex min-h-12 flex-1 items-center justify-center gap-2 px-5 py-3.5 text-sm font-bold transition-colors ${
                        dangChon
                          ? "text-ink-primary"
                          : "text-ink-subtle hover:text-ink-secondary"
                      }`}
                    >
                      <Icon size={16} aria-hidden="true" />

                      <span>{tab.nhan}</span>

                      {tab.so !== null && (
                        <span className="text-xs font-medium tabular-nums text-ink-subtle">
                          {Number(tab.so).toLocaleString("vi-VN")}
                        </span>
                      )}

                      {dangChon && (
                        <motion.span
                          layoutId="gach-chan-tab-ho-so"
                          className="murmur-indicator absolute inset-x-6 bottom-0 h-[3px] rounded-full bg-accent-solid"
                          transition={{
                            type: "spring",
                            stiffness: 500,
                            damping: 35,
                          }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              {dangXemDaThich && (
                <p className="border-b border-border-subtle bg-surface-subtle/35 px-4 py-2.5 text-xs text-ink-subtle sm:px-5">
                  Chỉ mình bạn nhìn thấy mục này.
                </p>
              )}

              {thongBaoLoi && (
                <div className="px-4 pt-4 sm:px-5">
                  <AlertBanner variant="error" message={thongBaoLoi} />
                </div>
              )}

              {dangTaiLanDau ? (
                <div
                  role="status"
                  aria-busy="true"
                  className="py-16 text-center text-ink-muted"
                >
                  <LoaderCircle
                    size={25}
                    className="mx-auto animate-spin"
                    aria-hidden="true"
                  />

                  <p className="mt-3 text-sm">Đang tải bài viết đã thích...</p>
                </div>
              ) : danhSachHienThi.length === 0 ? (
                <EmptyState
                  icon={dangXemDaThich ? Heart : FileText}
                  title={
                    dangXemDaThich
                      ? "Chưa có bài viết đã thích"
                      : "Chưa có bài viết"
                  }
                  description={
                    dangXemDaThich
                      ? "Những bài viết bạn thích sẽ xuất hiện ở đây."
                      : laTaiKhoanCuaToi
                        ? "Hãy chia sẻ bài viết đầu tiên của bạn."
                        : "Người dùng này chưa đăng bài viết nào."
                  }
                />
              ) : (
                <div key={tabHienTai}>
                  {danhSachHienThi.map(function (baiViet) {
                    return (
                      <BaiVietCard
                        key={baiViet.maBaiViet}
                        baiViet={baiViet}
                        nguoiDung={nguoiDung}
                        onCapNhat={xuLyCapNhatBaiViet}
                        onXoa={xuLyXoaBaiViet}
                      />
                    );
                  })}
                </div>
              )}

              {conTrangTiep && (
                <div className="px-5 py-7 text-center">
                  <button
                    type="button"
                    disabled={dangTaiThemHienTai}
                    onClick={function () {
                      if (dangXemDaThich) {
                        taiDaThich(trangDaThich + 1);
                      } else {
                        xuLyTaiThemBaiViet();
                      }
                    }}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border-control bg-surface-card px-5 py-2.5 text-sm font-semibold text-ink-primary transition hover:bg-surface-hover disabled:opacity-50"
                  >
                    {dangTaiThemHienTai && (
                      <LoaderCircle
                        size={17}
                        className="animate-spin"
                        aria-hidden="true"
                      />
                    )}

                    <span>
                      {dangTaiThemHienTai
                        ? "Đang tải..."
                        : "Tải thêm bài viết"}
                    </span>
                  </button>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {moSuaHoSo && hoSo && (
        <ChinhSuaHoSoModal
          hoSo={hoSo}
          onDong={function () {
            setMoSuaHoSo(false);
          }}
          onCapNhatThanhCong={xuLyCapNhatHoSoThanhCong}
        />
      )}

      {loaiDanhSach && hoSo && (
        <DanhSachTheoDoiModal
          tenDangNhap={hoSo.tenDangNhap}
          loaiDanhSach={loaiDanhSach}
          nguoiDung={nguoiDung}
          onDong={function () {
            setLoaiDanhSach(null);
          }}
        />
      )}

      {anhPhongTo && (
        <XemAnhModal
          danhSachAnh={anhPhongTo.danhSachAnh}
          viTriBanDau={anhPhongTo.viTriBanDau}
          onDong={function () {
            setAnhPhongTo(null);
          }}
        />
      )}

      <Toast message={thongBao} />
    </>
  );
}

export default HoSo;
