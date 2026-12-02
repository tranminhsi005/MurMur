import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import {
  Bell,
  CheckCheck,
  Heart,
  LoaderCircle,
  MessageCircle,
  Share2,
  Smile,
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
import { cungMa } from "../utils/camXuc";
import Avatar from "../components/common/Avatar";
import AlertBanner from "../components/common/AlertBanner";
import EmptyState from "../components/common/EmptyState";

const KICH_THUOC_TRANG = 20;
const DUONG_CONG = [0.22, 1, 0.36, 1];

// Biểu tượng nhỏ gắn vào avatar theo loại thông báo của backend.
const BIEU_TUONG_LOAI = {
  theo_doi: UserPlus,
  thich_bai_viet: Heart,
  binh_luan_bai_viet: MessageCircle,
  tra_loi_binh_luan: MessageCircle,
  cam_xuc_binh_luan: Smile,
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
  const reducedMotion = useReducedMotion();
  const giaTriDong = useMotionValue(0);

  const lamTron = useTransform(giaTriDong, function (v) {
    return Math.round(v);
  });

  useEffect(
    function () {
      const dieuKhien = animate(giaTriDong, giaTri, {
        duration: reducedMotion ? 0 : 0.85,
        ease: DUONG_CONG,
      });

      return function () {
        dieuKhien.stop();
      };
    },
    [giaTri, giaTriDong, reducedMotion],
  );

  return <motion.span>{lamTron}</motion.span>;
}

function ThongBaoSkeleton() {
  return (
    <div className="flex animate-pulse items-center gap-4 border-b border-border-subtle px-4 py-4 sm:px-5">
      <div className="h-11 w-11 rounded-full bg-surface-subtle" />

      <div className="flex-1 space-y-2">
        <div className="h-3 w-3/4 rounded bg-surface-subtle" />
        <div className="h-3 w-1/4 rounded bg-surface-subtle" />
      </div>
    </div>
  );
}

function ThongBaoItem({ thongBao, onMo, onXoa }) {
  const BieuTuong = BIEU_TUONG_LOAI[thongBao.loaiThongBao] || Bell;

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: 32, transition: { duration: 0.2 } }}
      transition={{ duration: 0.4, ease: DUONG_CONG }}
      onClick={function () {
        onMo(thongBao);
      }}
      className={`group flex cursor-pointer items-center gap-3.5 border-b border-border-subtle px-4 py-4 transition-colors sm:px-5 ${
        thongBao.daDoc
          ? "hover:bg-surface-subtle/50"
          : "border-l-[3px] border-l-accent-solid bg-surface-subtle/75 hover:bg-surface-hover"
      }`}
    >
      <div className="relative shrink-0">
        <Avatar
          src={thongBao.duongDanAnhDaiDien}
          name={thongBao.hoTenNguoiThucHien}
          size="h-11 w-11"
        />

        <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-accent-solid text-on-accent ring-2 ring-surface-card">
          <BieuTuong size={11} aria-hidden="true" />
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-sm leading-6 text-ink-secondary">
          <Link
            to={`/ho-so/${encodeURIComponent(thongBao.tenNguoiThucHien)}`}
            onClick={function (e) {
              e.stopPropagation();
            }}
            className="font-bold text-ink-primary underline-offset-4 hover:underline"
          >
            {thongBao.hoTenNguoiThucHien}
          </Link>{" "}
          {thongBao.noiDungHienThi}
        </p>

        <p className="mt-0.5 text-xs text-ink-subtle">
          {thoiGianTuongDoi(thongBao.ngayTao)}
        </p>
      </div>

      {!thongBao.daDoc && (
        <motion.span
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 500, damping: 18 }}
          className="murmur-indicator h-2.5 w-2.5 shrink-0 rounded-full bg-accent-solid"
          title="Chưa đọc"
          aria-label="Thông báo chưa đọc"
        />
      )}

      <button
        type="button"
        onClick={function (e) {
          e.stopPropagation();
          onXoa(thongBao);
        }}
        title="Xóa thông báo"
        aria-label="Xóa thông báo"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-danger-bg hover:text-danger-text focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </motion.li>
  );
}

