import { useContext, useEffect, useState } from "react";
import {
  OTPInput,
  OTPInputContext,
  REGEXP_ONLY_DIGITS,
} from "@animate-ui/react/primitives/input-otp";

function OTPInputGroup({ children }) {
  return <div className="flex items-center gap-2">{children}</div>;
}

function OTPInputSlot({ index }) {
  const context = useContext(OTPInputContext);
  const slot = context?.slots?.[index] || {};

  return (
    <div
      data-active={slot.isActive}
      className="relative flex h-14 w-11 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 text-2xl font-bold text-neutral-950 transition data-[active=true]:border-black data-[active=true]:bg-white data-[active=true]:ring-2 data-[active=true]:ring-black/10"
    >
      {slot.char}
      {slot.hasFakeCaret && <span className="h-7 w-px animate-pulse bg-black" />}
    </div>
  );
}

import { Link, useNavigate } from "react-router-dom";

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LoaderCircle,
  Mail,
  MessageCircle,
  ShieldCheck,
  UserRound,
} from "lucide-react";

import { guiOtpDangKy, xacThucOtpDangKy } from "../../api/xacThucApi";

import { useAuth } from "../../contexts/AuthContext";

function DangKy() {
  const navigate = useNavigate();

  const { capNhatPhien } = useAuth();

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

  // ================================================
  // 1. LẤY THÔNG BÁO LỖI
  // ================================================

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

  // ================================================
  // 2. XỬ LÝ THAY ĐỔI INPUT
  // ================================================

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

  // ================================================
  // 3. KIỂM TRA THÔNG TIN ĐĂNG KÝ
  // ================================================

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

  // ================================================
  // 4. GỬI OTP ĐĂNG KÝ
  // ================================================

  async function xuLyGuiOtp(event) {
    event.preventDefault();

    setThongBaoLoi("");
    setThongBaoThanhCong("");

    const loi = kiemTraThongTin();

    if (loi) {
      setThongBaoLoi(loi);
      return;
    }

    // Chuẩn hóa dữ liệu trước khi gửi.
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

  // ================================================
  // 5. ĐẾM NGƯỢC THỜI GIAN GỬI LẠI OTP
  // ================================================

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

  // ================================================
  // 6. GỬI LẠI OTP
  // ================================================

  async function xuLyGuiLaiOtp() {
    setThongBaoLoi("");
    setThongBaoThanhCong("");

    // API gửi OTP yêu cầu toàn bộ DangKyOtpDTO.
    // Nếu tải lại trang, dữ liệu mật khẩu không được lưu.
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

  // ================================================
  // 7. XÁC THỰC OTP
  // ================================================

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

      // Backend trả accessToken và nguoiDung.
      // Cập nhật AuthContext để đăng nhập luôn.
      capNhatPhien(ketQua);

      // Xóa email đăng ký đang chờ.
      sessionStorage.removeItem("murmur:dangKyEmail");

      // Chuyển đến bảng tin.
      navigate("/bang-tin", {
        replace: true,
      });
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangXacThuc(false);
    }
  }

  // ================================================
  // 8. QUAY LẠI FORM ĐĂNG KÝ
  // ================================================

  function quayLaiDangKy() {
    setBuoc("thong-tin");

    setThongBaoLoi("");
    setThongBaoThanhCong("");
  }

  // ================================================
  // 9. GIAO DIỆN
  // ================================================

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-2">
      {/* Khu vực giới thiệu */}

      <div className="relative hidden overflow-hidden bg-neutral-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 animate-wobble items-center justify-center rounded-2xl bg-white text-black">
            <MessageCircle size={24} />
          </div>

          <span className="text-2xl font-black tracking-tight">MURMUR</span>
        </div>

        <div className="relative z-10 max-w-xl">
          <p className="mb-5 text-sm font-semibold uppercase tracking-[0.25em] text-neutral-400">
            JOIN THE COMMUNITY
          </p>

          <h1 className="text-5xl font-bold leading-tight">
            Kết nối, chia sẻ và lắng nghe.
          </h1>

          <p className="mt-6 max-w-md text-lg leading-8 text-neutral-400">
            Tạo tài khoản MurMur để chia sẻ suy nghĩ, kết nối với bạn bè và tham
            gia cộng đồng.
          </p>
        </div>

        <div className="text-sm text-neutral-500">
          © 2026 MurMur. All rights reserved.
        </div>

        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full border border-neutral-800" />

        <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full border border-neutral-800" />
      </div>

      {/* Khu vực đăng ký */}

      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          {/* Logo mobile */}

          <div className="mb-10 text-center lg:hidden">
            <div className="mx-auto mb-4 flex h-14 w-14 animate-wobble items-center justify-center rounded-2xl bg-black text-white">
              <MessageCircle size={27} />
            </div>

            <h1 className="text-2xl font-black tracking-tight">MURMUR</h1>
          </div>

          {/* Tiến trình */}

          <div className="mb-8 flex items-center gap-3">
            <div
              className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${
                buoc === "thong-tin"
                  ? "bg-black text-white"
                  : "bg-neutral-100 text-neutral-400"
              }`}
            >
              1
            </div>

            <div className="h-px flex-1 bg-neutral-200" />

            <div
              className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${
                buoc === "otp"
                  ? "bg-black text-white"
                  : "bg-neutral-100 text-neutral-400"
              }`}
            >
              {buoc === "otp" ? <CheckCircle2 size={18} /> : "2"}
            </div>
          </div>

          {/* ================================= */}
          {/* BƯỚC 1: THÔNG TIN ĐĂNG KÝ */}
          {/* ================================= */}

          {buoc === "thong-tin" && (
            <div>
              <div className="mb-8">
                <p className="mb-2 text-sm font-semibold text-neutral-500">
                  BẮT ĐẦU VỚI MURMUR
                </p>

                <h2 className="text-3xl font-bold tracking-tight text-neutral-950">
                  Tạo tài khoản
                </h2>

                <p className="mt-2 text-sm text-neutral-500">
                  Điền thông tin để tạo tài khoản mới.
                </p>
              </div>

              <form onSubmit={xuLyGuiOtp} className="space-y-4">
                {/* Username */}

                <div>
                  <label className="mb-2 block text-sm font-semibold text-neutral-700">
                    Tên đăng nhập
                  </label>

                  <div className="relative">
                    <UserRound
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
                    />

                    <input
                      type="text"
                      name="tenDangNhap"
                      value={duLieuDangKy.tenDangNhap}
                      onChange={xuLyThayDoi}
                      placeholder="Ví dụ: minhsi"
                      minLength={3}
                      maxLength={50}
                      required
                      autoComplete="username"
                      className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-black focus:bg-white focus:ring-2 focus:ring-black/5"
                    />
                  </div>

                  <p className="mt-1.5 text-xs text-neutral-400">
                    3-50 ký tự, chỉ gồm chữ, số và dấu gạch dưới.
                  </p>
                </div>

                {/* Email */}

                <div>
                  <label className="mb-2 block text-sm font-semibold text-neutral-700">
                    Địa chỉ email
                  </label>

                  <div className="relative">
                    <Mail
                      size={18}
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
                    />

                    <input
                      type="email"
                      name="diaChiEmail"
                      value={duLieuDangKy.diaChiEmail}
                      onChange={xuLyThayDoi}
                      placeholder="example@gmail.com"
                      maxLength={255}
                      required
                      autoComplete="email"
                      className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-3.5 pl-11 pr-4 text-sm outline-none transition focus:border-black focus:bg-white focus:ring-2 focus:ring-black/5"
                    />
                  </div>
                </div>

                {/* Họ tên */}

                <div>
                  <label className="mb-2 block text-sm font-semibold text-neutral-700">
                    Họ và tên
                  </label>

                  <input
                    type="text"
                    name="hoTen"
                    value={duLieuDangKy.hoTen}
                    onChange={xuLyThayDoi}
                    placeholder="Nguyễn Minh Sĩ"
                    maxLength={100}
                    required
                    autoComplete="name"
                    className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3.5 text-sm outline-none transition focus:border-black focus:bg-white focus:ring-2 focus:ring-black/5"
                  />
                </div>

                {/* Mật khẩu */}

                <div>
                  <label className="mb-2 block text-sm font-semibold text-neutral-700">
                    Mật khẩu
                  </label>

                  <div className="relative">
                    <input
                      type={hienMatKhau ? "text" : "password"}
                      name="matKhau"
                      value={duLieuDangKy.matKhau}
                      onChange={xuLyThayDoi}
                      placeholder="Nhập mật khẩu"
                      minLength={8}
                      maxLength={100}
                      required
                      autoComplete="new-password"
                      className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3.5 pr-12 text-sm outline-none transition focus:border-black focus:bg-white focus:ring-2 focus:ring-black/5"
                    />

                    <button
                      type="button"
                      onClick={function () {
                        setHienMatKhau(!hienMatKhau);
                      }}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black"
                    >
                      {hienMatKhau ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>

                  <p className="mt-1.5 text-xs text-neutral-400">
                    Mật khẩu từ 8 đến 100 ký tự.
                  </p>
                </div>

                {/* Xác nhận mật khẩu */}

                <div>
                  <label className="mb-2 block text-sm font-semibold text-neutral-700">
                    Xác nhận mật khẩu
                  </label>

                  <div className="relative">
                    <input
                      type={hienXacNhanMatKhau ? "text" : "password"}
                      name="xacNhanMatKhau"
                      value={duLieuDangKy.xacNhanMatKhau}
                      onChange={xuLyThayDoi}
                      placeholder="Nhập lại mật khẩu"
                      maxLength={100}
                      required
                      autoComplete="new-password"
                      className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3.5 pr-12 text-sm outline-none transition focus:border-black focus:bg-white focus:ring-2 focus:ring-black/5"
                    />

                    <button
                      type="button"
                      onClick={function () {
                        setHienXacNhanMatKhau(!hienXacNhanMatKhau);
                      }}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black"
                    >
                      {hienXacNhanMatKhau ? (
                        <EyeOff size={18} />
                      ) : (
                        <Eye size={18} />
                      )}
                    </button>
                  </div>
                </div>

                {/* Lỗi */}

                {thongBaoLoi && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                    {thongBaoLoi}
                  </div>
                )}

                {/* Gửi OTP */}

                <button
                  type="submit"
                  disabled={dangGuiOtp}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-black py-3.5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {dangGuiOtp ? (
                    <>
                      <LoaderCircle size={18} className="animate-spin" />
                      Đang gửi mã OTP...
                    </>
                  ) : (
                    <>
                      Tiếp tục
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* ================================= */}
          {/* BƯỚC 2: XÁC THỰC OTP */}
          {/* ================================= */}

          {buoc === "otp" && (
            <div>
              <div className="mb-8">
                <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-100">
                  <ShieldCheck size={28} className="text-black" />
                </div>

                <p className="mb-2 text-sm font-semibold text-neutral-500">
                  XÁC MINH TÀI KHOẢN
                </p>

                <h2 className="text-3xl font-bold tracking-tight text-neutral-950">
                  Xác thực email
                </h2>

                <p className="mt-3 text-sm leading-6 text-neutral-500">
                  Chúng tôi đã gửi mã OTP gồm 6 chữ số đến địa chỉ:
                </p>

                <p className="mt-2 break-all font-semibold text-neutral-950">
                  {emailDangKy}
                </p>
              </div>

              <form onSubmit={xuLyXacThucOtp} className="space-y-5">
                <div>
                  <label className="mb-3 block text-sm font-semibold text-neutral-700">
                    Nhập mã OTP
                  </label>

                  <OTPInput
                    maxLength={6}
                    pattern={REGEXP_ONLY_DIGITS}
                    value={maOtp}
                    onChange={function (giaTri) {
                      setMaOtp(giaTri);
                      setThongBaoLoi("");
                    }}
                    aria-label="Mã OTP gồm 6 chữ số"
                    containerClassName="flex justify-center gap-2"
                    className="flex gap-2"
                  >
                    <OTPInputGroup>
                      {[0, 1, 2, 3, 4, 5].map(function (index) {
                        return <OTPInputSlot key={index} index={index} />;
                      })}
                    </OTPInputGroup>
                  </OTPInput>

                  <p className="mt-2 text-xs text-neutral-400">
                    Nhập chính xác mã gồm 6 chữ số trong email.
                  </p>
                </div>

                {/* Thông báo thành công */}

                {thongBaoThanhCong && (
                  <div className="flex items-start gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                    <CheckCircle2 size={18} className="mt-0.5 shrink-0" />

                    {thongBaoThanhCong}
                  </div>
                )}

                {/* Thông báo lỗi */}

                {thongBaoLoi && (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                    {thongBaoLoi}
                  </div>
                )}

                {/* Xác thực */}

                <button
                  type="submit"
                  disabled={dangXacThuc || maOtp.length !== 6}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-black py-3.5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {dangXacThuc ? (
                    <>
                      <LoaderCircle size={18} className="animate-spin" />
                      Đang xác thực...
                    </>
                  ) : (
                    <>
                      Xác thực tài khoản
                      <ArrowRight size={18} />
                    </>
                  )}
                </button>
              </form>

              {/* Gửi lại OTP */}

              <div className="mt-6 text-center">
                <p className="text-sm text-neutral-500">
                  Chưa nhận được mã OTP?
                </p>

                <button
                  type="button"
                  disabled={dangGuiOtp || thoiGianCho > 0}
                  onClick={xuLyGuiLaiOtp}
                  className="mt-2 text-sm font-semibold text-black hover:underline disabled:cursor-not-allowed disabled:text-neutral-400 disabled:no-underline"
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
                className="mt-7 flex w-full items-center justify-center gap-2 text-sm font-medium text-neutral-500 transition hover:text-black"
              >
                <ArrowLeft size={16} />
                Quay lại thông tin đăng ký
              </button>

              <div className="mt-6 rounded-xl bg-neutral-50 p-4 text-xs leading-6 text-neutral-500">
                <div className="mb-1 flex items-center gap-2 font-semibold text-neutral-700">
                  <ShieldCheck size={15} />
                  Lưu ý bảo mật
                </div>
                Mã OTP có thời hạn 5 phút theo cấu hình mặc định. Không chia sẻ
                mã xác thực cho bất kỳ ai.
              </div>
            </div>
          )}

          {/* Đường dẫn đăng nhập */}

          <p className="mt-8 text-center text-sm text-neutral-500">
            Đã có tài khoản?{" "}
            <Link
              to="/dang-nhap"
              className="font-semibold text-black hover:underline"
            >
              Đăng nhập
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default DangKy;
