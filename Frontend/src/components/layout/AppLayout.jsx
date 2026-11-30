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
} from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";

import { useSoThongBaoChuaDoc } from "../../hooks/useSoThongBaoChuaDoc";

import Sidebar from "./Sidebar";

import Avatar from "../common/Avatar";

const DUONG_CONG = [0.22, 1, 0.36, 1];

// Thẻ cột phải hiện lần lượt (stagger).
const nhomThe = {
  an: {},
  hien: { transition: { staggerChildren: 0.12, delayChildren: 0.25 } },
};

const the = {
  an: { opacity: 0, y: 24 },
  hien: { opacity: 1, y: 0, transition: { duration: 0.7, ease: DUONG_CONG } },
};

// Mục điều hướng ở thanh dưới (mobile), có thanh chỉ báo trượt giữa các mục.
// soLuong > 0 thì hiện huy hiệu số trên biểu tượng.
function MucDieuHuongDuoi({ to, icon: Icon, nhan, soLuong = 0 }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `relative flex min-w-0 flex-1 flex-col items-center gap-1 py-1 transition-colors ${
          isActive ? "text-black" : "text-neutral-500"
        }`
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="chi-bao-dieu-huong-duoi"
              className="absolute -top-3 h-[3px] w-8 rounded-full bg-black"
              transition={{ type: "spring", stiffness: 500, damping: 35 }}
            />
          )}

          <motion.span whileTap={{ scale: 0.8 }} className="relative">
            <Icon size={22} />

            <AnimatePresence>
              {soLuong > 0 && (
                <motion.span
                  key="huy-hieu"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 18 }}
                  className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-black px-1 text-[9px] font-bold text-white"
                >
                  {soLuong > 99 ? "99+" : soLuong}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.span>

          <span className="text-[10px] font-semibold">{nhan}</span>
        </>
      )}
    </NavLink>
  );
}

