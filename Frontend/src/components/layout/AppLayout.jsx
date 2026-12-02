import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  Link,
  NavLink,
  useLocation,
  useNavigate,
  useOutlet,
} from "react-router-dom";

import { AnimatePresence, motion } from "motion/react";

import {
  Home,
  Search,
  Plus,
  Bell,
  LogOut,
  MessageCircle,
  UserRound,
  Moon,
  Sun,
  ArrowUpRight,
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import { useSoThongBaoChuaDoc } from "../../hooks/useSoThongBaoChuaDoc";
import { useTheme } from "../../utils/theme";

import Sidebar from "./Sidebar";
import Avatar from "../common/Avatar";

const DUONG_CONG = [0.22, 1, 0.36, 1];

// Thẻ cột phải hiện lần lượt (stagger).
const nhomThe = {
  an: {},
  hien: { transition: { staggerChildren: 0.1, delayChildren: 0.2 } },
};

const the = {
  an: { opacity: 0, y: 18 },
  hien: { opacity: 1, y: 0, transition: { duration: 0.55, ease: DUONG_CONG } },
};

function layTieuDeTrang(pathname) {
  if (pathname.startsWith("/bai-viet")) return "Bài viết";
  if (pathname.startsWith("/tim-kiem")) return "Tìm kiếm";
  if (pathname.startsWith("/thong-bao")) return "Thông báo";
  if (pathname.startsWith("/tin-nhan")) return "Tin nhắn";
  if (pathname.startsWith("/ho-so")) return "Trang cá nhân";
  return "Bảng tin";
}

// Mục điều hướng ở thanh dưới (mobile), có thanh chỉ báo trượt giữa các mục.
function MucDieuHuongDuoi({ to, icon: Icon, nhan, soLuong = 0 }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `relative flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 py-1 transition-colors ${
          isActive
            ? "text-ink-primary"
            : "text-ink-subtle hover:text-ink-primary"
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="chi-bao-dieu-huong-duoi"
              className="murmur-indicator absolute top-0 h-[3px] w-8 rounded-full bg-accent-solid"
              transition={{ type: "spring", stiffness: 500, damping: 35 }}
            />
          )}

          <motion.span whileTap={{ scale: 0.84 }} className="relative">
            <Icon size={21} aria-hidden="true" />

            <AnimatePresence>
              {soLuong > 0 && (
                <motion.span
                  key="huy-hieu"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 18 }}
                  className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-solid px-1 text-[9px] font-bold tabular-nums text-on-accent"
                >
                  {soLuong > 99 ? "99+" : soLuong}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.span>

          <span className="truncate text-[10px] font-semibold">{nhan}</span>
        </>
      )}
    </NavLink>
  );
}

function AppLayout() {
  const { nguoiDung, dangXuat } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Gọi một lần ở đây rồi truyền cho Sidebar (desktop) và thanh dưới (mobile).
  const soThongBaoChuaDoc = useSoThongBaoChuaDoc();

  // Trang con (ví dụ Bảng tin) đăng ký hàm mở modal "Tạo bài viết".
  const taoBaiVietRef = useRef(null);

  const dangKyTaoBaiViet = useCallback(function (hamMo) {
    taoBaiVietRef.current = hamMo;

    return function () {
      if (taoBaiVietRef.current === hamMo) {
        taoBaiVietRef.current = null;
      }
    };
  }, []);

  const nguCanh = useMemo(
    function () {
      return { dangKyTaoBaiViet };
    },
    [dangKyTaoBaiViet],
  );

  const outlet = useOutlet(nguCanh);

  function xuLyTaoBaiViet() {
    if (taoBaiVietRef.current) {
      taoBaiVietRef.current();
    } else {
      navigate("/bang-tin");
    }
  }

  function xuLyDangXuat() {
    dangXuat();
    navigate("/dang-nhap", { replace: true });
  }

  // Về đầu trang mỗi khi đổi trang.
  useEffect(
    function () {
      window.scrollTo({ top: 0, behavior: "instant" });
    },
    [pathname],
  );

  const duongDanHoSo = nguoiDung?.tenDangNhap
    ? `/ho-so/${encodeURIComponent(nguoiDung.tenDangNhap)}`
    : "/ho-so";

  const tieuDeTrang = layTieuDeTrang(pathname);
  const laTrangTinNhan = pathname === "/tin-nhan";

  return (
    <div className="relative min-h-screen bg-surface-canvas text-ink-primary">
      {/* Nền động Ambient Glow */}
      <div className="bg-ambient" aria-hidden="true">
        <i></i>
        <i></i>
      </div>

      <div className="relative z-10 mx-auto grid min-h-screen max-w-[1280px] grid-cols-1 gap-6 px-0 md:px-4 lg:grid-cols-[224px_minmax(0,680px)] xl:grid-cols-[224px_minmax(0,680px)_288px]">
        {/* Sidebar Desktop */}
        <motion.aside
          className="sticky top-0 hidden h-screen py-7 lg:block"
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.6, ease: DUONG_CONG }}
        >
          <Sidebar
            nguoiDung={nguoiDung}
            soThongBaoChuaDoc={soThongBaoChuaDoc}
            onTaoBaiViet={xuLyTaoBaiViet}
            onDangXuat={xuLyDangXuat}
          />
        </motion.aside>

        {/* Khu vực nội dung */}
        <main
          className={`min-h-screen min-w-0 border-x border-border-subtle bg-surface-card ${
            laTrangTinNhan
              ? "pb-[calc(4.25rem+env(safe-area-inset-bottom,0px))] lg:pb-0"
              : "pb-[calc(5.75rem+env(safe-area-inset-bottom,0px))] lg:pb-8"
          }`}
        >
          {/* Header ngữ cảnh */}
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border-subtle bg-surface-header px-4 backdrop-blur-lg sm:px-5">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                to="/bang-tin"
                aria-label="Về Bảng tin MurMur"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-solid text-on-accent lg:hidden"
              >
                <MessageCircle size={18} aria-hidden="true" />
              </Link>

              <h1 className="truncate text-base font-extrabold tracking-tight text-ink-primary sm:text-lg">
                {tieuDeTrang}
              </h1>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <motion.button
                type="button"
                onClick={xuLyTaoBaiViet}
                whileTap={{ scale: 0.94 }}
                className="flex min-h-10 items-center gap-1.5 rounded-full bg-accent-solid px-3.5 py-2 text-xs font-semibold text-on-accent transition hover:bg-accent-hover lg:hidden"
              >
                <Plus size={15} aria-hidden="true" />
                <span>Viết bài</span>
              </motion.button>

              <motion.button
                type="button"
                onClick={toggleTheme}
                whileTap={{ scale: 0.9 }}
                aria-label={
                  isDark ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"
                }
                title={isDark ? "Chế độ sáng" : "Chế độ tối"}
                className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary lg:hidden"
              >
                {isDark ? (
                  <Sun size={18} aria-hidden="true" />
                ) : (
                  <Moon size={18} aria-hidden="true" />
                )}
              </motion.button>

              <motion.button
                type="button"
                onClick={xuLyDangXuat}
                whileTap={{ scale: 0.9 }}
                aria-label="Đăng xuất"
                title="Đăng xuất"
                className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted transition hover:bg-danger-bg hover:text-danger-text lg:hidden"
              >
                <LogOut size={18} aria-hidden="true" />
              </motion.button>

              <Link
                to={duongDanHoSo}
                className="hidden items-center gap-2 rounded-full py-1 pl-1.5 pr-3 transition hover:bg-surface-hover sm:flex"
              >
                <Avatar
                  src={nguoiDung?.duongDanAnhDaiDien}
                  name={nguoiDung?.hoTen}
                  size="h-8 w-8"
                />

                <span className="max-w-32 truncate text-xs font-semibold text-ink-secondary">
                  {nguoiDung?.hoTen}
                </span>
              </Link>
            </div>
          </header>

          {/* Nội dung trang */}
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: 10 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { duration: 0.24, ease: DUONG_CONG },
              }}
              exit={{
                opacity: 0,
                y: -6,
                transition: { duration: 0.14, ease: "easeIn" },
              }}
            >
              {outlet}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Right Sidebar */}
        <aside className="sticky top-0 hidden h-screen py-7 xl:block">
          <motion.div
            className="space-y-4"
            variants={nhomThe}
            initial="an"
            animate="hien"
          >
            {/* Giới thiệu MurMur */}
            <motion.div
              variants={the}
              className="rounded-2xl border border-border-subtle bg-surface-card p-5"
            >
              <div className="mb-3 flex items-center gap-2">
                <MessageCircle
                  size={18}
                  className="text-ink-primary"
                  aria-hidden="true"
                />
                <h2 className="text-sm font-bold text-ink-primary">
                  Về MurMur
                </h2>
              </div>

              <p className="text-sm leading-6 text-ink-muted">
                Không gian tối giản để chia sẻ suy nghĩ, kết nối với mọi người
                và trò chuyện theo thời gian thực.
              </p>

              <div className="mt-4 rounded-xl border border-border-subtle bg-surface-subtle p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle">
                  Triết lý cộng đồng
                </p>

                <p className="mt-1.5 text-sm font-semibold leading-6 text-ink-primary">
                  Mỗi suy nghĩ đều xứng đáng được lắng nghe.
                </p>
              </div>
            </motion.div>

            {/* Tài khoản & Lối tắt */}
            <motion.div
              variants={the}
              className="rounded-2xl border border-border-subtle bg-surface-card p-5"
            >
              <h2 className="text-sm font-bold text-ink-primary">
                Tài khoản của bạn
              </h2>

              <Link
                to={duongDanHoSo}
                className="mt-3.5 flex items-center gap-3 rounded-xl p-2 transition hover:bg-surface-hover"
              >
                <Avatar
                  src={nguoiDung?.duongDanAnhDaiDien}
                  name={nguoiDung?.hoTen}
                  size="h-11 w-11"
                />

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-ink-primary">
                    {nguoiDung?.hoTen}
                  </p>

                  <p className="truncate text-xs text-ink-subtle">
                    @{nguoiDung?.tenDangNhap}
                  </p>
                </div>
              </Link>

              <div className="mt-3 space-y-1 border-t border-border-subtle pt-3">
                {[
                  { to: duongDanHoSo, label: "Xem hồ sơ cá nhân" },
                  { to: "/tim-kiem", label: "Khám phá mọi người" },
                  { to: "/tin-nhan", label: "Mở tin nhắn" },
                ].map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="flex min-h-9 items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary"
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight size={14} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </motion.div>

            <motion.p
              variants={the}
              className="px-2 text-xs leading-5 text-ink-subtle"
            >
              © 2026 MurMur · Editorial Monochrome
            </motion.p>
          </motion.div>
        </aside>
      </div>

      {/* Mobile Bottom Navigation (5 mục cân đối) */}
      <motion.nav
        aria-label="Điều hướng di động"
        className="fixed bottom-0 left-0 right-0 z-40 flex items-center border-t border-border-subtle bg-surface-header px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 backdrop-blur-lg lg:hidden"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.55, ease: DUONG_CONG }}
      >
        <MucDieuHuongDuoi to="/bang-tin" icon={Home} nhan="Bảng tin" />

        <MucDieuHuongDuoi to="/tim-kiem" icon={Search} nhan="Tìm kiếm" />

        <MucDieuHuongDuoi
          to="/thong-bao"
          icon={Bell}
          nhan="Thông báo"
          soLuong={soThongBaoChuaDoc}
        />

        <MucDieuHuongDuoi to="/tin-nhan" icon={MessageCircle} nhan="Tin nhắn" />

        <MucDieuHuongDuoi to={duongDanHoSo} icon={UserRound} nhan="Cá nhân" />
      </motion.nav>
    </div>
  );
}

export default AppLayout;
