import { useEffect, useState } from "react";

import { Link } from "react-router-dom";

import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useTransform,
} from "motion/react";

import {
  AlertCircle,
  Bell,
  CheckCheck,
  Heart,
  LoaderCircle,
  MessageCircle,
  Share2,
  UserPlus,
  X,
} from "lucide-react";

import {
  layDanhSachThongBao,
  danhDauDaDoc,
  danhDauTatCaDaDoc,
  xoaThongBao,
} from "../api/thongBaoApi";

import { useHub } from "../hooks/useHub";

import { thoiGianTuongDoi } from "../utils/thoiGian";

import Avatar from "../components/common/Avatar";

const KICH_THUOC_TRANG = 20;

const DUONG_CONG = [0.22, 1, 0.36, 1];

// Biểu tượng nhỏ gắn vào avatar theo loại thông báo của backend.
const BIEU_TUONG_LOAI = {
  theo_doi: UserPlus,
  thich_bai_viet: Heart,
  binh_luan_bai_viet: MessageCircle,
  tra_loi_binh_luan: MessageCircle,
  chia_se_bai_viet: Share2,
};

function layThongBaoLoi(error) {
  const duLieuLoi = error.response?.data;

  return (
    duLieuLoi?.thong_bao ||
    duLieuLoi?.detail ||
    duLieuLoi?.title ||
    "Không thể tải thông báo. Vui lòng thử lại."
  );
}

// Số đếm tăng dần từ 0 tới giá trị.
function SoDem({ giaTri }) {
  const giaTriDong = useMotionValue(0);

  const lamTron = useTransform(giaTriDong, function (v) {
    return Math.round(v);
  });

  useEffect(
    function () {
      const dieuKhien = animate(giaTriDong, giaTri, {
        duration: 0.9,
        ease: DUONG_CONG,
      });

      return function () {
        dieuKhien.stop();
      };
    },
    [giaTri, giaTriDong],
  );

  return <motion.span>{lamTron}</motion.span>;
}

function ThongBaoSkeleton() {
  return (
    <div className="flex animate-pulse items-center gap-4 border-b border-neutral-100 px-5 py-4">
      <div className="h-11 w-11 rounded-full bg-neutral-200" />

      <div className="flex-1 space-y-2">
        <div className="h-3 w-3/4 rounded bg-neutral-200" />

        <div className="h-3 w-1/4 rounded bg-neutral-100" />
      </div>
    </div>
  );
}

function ThongBaoItem({ thongBao, onDoc, onXoa }) {
  const BieuTuong = BIEU_TUONG_LOAI[thongBao.loaiThongBao] || Bell;

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 40, transition: { duration: 0.22 } }}
      transition={{ duration: 0.5, ease: DUONG_CONG }}
      onClick={function () {
        if (!thongBao.daDoc) {
          onDoc(thongBao);
        }
      }}
      className={`group flex cursor-pointer items-center gap-4 border-b border-neutral-100 px-5 py-4 transition-colors ${
        thongBao.daDoc
          ? "hover:bg-neutral-50"
          : "bg-neutral-50 hover:bg-neutral-100"
      }`}
    >
      <div className="relative shrink-0">
        <Avatar
          src={thongBao.duongDanAnhDaiDien}
          name={thongBao.hoTenNguoiThucHien}
          size="h-11 w-11"
        />

        <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black text-white ring-2 ring-white">
          <BieuTuong size={11} />
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm leading-6 text-neutral-700">
          <Link
            to={`/ho-so/${encodeURIComponent(thongBao.tenNguoiThucHien)}`}
            onClick={function (e) {
              e.stopPropagation();
            }}
            className="font-bold text-neutral-950 hover:underline"
          >
            {thongBao.hoTenNguoiThucHien}
          </Link>{" "}
          {thongBao.noiDungHienThi}
        </p>

        <p className="mt-0.5 text-xs text-neutral-400">
          {thoiGianTuongDoi(thongBao.ngayTao)}
        </p>
      </div>

      {!thongBao.daDoc && (
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 18 }}
          className="h-2.5 w-2.5 shrink-0 rounded-full bg-black"
          title="Chưa đọc"
        />
      )}

      <button
        onClick={function (e) {
          e.stopPropagation();
          onXoa(thongBao);
        }}
        title="Xóa thông báo"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-neutral-400 transition hover:bg-neutral-200 hover:text-black sm:opacity-0 sm:group-hover:opacity-100"
      >
        <X size={16} />
      </button>
    </motion.li>
  );
}