function AppLayout() {
  const { nguoiDung, dangXuat } = useAuth();

  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Gọi một lần ở đây rồi truyền cho Sidebar (desktop) và thanh dưới (mobile).
  const soThongBaoChuaDoc = useSoThongBaoChuaDoc();

  // ------------------------------------------------------------
  // Trang con (ví dụ Bảng tin) đăng ký hàm mở modal "Tạo bài viết".
  // Nếu trang hiện tại không đăng ký thì chuyển về Bảng tin.
  // ------------------------------------------------------------
  const taoBaiVietRef = useRef(null);

  const dangKyTaoBaiViet = useCallback(function (hamMo) {
    taoBaiVietRef.current = hamMo;

    // Trả về hàm dọn dẹp để dùng thẳng trong useEffect.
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

  // useOutlet(nguCanh): trang con lấy được qua useOutletContext().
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

  return (
    <div className="relative min-h-screen bg-[#f7f7f7]">
      {/* Nền động Ambient Glow từ file mẫu */}
      <div className="bg-ambient" aria-hidden>
        <i></i>
        <i></i>
      </div>

      <div className="relative z-10 mx-auto grid min-h-screen max-w-[1280px] grid-cols-1 gap-6 px-0 md:px-4 lg:grid-cols-[220px_minmax(0,680px)] xl:grid-cols-[220px_minmax(0,680px)_280px]">
        {/* Sidebar Desktop */}
        <motion.aside
          className="sticky top-0 hidden h-screen py-7 lg:block"
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.7, ease: DUONG_CONG }}
        >
          <Sidebar
            nguoiDung={nguoiDung}
            soThongBaoChuaDoc={soThongBaoChuaDoc}
            onTaoBaiViet={xuLyTaoBaiViet}
            onDangXuat={xuLyDangXuat}
          />
        </motion.aside>

        {/* Khu vực nội dung */}
        <main className="min-h-screen min-w-0 border-x border-neutral-100 bg-white pb-24 md:pb-8">
          {/* Header */}
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-neutral-100 bg-white/90 px-5 backdrop-blur-lg">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-black text-white lg:hidden">
                <MessageCircle size={19} />
              </div>

              <h1 className="text-lg font-bold tracking-tight text-neutral-950">
                MurMur
              </h1>
            </div>

            <div className="flex items-center gap-3">
              <motion.button
                type="button"
                onClick={xuLyTaoBaiViet}
                whileTap={{ scale: 0.94 }}
                className="flex items-center gap-2 rounded-full bg-black px-4 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 lg:hidden"
              >
                <Plus size={16} />
                Viết bài
              </motion.button>

              <motion.button
                type="button"
                onClick={xuLyDangXuat}
                whileTap={{ scale: 0.9 }}
                aria-label="Đăng xuất"
                title="Đăng xuất"
                className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-black lg:hidden"
              >
                <LogOut size={18} />
              </motion.button>

              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{
                  type: "spring",
                  stiffness: 400,
                  damping: 20,
                  delay: 0.3,
                }}
              >
                <Link
                  to={duongDanHoSo}
                  className="hidden items-center gap-2 sm:flex rounded-full py-1 px-2 transition hover:bg-neutral-100"
                >
                  <Avatar
                    src={nguoiDung?.duongDanAnhDaiDien}
                    name={nguoiDung?.hoTen}
                    size="h-8 w-8"
                  />

                  <span className="max-w-32 truncate text-xs font-semibold text-neutral-700">
                    {nguoiDung?.hoTen}
                  </span>
                </Link>
              </motion.div>
            </div>
          </header>

          {/* Nội dung trang: animation vào / ra khi đổi route.
              key={pathname} giúp AnimatePresence nhận biết đã sang trang mới. */}
          <AnimatePresence mode="wait">
            <motion.div
              key={pathname}
              initial={{
                opacity: 0,
                y: 22,
                scale: 0.985,
                filter: "blur(6px)",
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                filter: "blur(0px)",
                transition: { duration: 0.55, ease: DUONG_CONG },
              }}
              exit={{
                opacity: 0,
                y: -12,
                scale: 0.99,
                filter: "blur(4px)",
                transition: { duration: 0.22, ease: "easeIn" },
              }}
            >
              {outlet}
            </motion.div>
          </AnimatePresence>
        </main>

        {/* Right Sidebar */}
        <aside className="sticky top-0 hidden h-screen py-8 xl:block">
          <motion.div
            className="space-y-5"
            variants={nhomThe}
            initial="an"
            animate="hien"
          >
            {/* Giới thiệu MurMur */}
            <motion.div
              variants={the}
              className="rounded-2xl border border-neutral-200 bg-white p-5"
            >
              <div className="mb-4 flex items-center gap-2">
                <MessageCircle size={19} className="text-black" />

                <h2 className="font-bold text-neutral-900">Về MurMur</h2>
              </div>

              <p className="text-sm leading-7 text-neutral-500">
                MurMur là không gian để chia sẻ suy nghĩ, kết nối với mọi người
                và bắt đầu những cuộc trò chuyện mới.
              </p>

              <div className="mt-5 rounded-xl bg-neutral-50 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Một cộng đồng
                </p>

                <p className="mt-2 text-sm font-semibold leading-6 text-neutral-900">
                  Mỗi suy nghĩ đều xứng đáng được lắng nghe.
                </p>
              </div>
            </motion.div>

            {/* Tài khoản */}
            <motion.div
              variants={the}
              className="rounded-2xl border border-neutral-200 bg-white p-5"
            >
              <h2 className="font-bold text-neutral-900">Tài khoản của bạn</h2>

              <Link
                to={duongDanHoSo}
                className="mt-4 flex items-center gap-3 rounded-xl p-2 transition hover:bg-neutral-100"
              >
                <Avatar
                  src={nguoiDung?.duongDanAnhDaiDien}
                  name={nguoiDung?.hoTen}
                  size="h-12 w-12"
                />

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-neutral-900">
                    {nguoiDung?.hoTen}
                  </p>

                  <p className="truncate text-xs text-neutral-500">
                    @{nguoiDung?.tenDangNhap}
                  </p>
                </div>
              </Link>

              <p className="mt-4 text-xs leading-6 text-neutral-400">
                Hoàn thiện hồ sơ và kết nối với mọi người khi các chức năng cá
                nhân được triển khai.
              </p>
            </motion.div>

            <motion.p
              variants={the}
              className="px-2 text-xs leading-6 text-neutral-400"
            >
              © 2026 MurMur
              <br />
              Một sản phẩm mạng xã hội mini.
            </motion.p>
          </motion.div>
        </aside>
      </div>

      {/* Mobile Bottom Navigation */}
      <motion.nav
        className="fixed bottom-0 left-0 right-0 z-40 flex items-center border-t border-neutral-200 bg-white/95 px-1 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-lg lg:hidden"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        transition={{ duration: 0.7, ease: DUONG_CONG }}
      >
        <MucDieuHuongDuoi to="/bang-tin" icon={Home} nhan="Bảng tin" />

        <MucDieuHuongDuoi to="/tim-kiem" icon={Search} nhan="Tìm kiếm" />

        <motion.button
          type="button"
          onClick={xuLyTaoBaiViet}
          whileTap={{ scale: 0.88, rotate: 90 }}
          className="mx-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-black text-white"
          aria-label="Tạo bài viết"
        >
          <Plus size={23} />
        </motion.button>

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
