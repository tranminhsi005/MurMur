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
  AlertCircle,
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

import BaiVietCard from "../components/bai-viet/BaiVietCard";

import NutTheoDoi from "../components/nguoi-dung/NutTheoDoi";

import DanhSachTheoDoiModal from "../components/nguoi-dung/DanhSachTheoDoiModal";

import ChinhSuaHoSoModal from "../components/ho-so/ChinhSuaHoSoModal";

const KICH_THUOC_TRANG = 10;

const KICH_THUOC_ANH_TOI_DA = 5 * 1024 * 1024;

const CAC_LOAI_ANH_HOP_LE = ["image/jpeg", "image/png", "image/webp"];

// ==========================================
// HÀM HỖ TRỢ
// ==========================================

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

// Hiệu ứng đếm số tăng dần mô phỏng nguyên bản HTML
function DemSo({ soLuong }) {
  const [so, setSo] = useState(0);

  useEffect(
    function () {
      const dich = Number(soLuong) || 0;
      const t0 = performance.now();
      const thoiLuong = 1100;
      let idFrame;

      function khungHinh(now) {
        const tienDo = Math.min(1, (now - t0) / thoiLuong);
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
    <div className="animate-pulse">
      <div className="h-48 bg-neutral-200 md:h-60" />

      <div className="px-5">
        <div className="-mt-12 h-28 w-28 rounded-full border-4 border-white bg-neutral-200" />

        <div className="mt-5 h-5 w-40 rounded bg-neutral-200" />

        <div className="mt-3 h-3 w-28 rounded bg-neutral-100" />

        <div className="mt-5 h-3 w-full rounded bg-neutral-100" />

        <div className="mt-2 h-3 w-2/3 rounded bg-neutral-100" />
      </div>
    </div>
  );
}

function HoSo() {
  const { tenDangNhap } = useParams();

  const navigate = useNavigate();

  const { nguoiDung, capNhatThongTinNguoiDung } = useAuth();

  // ==========================================
  // 1. DỮ LIỆU HỒ SƠ
  // ==========================================

  const [hoSo, setHoSo] = useState(null);

  const [danhSachBaiViet, setDanhSachBaiViet] = useState([]);

  const [trangHienTai, setTrangHienTai] = useState(1);

  const [tongSoTrang, setTongSoTrang] = useState(0);

  const [tongSoBaiViet, setTongSoBaiViet] = useState(0);

  // Tab "Đã thích" (chỉ có ở hồ sơ của mình, tải khi mở tab).
  const [tabHienTai, setTabHienTai] = useState("bai-viet");

  const [danhSachDaThich, setDanhSachDaThich] = useState([]);

  const [trangDaThich, setTrangDaThich] = useState(1);

  const [tongTrangDaThich, setTongTrangDaThich] = useState(0);

  const [tongDaThich, setTongDaThich] = useState(0);

  const [daTaiDaThich, setDaTaiDaThich] = useState(false);

  const [dangTaiDaThich, setDangTaiDaThich] = useState(false);

  const [dangTaiThemDaThich, setDangTaiThemDaThich] = useState(false);

  // ==========================================
  // 2. TRẠNG THÁI
  // ==========================================

  const [dangTai, setDangTai] = useState(true);

  const [dangTaiThem, setDangTaiThem] = useState(false);

  const [dangTaiAvatar, setDangTaiAvatar] = useState(false);

  const [dangTaiAnhBia, setDangTaiAnhBia] = useState(false);

  const [dangXoaAnh, setDangXoaAnh] = useState(false);

  const [thongBaoLoi, setThongBaoLoi] = useState("");

  const [thongBao, setThongBao] = useState("");

  // ==========================================
  // 3. MODAL
  // ==========================================

  const [moSuaHoSo, setMoSuaHoSo] = useState(false);

  const [loaiDanhSach, setLoaiDanhSach] = useState(null);

  // ==========================================
  // 4. REF INPUT FILE
  // ==========================================

  const inputAvatarRef = useRef(null);

  const inputAnhBiaRef = useRef(null);

  // ==========================================
  // 5. TẢI HỒ SƠ VÀ BÀI VIẾT
  // ==========================================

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

  // ==========================================
  // 6. ĐỒNG BỘ HỒ SƠ VÀ CONTEXT
  // ==========================================

  function capNhatHoSoGiaoDien(duLieuMoi) {
    setHoSo(duLieuMoi);

    if (duLieuMoi.laTaiKhoanCuaToi) {
      capNhatThongTinNguoiDung(duLieuMoi);
    }
  }

  // ==========================================
  // 7. CẬP NHẬT HỒ SƠ
  // ==========================================

  function xuLyCapNhatHoSoThanhCong(duLieuMoi) {
    capNhatHoSoGiaoDien(duLieuMoi);

    setMoSuaHoSo(false);

    setThongBao("Cập nhật hồ sơ thành công.");
  }

  // ==========================================
  // 8. KIỂM TRA FILE ẢNH
  // ==========================================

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

  // ==========================================
  // 9. UPLOAD AVATAR HOẶC COVER
  // ==========================================

  async function xuLyUploadAnh(event, loaiAnh) {
    const file = event.target.files?.[0];

    // Reset input để có thể chọn lại cùng một file.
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

    // Controller backend yêu cầu tên trường "tep".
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

  // ==========================================
  // 10. XÓA AVATAR HOẶC COVER
  // ==========================================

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

  // ==========================================
  // 11. XỬ LÝ THEO DÕI
  // ==========================================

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

  // ==========================================
  // 12. TẢI THÊM BÀI VIẾT
  // ==========================================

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

  // ==========================================
  // 13. CẬP NHẬT HOẶC XÓA BÀI VIẾT
  // ==========================================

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

    // Nếu bài đang nằm trong tab "Đã thích" thì bỏ luôn ở đó.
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

  // ==========================================
  // 13B. TAB "ĐÃ THÍCH"
  // ==========================================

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

    // Mỗi lần mở tab "Đã thích" tải lại để khớp với những gì
    // vừa thích / bỏ thích ở tab bài viết.
    if (tab === "da-thich") {
      taiDaThich(1);
    }
  }

  // ==========================================
  // 14. ẨN THÔNG BÁO
  // ==========================================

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

  // ==========================================
  // 15. GIAO DIỆN
  // ==========================================

  const laTaiKhoanCuaToi = Boolean(hoSo?.laTaiKhoanCuaToi);

  // Chỉ chủ tài khoản mới thấy tab "Đã thích".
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
        {/* Loading hồ sơ */}

        {dangTai && <HoSoSkeleton />}

        {/* Lỗi */}

        {!dangTai && thongBaoLoi && !hoSo && (
          <div className="mx-5 my-8 rounded-2xl border border-red-200 bg-red-50 p-5">
            <div className="flex items-start gap-3">
              <AlertCircle size={21} className="shrink-0 text-red-500" />

              <div>
                <p className="text-sm font-bold text-red-700">
                  Không thể tải hồ sơ
                </p>

                <p className="mt-2 text-sm leading-6 text-red-600">
                  {thongBaoLoi}
                </p>

                <button
                  type="button"
                  onClick={function () {
                    navigate("/tim-kiem");
                  }}
                  className="mt-4 text-sm font-semibold text-red-700 underline"
                >
                  Quay lại tìm kiếm
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Hồ sơ */}

        {!dangTai && hoSo && (
          <>
            {/* ẢNH BÌA */}

            <section className="relative">
              <div className="relative h-44 overflow-hidden bg-neutral-200 md:h-60">
                {hoSo.anhBiaUrl ? (
                  <img
                    src={hoSo.anhBiaUrl}
                    alt="Ảnh bìa"
                    className="h-full w-full object-cover transition duration-700 hover:scale-105"
                  />
                ) : (
                  <div className="h-full w-full cover-animated" />
                )}

                {laTaiKhoanCuaToi && (
                  <div className="absolute bottom-3 right-3 flex items-center gap-2">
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
                      className="flex items-center gap-2 rounded-xl bg-white/95 px-3 py-2.5 text-xs font-semibold text-neutral-800 shadow transition hover:bg-white disabled:opacity-50"
                    >
                      {dangTaiAnhBia ? (
                        <LoaderCircle size={16} className="animate-spin" />
                      ) : (
                        <Camera size={16} />
                      )}

                      {hoSo.anhBiaUrl ? "Thay ảnh bìa" : "Thêm ảnh bìa"}
                    </button>

                    {hoSo.anhBiaUrl && (
                      <button
                        type="button"
                        disabled={dangXoaAnh || dangTaiAnhBia}
                        onClick={function () {
                          xuLyXoaAnh("cover");
                        }}
                        className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/95 text-red-600 shadow transition hover:bg-red-50 disabled:opacity-50"
                        title="Xóa ảnh bìa"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* THÔNG TIN HỒ SƠ */}

            <section className="border-b border-neutral-100 px-5 pb-6">
              <div className="flex items-end justify-between gap-3">
                {/* AVATAR */}

                <div className="relative -mt-14">
                  <Avatar
                    src={hoSo.anhDaiDienUrl}
                    name={hoSo.hoTen}
                    size="h-28 w-28"
                    className="border-4 border-white shadow-sm animate-pop"
                  />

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
                        className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-black text-white shadow transition hover:bg-neutral-800 disabled:opacity-50"
                        title="Thay ảnh đại diện"
                      >
                        {dangTaiAvatar ? (
                          <LoaderCircle size={16} className="animate-spin" />
                        ) : (
                          <Camera size={16} />
                        )}
                      </button>

                      {hoSo.anhDaiDienUrl && (
                        <button
                          type="button"
                          disabled={dangXoaAnh || dangTaiAvatar}
                          onClick={function () {
                            xuLyXoaAnh("avatar");
                          }}
                          className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border border-neutral-200 bg-white text-red-500 shadow-sm"
                          title="Xóa ảnh đại diện"
                        >
                          <Trash2 size={13} />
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
                      className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-100"
                    >
                      <Pencil size={16} />
                      Chỉnh sửa hồ sơ
                    </button>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={function () {
                          navigate(
                            `/chat?nguoiDung=${encodeURIComponent(hoSo.maNguoiDung)}`,
                          );
                        }}
                        className="flex items-center gap-2 rounded-xl bg-black px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-neutral-800"
                      >
                        <MessageCircle size={16} />
                        Nhắn tin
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
                <h2 className="text-2xl font-black tracking-tight text-neutral-950">
                  {hoSo.hoTen}
                </h2>

                <p className="mt-1 text-sm text-neutral-500">
                  @{hoSo.tenDangNhap}
                </p>
              </div>

              {/* Tiểu sử */}

              {hoSo.tieuSu ? (
                <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-neutral-700">
                  {hoSo.tieuSu}
                </p>
              ) : laTaiKhoanCuaToi ? (
                <button
                  type="button"
                  onClick={function () {
                    setMoSuaHoSo(true);
                  }}
                  className="mt-4 text-sm text-neutral-400 hover:text-black"
                >
                  Thêm tiểu sử để giới thiệu về bạn.
                </button>
              ) : (
                <p className="mt-4 text-sm text-neutral-400">
                  Người dùng chưa cập nhật tiểu sử.
                </p>
              )}

              {/* Ngày tham gia */}

              <div className="mt-4 flex items-center gap-2 text-xs text-neutral-400">
                <CalendarDays size={15} />
                Tham gia MurMur vào {dinhDangNgay(hoSo.ngayThamGia)}
              </div>

              {/* THỐNG KÊ */}

              <div className="mt-6 flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={function () {
                    setLoaiDanhSach("followers");
                  }}
                  className="text-left transition hover:opacity-60"
                >
                  <span className="font-bold text-neutral-950">
                    <DemSo soLuong={hoSo.soNguoiTheoDoi} />
                  </span>

                  <span className="ml-1 text-sm text-neutral-500">
                    Người theo dõi
                  </span>
                </button>

                <button
                  type="button"
                  onClick={function () {
                    setLoaiDanhSach("following");
                  }}
                  className="text-left transition hover:opacity-60"
                >
                  <span className="font-bold text-neutral-950">
                    <DemSo soLuong={hoSo.soDangTheoDoi} />
                  </span>

                  <span className="ml-1 text-sm text-neutral-500">
                    Đang theo dõi
                  </span>
                </button>
              </div>
            </section>

            {/* TAB BÀI VIẾT / ĐÃ THÍCH */}

            <section>
              <div className="flex border-b border-neutral-100">
                {cacTab.map(function (tab) {
                  const Icon = tab.icon;

                  const dangChon = tab.ma === tabHienTai;

                  return (
                    <button
                      key={tab.ma}
                      type="button"
                      onClick={function () {
                        chuyenTab(tab.ma);
                      }}
                      className={`relative flex flex-1 items-center justify-center gap-2 px-5 py-4 text-sm font-bold transition-colors ${
                        dangChon
                          ? "text-neutral-950"
                          : "text-neutral-400 hover:text-neutral-700"
                      }`}
                    >
                      <Icon size={17} />

                      {tab.nhan}

                      {tab.so !== null && (
                        <span className="text-xs font-medium text-neutral-400">
                          {Number(tab.so).toLocaleString("vi-VN")}
                        </span>
                      )}

                      {dangChon && (
                        <motion.span
                          layoutId="gach-chan-tab-ho-so"
                          className="absolute inset-x-6 bottom-0 h-[3px] rounded-full bg-black"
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
                <p className="border-b border-neutral-100 px-5 py-2.5 text-xs text-neutral-400">
                  Chỉ mình bạn nhìn thấy mục này.
                </p>
              )}

              {thongBaoLoi && (
                <div className="mx-5 mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-600">
                  {thongBaoLoi}
                </div>
              )}

              {dangTaiLanDau ? (
                <div className="py-16 text-center">
                  <LoaderCircle
                    size={25}
                    className="mx-auto animate-spin text-neutral-400"
                  />

                  <p className="mt-3 text-sm text-neutral-400">
                    Đang tải bài viết đã thích...
                  </p>
                </div>
              ) : danhSachHienThi.length === 0 ? (
                <div className="px-5 py-16 text-center">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-400">
                    {dangXemDaThich ? (
                      <Heart size={29} />
                    ) : (
                      <FileText size={29} />
                    )}
                  </div>

                  <h4 className="mt-4 font-bold text-neutral-900">
                    {dangXemDaThich
                      ? "Chưa có bài viết đã thích"
                      : "Chưa có bài viết"}
                  </h4>

                  <p className="mt-2 text-sm text-neutral-500">
                    {dangXemDaThich
                      ? "Những bài viết bạn thích sẽ xuất hiện ở đây."
                      : laTaiKhoanCuaToi
                        ? "Hãy chia sẻ bài viết đầu tiên của bạn."
                        : "Người dùng này chưa đăng bài viết nào."}
                  </p>
                </div>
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
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 px-5 py-3 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-50"
                  >
                    {dangTaiThemHienTai ? (
                      <LoaderCircle size={17} className="animate-spin" />
                    ) : null}

                    {dangTaiThemHienTai ? "Đang tải..." : "Tải thêm bài viết"}
                  </button>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {/* Modal sửa hồ sơ */}

      {moSuaHoSo && hoSo && (
        <ChinhSuaHoSoModal
          hoSo={hoSo}
          onDong={function () {
            setMoSuaHoSo(false);
          }}
          onCapNhatThanhCong={xuLyCapNhatHoSoThanhCong}
        />
      )}

      {/* Modal follower/following */}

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

      {/* Thông báo */}

      {thongBao && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-[170] -translate-x-1/2 rounded-xl bg-neutral-950 px-5 py-3 text-sm font-medium text-white shadow-xl lg:bottom-8"
        >
          {thongBao}
        </div>
      )}
    </>
  );
}

export default HoSo;