function ThongBao() {
  const [tab, setTab] = useState("tat-ca");

  const [danhSach, setDanhSach] = useState([]);

  const [trangHienTai, setTrangHienTai] = useState(1);

  const [tongSoTrang, setTongSoTrang] = useState(0);

  // Tổng của tab đang xem (để hiện "Hiển thị x / y").
  const [tongTab, setTongTab] = useState(0);

  // Tổng toàn bộ thông báo (ô thống kê).
  const [tongTatCa, setTongTatCa] = useState(0);

  const [soChuaDoc, setSoChuaDoc] = useState(0);

  const [dangTai, setDangTai] = useState(true);

  const [dangTaiThem, setDangTaiThem] = useState(false);

  const [thongBaoLoi, setThongBaoLoi] = useState("");

  const [lanTaiLai, setLanTaiLai] = useState(0);

  // ================================================
  // 1. TẢI THÔNG BÁO (đổi tab hoặc tải lại)
  // ================================================

  useEffect(
    function () {
      const boDieuKhien = new AbortController();

      async function taiThongBao() {
        setDangTai(true);
        setThongBaoLoi("");
        setDanhSach([]);

        try {
          const ketQua = await layDanhSachThongBao(
            1,
            KICH_THUOC_TRANG,
            tab === "chua-doc",
            boDieuKhien.signal,
          );

          if (boDieuKhien.signal.aborted) {
            return;
          }

          setDanhSach(ketQua.danhSach || []);

          setTrangHienTai(ketQua.trang || 1);

          setTongSoTrang(ketQua.tongSoTrang || 0);

          setTongTab(ketQua.tongSoKetQua || 0);

          setSoChuaDoc(ketQua.soThongBaoChuaDoc || 0);

          if (tab === "tat-ca") {
            setTongTatCa(ketQua.tongSoKetQua || 0);
          }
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

      taiThongBao();

      return function () {
        boDieuKhien.abort();
      };
    },
    [tab, lanTaiLai],
  );

  // ================================================
  // 2. THỜI GIAN THỰC (SignalR)
  // ================================================

  useHub({
    NewNotification: function (thongBaoMoi) {
      if (!thongBaoMoi?.maThongBao) {
        return;
      }

      setDanhSach(function (cu) {
        if (cu.some((x) => x.maThongBao === thongBaoMoi.maThongBao)) {
          return cu;
        }

        return [thongBaoMoi, ...cu];
      });

      setTongTab((n) => n + 1);

      setTongTatCa((n) => n + 1);
    },

    UnreadNotificationCountChanged: function (duLieu) {
      setSoChuaDoc(duLieu?.soThongBaoChuaDoc ?? duLieu?.SoThongBaoChuaDoc ?? 0);
    },
  });

  // ================================================
  // 3. HÀNH ĐỘNG
  // ================================================

  async function xuLyTaiThem() {
    if (dangTaiThem || trangHienTai >= tongSoTrang) {
      return;
    }

    setDangTaiThem(true);

    try {
      const ketQua = await layDanhSachThongBao(
        trangHienTai + 1,
        KICH_THUOC_TRANG,
        tab === "chua-doc",
      );

      setDanhSach(function (cu) {
        const daCo = new Set(cu.map((x) => x.maThongBao));

        return [
          ...cu,
          ...(ketQua.danhSach || []).filter((x) => !daCo.has(x.maThongBao)),
        ];
      });

      setTrangHienTai(ketQua.trang || trangHienTai + 1);

      setTongSoTrang(ketQua.tongSoTrang || 0);
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangTaiThem(false);
    }
  }

  async function xuLyDoc(thongBao) {
    // Cập nhật giao diện trước, lỗi thì hoàn lại.
    if (tab === "chua-doc") {
      setDanhSach((cu) =>
        cu.filter((x) => x.maThongBao !== thongBao.maThongBao),
      );

      setTongTab((n) => Math.max(0, n - 1));
    } else {
      setDanhSach((cu) =>
        cu.map((x) =>
          x.maThongBao === thongBao.maThongBao ? { ...x, daDoc: true } : x,
        ),
      );
    }

    setSoChuaDoc((n) => Math.max(0, n - 1));

    try {
      await danhDauDaDoc(thongBao.maThongBao);
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));

      setLanTaiLai((n) => n + 1);
    }
  }

  async function xuLyDocTatCa() {
    if (soChuaDoc === 0) {
      return;
    }

    try {
      await danhDauTatCaDaDoc();

      setSoChuaDoc(0);

      if (tab === "chua-doc") {
        setDanhSach([]);

        setTongTab(0);
      } else {
        setDanhSach((cu) => cu.map((x) => ({ ...x, daDoc: true })));
      }
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    }
  }

  async function xuLyXoa(thongBao) {
    setDanhSach((cu) => cu.filter((x) => x.maThongBao !== thongBao.maThongBao));

    setTongTab((n) => Math.max(0, n - 1));

    setTongTatCa((n) => Math.max(0, n - 1));

    if (!thongBao.daDoc) {
      setSoChuaDoc((n) => Math.max(0, n - 1));
    }

    try {
      await xoaThongBao(thongBao.maThongBao);
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));

      setLanTaiLai((n) => n + 1);
    }
  }

  // ================================================
  // 4. GIAO DIỆN
  // ================================================

  const cacTab = [
    { ma: "tat-ca", nhan: "Tất cả" },
    { ma: "chua-doc", nhan: "Chưa đọc" },
  ];

  return (
    <div>
      {/* Tiêu đề */}

      <motion.section
        className="flex items-start justify-between gap-4 px-5 pb-5 pt-7"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: DUONG_CONG }}
      >
        <div>
          <h2 className="text-2xl font-black tracking-tight text-neutral-950">
            Thông báo
          </h2>

          <p className="mt-1 max-w-md text-sm leading-6 text-neutral-500">
            Theo dõi những tương tác mới nhất của mọi người với bạn trên MurMur.
          </p>
        </div>

        <motion.button
          onClick={xuLyDocTatCa}
          disabled={soChuaDoc === 0}
          whileTap={{ scale: 0.94 }}
          className="flex shrink-0 items-center gap-2 rounded-xl border border-neutral-200 px-3 py-2.5 text-xs font-semibold text-neutral-700 transition hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <CheckCheck size={15} />
          Đọc tất cả
        </motion.button>
      </motion.section>

      {/* Thống kê */}

      <div className="flex gap-3 px-5 pb-6">
        {[
          { nhan: "Tổng thông báo", giaTri: tongTatCa },
          { nhan: "Chưa đọc", giaTri: soChuaDoc },
        ].map(function (o, i) {
          return (
            <motion.div
              key={o.nhan}
              initial={{ opacity: 0, y: 20, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                duration: 0.6,
                ease: DUONG_CONG,
                delay: 0.1 + i * 0.08,
              }}
              whileHover={{ y: -4 }}
              className="min-w-32 rounded-2xl border border-neutral-200 bg-white px-4 py-3 shadow-sm"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                {o.nhan}
              </p>

              <p className="mt-1 text-2xl font-black text-neutral-950">
                <SoDem giaTri={o.giaTri} />
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Tab Tất cả / Chưa đọc (gạch chân trượt) */}

      <div className="flex border-y border-neutral-100">
        {cacTab.map(function (t) {
          const dangChon = tab === t.ma;

          return (
            <button
              key={t.ma}
              onClick={function () {
                setTab(t.ma);
              }}
              className={`relative flex-1 py-3.5 text-sm font-semibold transition-colors ${
                dangChon
                  ? "text-neutral-950"
                  : "text-neutral-400 hover:text-neutral-700"
              }`}
            >
              {t.nhan}

              {dangChon && (
                <motion.span
                  layoutId="gach-chan-tab-thong-bao"
                  className="absolute inset-x-6 bottom-0 h-[3px] rounded-full bg-black"
                  transition={{ type: "spring", stiffness: 500, damping: 35 }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Hoạt động gần đây */}

      <div className="flex items-center justify-between px-5 py-4">
        <div>
          <h3 className="text-sm font-bold text-neutral-900">
            Hoạt động gần đây
          </h3>

          <p className="mt-0.5 text-xs text-neutral-400">
            Hiển thị {danhSach.length} / {tongTab} thông báo
          </p>
        </div>

        <Bell size={17} className="text-neutral-300" />
      </div>

      {/* Lỗi */}

      {thongBaoLoi && (
        <motion.div
          className="mx-5 mb-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <AlertCircle size={19} className="mt-0.5 shrink-0 text-red-500" />

          <div className="flex-1">
            <p className="text-sm leading-6 text-red-600">{thongBaoLoi}</p>

            <button
              onClick={function () {
                setLanTaiLai((n) => n + 1);
              }}
              className="mt-1 text-sm font-semibold text-red-700 underline"
            >
              Thử tải lại
            </button>
          </div>
        </motion.div>
      )}

      {/* Skeleton */}

      {dangTai && (
        <div>
          <ThongBaoSkeleton />

          <ThongBaoSkeleton />

          <ThongBaoSkeleton />
        </div>
      )}

      {/* Trống */}

      {!dangTai && !thongBaoLoi && danhSach.length === 0 && (
        <motion.div
          className="flex flex-col items-center px-6 py-16 text-center"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: DUONG_CONG }}
        >
          <motion.div
            className="flex h-16 w-16 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-400"
            initial={{ scale: 0, rotate: -20 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{
              type: "spring",
              stiffness: 300,
              damping: 15,
              delay: 0.1,
            }}
          >
            <Bell size={28} />
          </motion.div>

          <h3 className="mt-5 text-base font-bold text-neutral-900">
            {tab === "chua-doc"
              ? "Bạn đã đọc hết thông báo"
              : "Chưa có thông báo nào"}
          </h3>

          <p className="mt-2 max-w-xs text-sm leading-6 text-neutral-500">
            Khi có người theo dõi, thích, bình luận hoặc chia sẻ bài viết của
            bạn, thông báo sẽ xuất hiện tại đây.
          </p>

          <Link
            to="/tim-kiem"
            className="mt-6 rounded-xl border border-neutral-200 px-5 py-2.5 text-sm font-semibold text-neutral-800 transition hover:bg-black hover:text-white"
          >
            Khám phá mọi người
          </Link>
        </motion.div>
      )}

      {/* Danh sách */}

      {!dangTai && danhSach.length > 0 && (
        <ul className="relative">
          <AnimatePresence mode="popLayout">
            {danhSach.map(function (thongBao) {
              return (
                <ThongBaoItem
                  key={thongBao.maThongBao}
                  thongBao={thongBao}
                  onDoc={xuLyDoc}
                  onXoa={xuLyXoa}
                />
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      {/* Tải thêm */}

      {!dangTai && danhSach.length > 0 && trangHienTai < tongSoTrang && (
        <div className="px-5 py-8 text-center">
          <button
            onClick={xuLyTaiThem}
            disabled={dangTaiThem}
            className="inline-flex min-w-40 items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-5 py-3 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-100 disabled:opacity-50"
          >
            {dangTaiThem ? (
              <>
                <LoaderCircle size={17} className="animate-spin" />
                Đang tải...
              </>
            ) : (
              "Tải thêm thông báo"
            )}
          </button>
        </div>
      )}
    </div>
  );
}

export default ThongBao;
