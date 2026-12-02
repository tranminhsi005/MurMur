import { useId, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";
import AuthShell from "../../components/layout/AuthShell";
import AlertBanner from "../../components/common/AlertBanner";

function DangNhap() {
  const { dangNhap } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();
  const formId = useId();

  const [duLieu, setDuLieu] = useState({
    diaChiEmail: "",
    matKhau: "",
  });

  const [hienMatKhau, setHienMatKhau] = useState(false);
  const [dangGui, setDangGui] = useState(false);
  const [thongBaoLoi, setThongBaoLoi] = useState("");

  function xuLyThayDoi(event) {
    const { name, value } = event.target;

    setDuLieu(function (duLieuCu) {
      return {
        ...duLieuCu,
        [name]: value,
      };
    });
  }

  async function xuLyDangNhap(event) {
    event.preventDefault();

    setThongBaoLoi("");
    setDangGui(true);

    try {
      await dangNhap(duLieu);

      const duongDanCu = location.state?.from?.pathname || "/bang-tin";

      navigate(duongDanCu, {
        replace: true,
      });
    } catch (error) {
      const duLieuLoi = error.response?.data;

      setThongBaoLoi(
        duLieuLoi?.thong_bao ||
          duLieuLoi?.detail ||
          duLieuLoi?.title ||
          "Đăng nhập không thành công. Vui lòng thử lại.",
      );
    } finally {
      setDangGui(false);
    }
  }

  return (
    <AuthShell
      eyebrow="A place to connect"
      headline="Mỗi suy nghĩ đều xứng đáng được lắng nghe."
      description="Chia sẻ câu chuyện, kết nối với mọi người và bắt đầu những cuộc trò chuyện mới."
    >
      <div className="mb-8">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-ink-subtle">
          Chào mừng quay trở lại
        </p>

        <h2 className="text-3xl font-extrabold tracking-tight text-ink-primary">
          Đăng nhập
        </h2>

        <p className="mt-2 text-sm text-ink-muted">
          Đăng nhập để tiếp tục sử dụng MurMur.
        </p>
      </div>

      <form onSubmit={xuLyDangNhap} className="space-y-5">
        <div>
          <label
            htmlFor={`${formId}-email`}
            className="mb-2 block text-sm font-semibold text-ink-secondary"
          >
            Địa chỉ email
          </label>

          <input
            id={`${formId}-email`}
            type="email"
            name="diaChiEmail"
            value={duLieu.diaChiEmail}
            onChange={xuLyThayDoi}
            placeholder="example@gmail.com"
            required
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="min-h-12 w-full rounded-xl border border-border-control bg-surface-subtle px-4 py-3 text-base text-ink-primary outline-none transition placeholder:text-ink-subtle focus:border-accent-solid focus:bg-surface-card sm:text-sm"
          />
        </div>

        <div>
          <label
            htmlFor={`${formId}-password`}
            className="mb-2 block text-sm font-semibold text-ink-secondary"
          >
            Mật khẩu
          </label>

          <div className="relative">
            <input
              id={`${formId}-password`}
              type={hienMatKhau ? "text" : "password"}
              name="matKhau"
              value={duLieu.matKhau}
              onChange={xuLyThayDoi}
              placeholder="Nhập mật khẩu"
              required
              autoComplete="current-password"
              className="min-h-12 w-full rounded-xl border border-border-control bg-surface-subtle py-3 pl-4 pr-12 text-base text-ink-primary outline-none transition placeholder:text-ink-subtle focus:border-accent-solid focus:bg-surface-card sm:text-sm"
            />

            <button
              type="button"
              onClick={function () {
                setHienMatKhau(!hienMatKhau);
              }}
              aria-label={hienMatKhau ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              aria-pressed={hienMatKhau}
              className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary"
            >
              {hienMatKhau ? (
                <EyeOff size={18} aria-hidden="true" />
              ) : (
                <Eye size={18} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {thongBaoLoi && <AlertBanner variant="error" message={thongBaoLoi} />}

        <button
          type="submit"
          disabled={dangGui}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent-solid py-3 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {dangGui ? (
            <>
              <LoaderCircle
                size={18}
                className="animate-spin"
                aria-hidden="true"
              />
              <span>Đang đăng nhập...</span>
            </>
          ) : (
            "Đăng nhập"
          )}
        </button>
      </form>

      <p className="mt-8 text-center text-sm text-ink-muted">
        Chưa có tài khoản?{" "}
        <Link
          to="/dang-ky"
          className="font-semibold text-ink-primary underline-offset-4 hover:underline"
        >
          Đăng ký ngay
        </Link>
      </p>
    </AuthShell>
  );
}

export default DangNhap;
