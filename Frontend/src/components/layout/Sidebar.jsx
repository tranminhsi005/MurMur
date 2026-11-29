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
} from "lucide-react";

import Avatar from "../common/Avatar";

import { useSoThongBaoChuaDoc } from "../../hooks/useSoThongBaoChuaDoc";

const DUONG_CONG = [0.22, 1, 0.36, 1];

const nhomMuc = {
  an: {},
  hien: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } },
};

const muc = {
  an: { opacity: 0, x: -16 },
  hien: { opacity: 1, x: 0, transition: { duration: 0.5, ease: DUONG_CONG } },
};

// Một mục điều hướng: nền xám trượt giữa các mục (layoutId), huy hiệu số nảy lên.
function MucDieuHuong({ to, icon: Icon, nhan, soLuong = 0 }) {
  return (
    <motion.div variants={muc}>
      <NavLink
        to={to}
        className={function ({ isActive }) {
          return `relative flex items-center rounded-xl px-4 py-3 transition-colors ${
            isActive
              ? "font-bold text-neutral-950"
              : "text-neutral-500 hover:text-black"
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
                    className="absolute inset-0 rounded-xl bg-neutral-100 shadow-sm"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                  <motion.span
                    layoutId="vach-muc-sidebar"
                    className="absolute -left-1 top-1/4 bottom-1/4 w-1 rounded-full bg-black"
                    transition={{ type: "spring", stiffness: 500, damping: 38 }}
                  />
                </>
              )}

              <motion.span
                className="relative z-10 flex w-full items-center gap-4"
                whileHover={{ x: 4 }}
                transition={{ type: "spring", stiffness: 400, damping: 25 }}
              >
                <Icon size={21} />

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
                      className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1.5 text-[11px] font-bold text-white"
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

function Sidebar({ nguoiDung, onTaoBaiViet, onDangXuat }) {
  const soThongBaoChuaDoc = useSoThongBaoChuaDoc();

  return (
    <div className="flex h-full flex-col">
      {/* Logo */}

      <div className="mb-10 flex items-center gap-3 px-3">
        <div className="flex h-11 w-11 animate-wobble items-center justify-center rounded-2xl bg-black text-white">
          <MessageCircle size={24} />
        </div>

        <div>
          <h1 className="text-xl font-black tracking-tight text-black">
            MURMUR
          </h1>

          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-neutral-400">
            Share your thoughts
          </p>
        </div>
      </div>

      {/* Điều hướng */}

      <motion.nav
        className="space-y-2"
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

        <MucDieuHuong
          to={`/ho-so/${encodeURIComponent(nguoiDung?.tenDangNhap || "")}`}
          icon={UserRound}
          nhan="Trang cá nhân"
        />
      </motion.nav>

      {/* Tạo bài viết */}

      <motion.button
        onClick={onTaoBaiViet}
        whileHover={{ y: -2 }}
        whileTap={{ scale: 0.97 }}
        className="mt-8 flex w-full items-center justify-center gap-2 rounded-xl bg-black px-4 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800"
      >
        <Plus size={19} />
        Tạo bài viết
      </motion.button>

      {/* Tài khoản */}

      <div className="mt-auto border-t border-neutral-200 pt-5">
        <Link
          to={
            nguoiDung?.tenDangNhap
              ? `/ho-so/${encodeURIComponent(nguoiDung.tenDangNhap)}`
              : "/ho-so"
          }
          className="flex items-center gap-3 rounded-xl px-2 py-2 transition hover:bg-neutral-100"
        >
          <Avatar src={nguoiDung?.duongDanAnhDaiDien} name={nguoiDung?.hoTen} />

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-neutral-900">
              {nguoiDung?.hoTen}
            </p>

            <p className="truncate text-xs text-neutral-500">
              @{nguoiDung?.tenDangNhap}
            </p>
          </div>
        </Link>

        <button
          onClick={onDangXuat}
          className="mt-4 flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-neutral-500 transition hover:bg-neutral-100 hover:text-black"
        >
          <LogOut size={19} />
          Đăng xuất
        </button>
      </div>
    </div>
  );
}

export default Sidebar;