function ThongBao() {
  const navigate = useNavigate();
  const [tab, setTab] = useState("tat-ca");
  const [danhSach, setDanhSach] = useState([]);
  const [trangHienTai, setTrangHienTai] = useState(1);
  const [tongSoTrang, setTongSoTrang] = useState(0);

  const [tongTab, setTongTab] = useState(0);
  const [tongTatCa, setTongTatCa] = useState(0);
  const [soChuaDoc, setSoChuaDoc] = useState(0);

  const [dangTai, setDangTai] = useState(true);
  const [dangTaiThem, setDangTaiThem] = useState(false);
  const [thongBaoLoi, setThongBaoLoi] = useState("");
  const [lanTaiLai, setLanTaiLai] = useState(0);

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

  useHub({
    NewNotification: function (thongBaoMoi) {
      if (!thongBaoMoi?.maThongBao) {
        return;
      }

      setDanhSach(function (cu) {
        if (
          cu.some((x) => cungMa(x.maThongBao, thongBaoMoi.maThongBao))
        ) {
          return cu;
        }

        return [thongBaoMoi, ...cu];
      });

      setTongTab((n) => n + 1);
      setTongTatCa((n) => n + 1);
    },

    NotificationRead: function (duLieu) {
      const maThongBao = duLieu?.maThongBao ?? duLieu?.MaThongBao;
      if (!maThongBao) {
        return;
      }

      if (tab === "chua-doc") {
        setDanhSach((cu) =>
          cu.filter((x) => !cungMa(x.maThongBao, maThongBao)),
        );
        setTongTab((n) => Math.max(0, n - 1));
      } else {
        setDanhSach((cu) =>
          cu.map((x) =>
            cungMa(x.maThongBao, maThongBao) ? { ...x, daDoc: true } : x,
          ),
        );
      }
    },

    AllNotificationsRead: function () {
      setSoChuaDoc(0);
      if (tab === "chua-doc") {
        setDanhSach([]);
        setTongTab(0);
      } else {
        setDanhSach((cu) => cu.map((x) => ({ ...x, daDoc: true })));
      }
    },

    NotificationDeleted: function (duLieu) {
      const maThongBao = duLieu?.maThongBao ?? duLieu?.MaThongBao;
      if (!maThongBao) {
        return;
      }

      setDanhSach((cu) => cu.filter((x) => !cungMa(x.maThongBao, maThongBao)));
      setTongTab((n) => Math.max(0, n - 1));
      setTongTatCa((n) => Math.max(0, n - 1));
    },

    UnreadNotificationCountChanged: function (duLieu) {
      setSoChuaDoc(duLieu?.soThongBaoChuaDoc ?? duLieu?.SoThongBaoChuaDoc ?? 0);
    },
  });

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

  function xuLyMoThongBao(thongBao) {
    if (!thongBao.daDoc) {
      xuLyDoc(thongBao);
    }

    if (thongBao.loaiThongBao === "theo_doi" && thongBao.tenNguoiThucHien) {
      navigate(`/ho-so/${encodeURIComponent(thongBao.tenNguoiThucHien)}`);
      return;
    }

    if (thongBao.maBaiViet) {
      const thamSo = thongBao.maBinhLuan
        ? `?binhLuan=${encodeURIComponent(thongBao.maBinhLuan)}`
        : "";
      navigate(`/bai-viet/${thongBao.maBaiViet}${thamSo}`);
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

  const cacTab = [
    { ma: "tat-ca", nhan: "Tất cả" },
    { ma: "chua-doc", nhan: "Chưa đọc" },
  ];

  return (
    <div>
      {/* Tiêu đề */}
      <section className="flex flex-wrap items-start justify-between gap-4 px-4 pb-5 pt-6 sm:px-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ink-subtle">
            Activity
          </p>

          <h2 className="mt-1.5 text-2xl font-black tracking-tight text-ink-primary">
            Thông báo
          </h2>

          <p className="mt-1 max-w-md text-sm leading-6 text-ink-muted">
            Theo dõi những tương tác mới nhất của mọi người với bạn trên MurMur.
          </p>
        </div>

        <motion.button
          type="button"
          onClick={xuLyDocTatCa}
          disabled={soChuaDoc === 0}
          whileTap={{ scale: 0.94 }}
          className="flex min-h-10 shrink-0 items-center gap-2 rounded-xl border border-border-control bg-surface-card px-3.5 py-2 text-xs font-semibold text-ink-primary transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          <CheckCheck size={15} aria-hidden="true" />
          <span>Đọc tất cả</span>
        </motion.button>
      </section>

      {/* Thống kê */}
      <div className="grid grid-cols-2 gap-3 px-4 pb-6 sm:flex sm:px-5">
        {[
          { nhan: "Tổng thông báo", giaTri: tongTatCa },
          { nhan: "Chưa đọc", giaTri: soChuaDoc },
        ].map(function (o, i) {
          return (
            <motion.div
              key={o.nhan}
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{
                duration: 0.45,
                ease: DUONG_CONG,
                delay: 0.08 + i * 0.06,
              }}
              className="rounded-2xl border border-border-subtle bg-surface-subtle/50 px-4 py-3 sm:min-w-36"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-ink-subtle">
                {o.nhan}
              </p>

              <p className="mt-1 text-2xl font-black tabular-nums text-ink-primary">
                <SoDem giaTri={o.giaTri} />
              </p>
            </motion.div>
          );
        })}
      </div>

      {/* Tab Tất cả / Chưa đọc */}
      <div
        role="tablist"
        aria-label="Lọc thông báo"
        className="flex border-y border-border-subtle"
      >
        {cacTab.map(function (t) {
          const dangChon = tab === t.ma;

          return (
            <button
              key={t.ma}
              type="button"
              role="tab"
              aria-selected={dangChon}
              onClick={function () {
                setTab(t.ma);
              }}
              className={`relative min-h-12 flex-1 py-3.5 text-sm font-bold transition-colors ${
                dangChon
                  ? "text-ink-primary"
                  : "text-ink-subtle hover:text-ink-secondary"
              }`}
            >
              {t.nhan}

              {dangChon && (
                <motion.span
                  layoutId="gach-chan-tab-thong-bao"
                  className="murmur-indicator absolute inset-x-6 bottom-0 h-[3px] rounded-full bg-accent-solid"
                  transition={{ type: "spring", stiffness: 500, damping: 35 }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Hoạt động gần đây */}
      <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3.5 sm:px-5">
        <div>
          <h3 className="text-sm font-bold text-ink-primary">
            Hoạt động gần đây
          </h3>

          <p className="mt-0.5 text-xs tabular-nums text-ink-subtle">
            Hiển thị {danhSach.length} / {tongTab} thông báo
          </p>
        </div>

        <Bell size={17} className="text-ink-subtle" aria-hidden="true" />
      </div>

      {/* Lỗi */}
      {thongBaoLoi && (
        <div className="px-4 pt-4 sm:px-5">
          <AlertBanner
            variant="error"
            message={thongBaoLoi}
            onRetry={function () {
              setLanTaiLai((n) => n + 1);
            }}
          />
        </div>
      )}

      {/* Skeleton */}
      {dangTai && (
        <div role="status" aria-busy="true" aria-label="Đang tải thông báo">
          <ThongBaoSkeleton />
          <ThongBaoSkeleton />
          <ThongBaoSkeleton />
        </div>
      )}

      {/* Trống */}
      {!dangTai && !thongBaoLoi && danhSach.length === 0 && (
        <EmptyState
          icon={Bell}
          title={
            tab === "chua-doc"
              ? "Bạn đã đọc hết thông báo"
              : "Chưa có thông báo nào"
          }
          description="Khi có người theo dõi, thích, bình luận hoặc chia sẻ bài viết của bạn, thông báo sẽ xuất hiện tại đây."
          action={
            <Link
              to="/tim-kiem"
              className="inline-flex min-h-10 items-center rounded-xl border border-border-control bg-surface-card px-5 py-2 text-sm font-semibold text-ink-primary transition hover:bg-accent-solid hover:text-on-accent"
            >
              Khám phá mọi người
            </Link>
          }
        />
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
                  onMo={xuLyMoThongBao}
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
            type="button"
            onClick={xuLyTaiThem}
            disabled={dangTaiThem}
            className="inline-flex min-h-11 min-w-44 items-center justify-center gap-2 rounded-xl border border-border-control bg-surface-card px-5 py-2.5 text-sm font-semibold text-ink-primary transition hover:bg-surface-hover disabled:opacity-50"
          >
            {dangTaiThem ? (
              <>
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                  aria-hidden="true"
                />
                <span>Đang tải...</span>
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
