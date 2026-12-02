import { Link, NavLink } from "react-router-dom";

import { AnimatePresence, motion } from "motion/react";

import {
  Home,
  Search,
  Bell,
  MessageCircle,
  UserRound,
  Plus,
  LogOut,
  Moon,
  Sun,
} from "lucide-react";

import { useTheme } from "../../utils/theme";
import Avatar from "../common/Avatar";

const DUONG_CONG = [0.22, 1, 0.36, 1];

const nhomMuc = {
  an: {},
  hien: { transition: { staggerChildren: 0.05, delayChildren: 0.1 } },
};

const muc = {
  an: { opacity: 0, x: -14 },
  hien: { opacity: 1, x: 0, transition: { duration: 0.45, ease: DUONG_CONG } },
};

// Một mục điều hướng: nền trượt giữa các mục (layoutId), huy hiệu số nảy lên.
function MucDieuHuong({ to, icon: Icon, nhan, soLuong = 0 }) {
  return (
    <motion.div variants={muc}>
      <NavLink
        to={to}
        className={function ({ isActive }) {
          return `relative flex min-h-11 items-center rounded-xl px-4 py-2.5 transition-colors ${
            isActive
              ? "font-bold text-ink-primary"
              : "font-medium text-ink-muted hover:text-ink-primary"
          }`;
        }}
      >
        {function ({ isActive }) {
          return (
            <>
              {isActive && (
                <>
                  <motion.span
                    layoutId="nen-muc-sidebar"
                    className="absolute inset-0 rounded-xl border border-border-subtle bg-surface-card shadow-sm"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                  <motion.span
                    layoutId="vach-muc-sidebar"
                    className="murmur-indicator absolute -left-1 top-1/4 bottom-1/4 w-1 rounded-full bg-accent-solid"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                </>
              )}

              <motion.span
                className="relative z-10 flex w-full items-center gap-3.5"
                whileHover={{ x: 3 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
              >
                <Icon size={20} aria-hidden="true" />

                <span className="text-sm">{nhan}</span>

                <AnimatePresence>
                  {soLuong > 0 && (
                    <motion.span
                      key="huy-hieu"
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      transition={{
                        type: "spring",
                        stiffness: 500,
                        damping: 18,
                      }}
                      className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-solid px-1.5 text-[11px] font-bold tabular-nums text-on-accent"
                    >
                      {soLuong > 99 ? "99+" : soLuong}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.span>
            </>
          );
        }}
      </NavLink>
    </motion.div>
  );
}

// soThongBaoChuaDoc do AppLayout cấp (dùng chung với thanh điều hướng mobile).
function Sidebar({
  nguoiDung,
  soThongBaoChuaDoc = 0,
  onTaoBaiViet,
  onDangXuat,
}) {
  const { isDark, toggleTheme } = useTheme();

  const duongDanHoSo = nguoiDung?.tenDangNhap
    ? `/ho-so/${encodeURIComponent(nguoiDung.tenDangNhap)}`
    : "/ho-so";

  return (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <Link
        to="/bang-tin"
        className="mb-8 flex items-center gap-3 rounded-2xl px-2 py-1.5 transition hover:bg-surface-hover/60"
      >
        <div className="flex h-11 w-11 shrink-0 animate-wobble items-center justify-center rounded-2xl bg-accent-solid text-on-accent shadow-sm">
          <MessageCircle size={22} aria-hidden="true" />
        </div>

        <div className="min-w-0">
          <span className="block text-xl font-black tracking-tight text-ink-primary">
            MURMUR
          </span>

          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-subtle">
            Share your thoughts
          </p>
        </div>
      </Link>

      {/* Điều hướng */}
      <motion.nav
        aria-label="Điều hướng chính"
        className="space-y-1.5"
        variants={nhomMuc}
        initial="an"
        animate="hien"
      >
        <MucDieuHuong to="/bang-tin" icon={Home} nhan="Bảng tin" />

        <MucDieuHuong to="/tim-kiem" icon={Search} nhan="Tìm kiếm" />

        <MucDieuHuong
          to="/thong-bao"
          icon={Bell}
          nhan="Thông báo"
          soLuong={soThongBaoChuaDoc}
        />

        <MucDieuHuong to="/tin-nhan" icon={MessageCircle} nhan="Tin nhắn" />

        <MucDieuHuong to={duongDanHoSo} icon={UserRound} nhan="Trang cá nhân" />
      </motion.nav>

      {/* Tạo bài viết */}
      <motion.button
        type="button"
        onClick={onTaoBaiViet}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.97 }}
        className="mt-7 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent-solid px-4 py-3 text-sm font-semibold text-on-accent shadow-sm transition-colors hover:bg-accent-hover"
      >
        <Plus size={18} aria-hidden="true" />
        Tạo bài viết
      </motion.button>

      {/* Tài khoản & Tùy chọn giao diện */}
      <div className="mt-auto space-y-1.5 border-t border-border-subtle pt-4">
        <Link
          to={duongDanHoSo}
          className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-surface-hover"
        >
          <Avatar src={nguoiDung?.duongDanAnhDaiDien} name={nguoiDung?.hoTen} />

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-ink-primary">
              {nguoiDung?.hoTen}
            </p>

            <p className="truncate text-xs text-ink-subtle">
              @{nguoiDung?.tenDangNhap}
            </p>
          </div>
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          aria-pressed={isDark}
          className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary"
        >
          {isDark ? (
            <Sun size={18} aria-hidden="true" />
          ) : (
            <Moon size={18} aria-hidden="true" />
          )}
          <span>{isDark ? "Chế độ sáng" : "Chế độ tối"}</span>
        </button>

        <button
          type="button"
          onClick={onDangXuat}
          className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-muted transition hover:bg-danger-bg hover:text-danger-text"
        >
          <LogOut size={18} aria-hidden="true" />
          <span>Đăng xuất</span>
        </button>
      </div>
    </div>
  );
}

export default Sidebar;
