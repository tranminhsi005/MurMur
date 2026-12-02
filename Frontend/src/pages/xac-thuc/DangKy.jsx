import { useContext, useEffect, useId, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  OTPInput,
  OTPInputContext,
  REGEXP_ONLY_DIGITS,
} from "@animate-ui/react/primitives/input-otp";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LoaderCircle,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { guiOtpDangKy, xacThucOtpDangKy } from "../../api/xacThucApi";
import { useAuth } from "../../contexts/AuthContext";
import AuthShell from "../../components/layout/AuthShell";
import AlertBanner from "../../components/common/AlertBanner";

function OTPInputGroup({ children }) {
  return <div className="flex items-center gap-1.5 sm:gap-2">{children}</div>;
}

function OTPInputSlot({ index }) {
  const context = useContext(OTPInputContext);
  const slot = context?.slots?.[index] || {};

  return (
    <div
      data-active={slot.isActive}
      className="relative flex h-12 w-10 items-center justify-center rounded-xl border border-border-control bg-surface-subtle text-xl font-bold tabular-nums text-ink-primary transition data-[active=true]:border-accent-solid data-[active=true]:bg-surface-card data-[active=true]:ring-2 data-[active=true]:ring-accent-solid/20 sm:h-14 sm:w-12 sm:text-2xl"
    >
      {slot.char}
      {slot.hasFakeCaret && (
        <span className="h-6 w-px animate-pulse bg-accent-solid" />
      )}
    </div>
  );
}

function DangKy() {
  const navigate = useNavigate();
  const { capNhatPhien } = useAuth();
  const formId = useId();

  // Chỉ lưu email trong sessionStorage để
  // người dùng vẫn có thể xác thực nếu tải lại trang.
  const [emailDangKy, setEmailDangKy] = useState(function () {
    return sessionStorage.getItem("murmur:dangKyEmail") || "";
  });

  const [buoc, setBuoc] = useState(function () {
    const email = sessionStorage.getItem("murmur:dangKyEmail");

    return email ? "otp" : "thong-tin";
  });

  // Thông tin đăng ký.
  const [duLieuDangKy, setDuLieuDangKy] = useState(function () {
    return {
      tenDangNhap: "",
      diaChiEmail: sessionStorage.getItem("murmur:dangKyEmail") || "",
      hoTen: "",
      matKhau: "",
      xacNhanMatKhau: "",
    };
  });

  // Mã OTP.
  const [maOtp, setMaOtp] = useState("");

  // Đếm thời gian chờ gửi lại OTP.
  const [thoiGianCho, setThoiGianCho] = useState(0);

  // Trạng thái loading.
  const [dangGuiOtp, setDangGuiOtp] = useState(false);
  const [dangXacThuc, setDangXacThuc] = useState(false);

  // Hiển thị mật khẩu.
  const [hienMatKhau, setHienMatKhau] = useState(false);
  const [hienXacNhanMatKhau, setHienXacNhanMatKhau] = useState(false);

  // Thông báo.
  const [thongBaoLoi, setThongBaoLoi] = useState("");
  const [thongBaoThanhCong, setThongBaoThanhCong] = useState("");

  function layThongBaoLoi(error) {
    const duLieuLoi = error.response?.data;

    if (duLieuLoi?.thong_bao) {
      return duLieuLoi.thong_bao;
    }

    if (duLieuLoi?.detail) {
      return duLieuLoi.detail;
    }

    if (duLieuLoi?.title) {
      return duLieuLoi.title;
    }

    if (duLieuLoi?.errors) {
      const danhSachLoi = Object.values(duLieuLoi.errors).flat();

      if (danhSachLoi.length > 0) {
        return danhSachLoi[0];
      }
    }

    if (!error.response) {
      return "Không thể kết nối máy chủ. Vui lòng thử lại.";
    }

    return "Đã xảy ra lỗi. Vui lòng thử lại.";
  }

  function xuLyThayDoi(event) {
    const { name, value } = event.target;

    setDuLieuDangKy(function (duLieuCu) {
      return {
        ...duLieuCu,
        [name]: value,
      };
    });

    setThongBaoLoi("");
  }

  function kiemTraThongTin() {
    const tenDangNhap = duLieuDangKy.tenDangNhap.trim().toLowerCase();
    const email = duLieuDangKy.diaChiEmail.trim().toLowerCase();
    const hoTen = duLieuDangKy.hoTen.trim();
    const matKhau = duLieuDangKy.matKhau;
    const xacNhanMatKhau = duLieuDangKy.xacNhanMatKhau;

    if (!/^[a-zA-Z0-9_]{3,50}$/.test(tenDangNhap)) {
      return "Tên đăng nhập phải có 3-50 ký tự, chỉ gồm chữ, số và dấu gạch dưới.";
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return "Địa chỉ email không hợp lệ.";
    }

    if (!hoTen || hoTen.length > 100) {
      return "Họ tên không được để trống và tối đa 100 ký tự.";
    }

    if (matKhau.length < 8 || matKhau.length > 100) {
      return "Mật khẩu phải có từ 8 đến 100 ký tự.";
    }

    if (matKhau !== xacNhanMatKhau) {
      return "Mật khẩu xác nhận không khớp.";
    }

    return "";
  }

  async function xuLyGuiOtp(event) {
    event.preventDefault();

    setThongBaoLoi("");
    setThongBaoThanhCong("");

    const loi = kiemTraThongTin();

    if (loi) {
      setThongBaoLoi(loi);
      return;
    }

    const duLieu = {
      tenDangNhap: duLieuDangKy.tenDangNhap.trim().toLowerCase(),
      diaChiEmail: duLieuDangKy.diaChiEmail.trim().toLowerCase(),
      hoTen: duLieuDangKy.hoTen.trim(),
      matKhau: duLieuDangKy.matKhau,
      xacNhanMatKhau: duLieuDangKy.xacNhanMatKhau,
    };

    setDangGuiOtp(true);

    try {
      const ketQua = await guiOtpDangKy(duLieu);

      setDuLieuDangKy(duLieu);
      setEmailDangKy(duLieu.diaChiEmail);
      sessionStorage.setItem("murmur:dangKyEmail", duLieu.diaChiEmail);

      setBuoc("otp");
      setMaOtp("");
      setThoiGianCho(ketQua.thoiGianChoGuiLaiGiay || 60);
      setThongBaoThanhCong(
        ketQua.thongBao || "Mã OTP đã được gửi đến email của bạn.",
      );
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangGuiOtp(false);
    }
  }

  useEffect(
    function () {
      if (thoiGianCho <= 0) {
        return;
      }

      const boDem = setTimeout(function () {
        setThoiGianCho(function (thoiGianCu) {
          return thoiGianCu - 1;
        });
      }, 1000);

      return function () {
        clearTimeout(boDem);
      };
    },
    [thoiGianCho],
  );

  async function xuLyGuiLaiOtp() {
    setThongBaoLoi("");
    setThongBaoThanhCong("");

    if (
      !duLieuDangKy.tenDangNhap ||
      !duLieuDangKy.hoTen ||
      !duLieuDangKy.matKhau ||
      !duLieuDangKy.xacNhanMatKhau
    ) {
      setThongBaoLoi(
        "Vui lòng quay lại nhập đầy đủ thông tin đăng ký trước khi gửi lại OTP.",
      );

      return;
    }

    setDangGuiOtp(true);

    try {
      const ketQua = await guiOtpDangKy({
        ...duLieuDangKy,
        diaChiEmail: emailDangKy,
      });

      setThoiGianCho(ketQua.thoiGianChoGuiLaiGiay || 60);
      setMaOtp("");
      setThongBaoThanhCong(ketQua.thongBao || "Mã OTP mới đã được gửi.");
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangGuiOtp(false);
    }
  }

  async function xuLyXacThucOtp(event) {
    event.preventDefault();

    setThongBaoLoi("");
    setThongBaoThanhCong("");

    if (!/^[0-9]{6}$/.test(maOtp)) {
      setThongBaoLoi("Mã OTP phải gồm đúng 6 chữ số.");
      return;
    }

    setDangXacThuc(true);

    try {
      const ketQua = await xacThucOtpDangKy({
        diaChiEmail: emailDangKy,
        maOtp: maOtp,
      });

      capNhatPhien(ketQua);
      sessionStorage.removeItem("murmur:dangKyEmail");
      navigate("/bang-tin", { replace: true });
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangXacThuc(false);
    }
  }

  function quayLaiDangKy() {
    setBuoc("thong-tin");
    setThongBaoLoi("");
    setThongBaoThanhCong("");
  }

  return (
    <AuthShell
      eyebrow="Join the community"
      headline="Kết nối, chia sẻ và lắng nghe."
      description="Tạo tài khoản MurMur để chia sẻ suy nghĩ, kết nối với bạn bè và tham gia cộng đồng."
    >
      {/* Tiến trình đăng ký */}
      <nav aria-label="Tiến trình đăng ký" className="mb-7">
        <ol className="flex items-center gap-3">
          <li
            aria-current={buoc === "thong-tin" ? "step" : undefined}
            className="flex items-center gap-2"
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                buoc === "thong-tin"
                  ? "bg-accent-solid text-on-accent"
                  : "border border-border-subtle bg-surface-subtle text-ink-primary"
              }`}
            >
              {buoc === "otp" ? (
                <CheckCircle2 size={16} aria-hidden="true" />
              ) : (
                "1"
              )}
            </span>
            <span
              className={`text-xs font-semibold ${
                buoc === "thong-tin" ? "text-ink-primary" : "text-ink-muted"
              }`}
            >
              Thông tin
            </span>
          </li>

          <li aria-hidden="true" className="h-px flex-1 bg-border-subtle" />

          <li
            aria-current={buoc === "otp" ? "step" : undefined}
            className="flex items-center gap-2"
          >
            <span
              className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                buoc === "otp"
                  ? "bg-accent-solid text-on-accent"
                  : "border border-border-subtle bg-surface-subtle text-ink-subtle"
              }`}
            >
              2
            </span>
            <span
              className={`text-xs font-semibold ${
                buoc === "otp" ? "text-ink-primary" : "text-ink-subtle"
              }`}
            >
              Xác thực OTP
            </span>
          </li>
        </ol>
      </nav>

      {/* BƯỚC 1: THÔNG TIN ĐĂNG KÝ */}
      {buoc === "thong-tin" && (
        <div>
          <div className="mb-6">
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-ink-subtle">
              Bắt đầu với MurMur
            </p>

            <h2 className="text-3xl font-extrabold tracking-tight text-ink-primary">
              Tạo tài khoản
            </h2>

            <p className="mt-2 text-sm text-ink-muted">
              Điền thông tin để tạo tài khoản mới.
            </p>
          </div>

          <form onSubmit={xuLyGuiOtp} className="space-y-4">
            {/* Username */}
            <div>
              <label
                htmlFor={`${formId}-username`}
                className="mb-1.5 block text-sm font-semibold text-ink-secondary"
              >
                Tên đăng nhập
              </label>

              <div className="relative">
                <UserRound
                  size={17}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle"
                />

                <input
                  id={`${formId}-username`}
                  type="text"
                  name="tenDangNhap"
                  value={duLieuDangKy.tenDangNhap}
                  onChange={xuLyThayDoi}
                  placeholder="Ví dụ: minhsi"
                  minLength={3}
                  maxLength={50}
                  required
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-describedby={`${formId}-username-help`}
                  className="min-h-12 w-full rounded-xl border border-border-control bg-surface-subtle py-3 pl-10 pr-4 text-base text-ink-primary outline-none transition placeholder:text-ink-subtle focus:border-accent-solid focus:bg-surface-card sm:text-sm"
                />
              </div>

              <p
                id={`${formId}-username-help`}
                className="mt-1.5 text-xs text-ink-subtle"
              >
                3–50 ký tự, chỉ gồm chữ, số và dấu gạch dưới.
              </p>
            </div>

            {/* Email */}
            <div>
              <label
                htmlFor={`${formId}-email`}
                className="mb-1.5 block text-sm font-semibold text-ink-secondary"
              >
                Địa chỉ email
              </label>

              <div className="relative">
                <Mail
                  size={17}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle"
                />

                <input
                  id={`${formId}-email`}
                  type="email"
                  name="diaChiEmail"
                  value={duLieuDangKy.diaChiEmail}
                  onChange={xuLyThayDoi}
                  placeholder="example@gmail.com"
                  maxLength={255}
                  required
                  autoComplete="email"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  className="min-h-12 w-full rounded-xl border border-border-control bg-surface-subtle py-3 pl-10 pr-4 text-base text-ink-primary outline-none transition placeholder:text-ink-subtle focus:border-accent-solid focus:bg-surface-card sm:text-sm"
                />
              </div>
            </div>

            {/* Họ tên */}
            <div>
              <label
                htmlFor={`${formId}-fullname`}
                className="mb-1.5 block text-sm font-semibold text-ink-secondary"
              >
                Họ và tên
              </label>

              <input
                id={`${formId}-fullname`}
                type="text"
                name="hoTen"
                value={duLieuDangKy.hoTen}
                onChange={xuLyThayDoi}
                placeholder="Nguyễn Minh Sĩ"
                maxLength={100}
                required
                autoComplete="name"
                className="min-h-12 w-full rounded-xl border border-border-control bg-surface-subtle px-4 py-3 text-base text-ink-primary outline-none transition placeholder:text-ink-subtle focus:border-accent-solid focus:bg-surface-card sm:text-sm"
              />
            </div>

            {/* Mật khẩu */}
            <div>
              <label
                htmlFor={`${formId}-password`}
                className="mb-1.5 block text-sm font-semibold text-ink-secondary"
              >
                Mật khẩu
              </label>

              <div className="relative">
                <input
                  id={`${formId}-password`}
                  type={hienMatKhau ? "text" : "password"}
                  name="matKhau"
                  value={duLieuDangKy.matKhau}
                  onChange={xuLyThayDoi}
                  placeholder="Nhập mật khẩu"
                  minLength={8}
                  maxLength={100}
                  required
                  autoComplete="new-password"
                  aria-describedby={`${formId}-password-help`}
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

              <p
                id={`${formId}-password-help`}
                className="mt-1.5 text-xs text-ink-subtle"
              >
                Mật khẩu từ 8 đến 100 ký tự.
              </p>
            </div>

            {/* Xác nhận mật khẩu */}
            <div>
              <label
                htmlFor={`${formId}-confirm-password`}
                className="mb-1.5 block text-sm font-semibold text-ink-secondary"
              >
                Xác nhận mật khẩu
              </label>

              <div className="relative">
                <input
                  id={`${formId}-confirm-password`}
                  type={hienXacNhanMatKhau ? "text" : "password"}
                  name="xacNhanMatKhau"
                  value={duLieuDangKy.xacNhanMatKhau}
                  onChange={xuLyThayDoi}
                  placeholder="Nhập lại mật khẩu"
                  maxLength={100}
                  required
                  autoComplete="new-password"
                  className="min-h-12 w-full rounded-xl border border-border-control bg-surface-subtle py-3 pl-4 pr-12 text-base text-ink-primary outline-none transition placeholder:text-ink-subtle focus:border-accent-solid focus:bg-surface-card sm:text-sm"
                />

                <button
                  type="button"
                  onClick={function () {
                    setHienXacNhanMatKhau(!hienXacNhanMatKhau);
                  }}
                  aria-label={
                    hienXacNhanMatKhau
                      ? "Ẩn mật khẩu xác nhận"
                      : "Hiện mật khẩu xác nhận"
                  }
                  aria-pressed={hienXacNhanMatKhau}
                  className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary"
                >
                  {hienXacNhanMatKhau ? (
                    <EyeOff size={18} aria-hidden="true" />
                  ) : (
                    <Eye size={18} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {thongBaoLoi && (
              <AlertBanner variant="error" message={thongBaoLoi} />
            )}

            <button
              type="submit"
              disabled={dangGuiOtp}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent-solid py-3 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {dangGuiOtp ? (
                <>
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                  <span>Đang gửi mã OTP...</span>
                </>
              ) : (
                <>
                  <span>Tiếp tục</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* BƯỚC 2: XÁC THỰC OTP */}
      {buoc === "otp" && (
        <div>
          <div className="mb-7">
            <div className="mb-4 flex h-13 w-13 items-center justify-center rounded-2xl border border-border-subtle bg-surface-subtle text-ink-primary">
              <ShieldCheck size={26} aria-hidden="true" />
            </div>

            <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-ink-subtle">
              Xác minh tài khoản
            </p>

            <h2 className="text-3xl font-extrabold tracking-tight text-ink-primary">
              Xác thực email
            </h2>

            <p className="mt-2.5 text-sm leading-6 text-ink-muted">
              Chúng tôi đã gửi mã OTP gồm 6 chữ số đến địa chỉ:
            </p>

            <p className="mt-1.5 break-all text-sm font-bold text-ink-primary">
              {emailDangKy}
            </p>
          </div>

          <form onSubmit={xuLyXacThucOtp} className="space-y-5">
            <div>
              <p
                id={`${formId}-otp-label`}
                className="mb-3 text-sm font-semibold text-ink-secondary"
              >
                Nhập mã OTP
              </p>

              <OTPInput
                maxLength={6}
                pattern={REGEXP_ONLY_DIGITS}
                value={maOtp}
                onChange={function (giaTri) {
                  setMaOtp(giaTri);
                  setThongBaoLoi("");
                }}
                aria-labelledby={`${formId}-otp-label`}
                containerClassName="flex justify-center"
                className="flex gap-1.5 sm:gap-2"
              >
                <OTPInputGroup>
                  {[0, 1, 2, 3, 4, 5].map(function (index) {
                    return <OTPInputSlot key={index} index={index} />;
                  })}
                </OTPInputGroup>
              </OTPInput>

              <p className="mt-2.5 text-center text-xs text-ink-subtle">
                Nhập chính xác mã gồm 6 chữ số trong email.
              </p>
            </div>

            {thongBaoThanhCong && (
              <AlertBanner variant="success" message={thongBaoThanhCong} />
            )}

            {thongBaoLoi && (
              <AlertBanner variant="error" message={thongBaoLoi} />
            )}

            <button
              type="submit"
              disabled={dangXacThuc || maOtp.length !== 6}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent-solid py-3 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {dangXacThuc ? (
                <>
                  <LoaderCircle
                    size={18}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                  <span>Đang xác thực...</span>
                </>
              ) : (
                <>
                  <span>Xác thực tài khoản</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-ink-muted">Chưa nhận được mã OTP?</p>

            <button
              type="button"
              disabled={dangGuiOtp || thoiGianCho > 0}
              onClick={xuLyGuiLaiOtp}
              className="mt-2 min-h-9 rounded-lg px-3 py-1 text-sm font-semibold tabular-nums text-ink-primary underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:text-ink-subtle disabled:no-underline"
            >
              {dangGuiOtp
                ? "Đang gửi lại..."
                : thoiGianCho > 0
                  ? `Gửi lại mã sau ${thoiGianCho}s`
                  : "Gửi lại mã OTP"}
            </button>
          </div>

          <button
            type="button"
            onClick={quayLaiDangKy}
            className="mt-5 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Quay lại thông tin đăng ký</span>
          </button>

          <div className="mt-5 rounded-xl border border-border-subtle bg-surface-subtle p-4 text-xs leading-6 text-ink-muted">
            <div className="mb-1 flex items-center gap-2 font-semibold text-ink-primary">
              <ShieldCheck size={15} aria-hidden="true" />
              <span>Lưu ý bảo mật</span>
            </div>
            Mã OTP có thời hạn 5 phút theo cấu hình mặc định. Không chia sẻ mã
            xác thực cho bất kỳ ai.
          </div>
        </div>
      )}

      <p className="mt-8 text-center text-sm text-ink-muted">
        Đã có tài khoản?{" "}
        <Link
          to="/dang-nhap"
          className="font-semibold text-ink-primary underline-offset-4 hover:underline"
        >
          Đăng nhập
        </Link>
      </p>
    </AuthShell>
  );
}

export default DangKy;
