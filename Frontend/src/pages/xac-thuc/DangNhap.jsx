import { useState } from "react";

import { Link, useLocation, useNavigate } from "react-router-dom";

import { Eye, EyeOff, MessageCircle } from "lucide-react";

import { useAuth } from "../../contexts/AuthContext";

function DangNhap() {
  const { dangNhap } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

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
            A place to connect
          </p>

          <h1 className="text-5xl font-bold leading-tight">
            Mỗi suy nghĩ đều xứng đáng được lắng nghe.
          </h1>

          <p className="mt-6 max-w-md text-lg leading-8 text-neutral-400">
            Chia sẻ câu chuyện, kết nối với mọi người và bắt đầu những cuộc trò
            chuyện mới.
          </p>
        </div>

        <div className="text-sm text-neutral-500">
          © 2026 MurMur. All rights reserved.
        </div>

        <div className="absolute -bottom-40 -right-40 h-96 w-96 rounded-full border border-neutral-800" />

        <div className="absolute -bottom-24 -right-24 h-72 w-72 rounded-full border border-neutral-800" />
      </div>

      {/* Form đăng nhập */}
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="mb-10 text-center lg:hidden">
            <div className="mx-auto mb-4 flex h-14 w-14 animate-wobble items-center justify-center rounded-2xl bg-black text-white">
              <MessageCircle size={27} />
            </div>

            <h1 className="text-2xl font-black tracking-tight">MURMUR</h1>
          </div>

          <div className="mb-8">
            <p className="mb-2 text-sm font-semibold text-neutral-500">
              CHÀO MỪNG QUAY TRỞ LẠI
            </p>

            <h2 className="text-3xl font-bold tracking-tight text-neutral-950">
              Đăng nhập
            </h2>

            <p className="mt-2 text-sm text-neutral-500">
              Đăng nhập để tiếp tục sử dụng MurMur.
            </p>
          </div>

          <form onSubmit={xuLyDangNhap} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-neutral-700">
                Địa chỉ email
              </label>

              <input
                type="email"
                name="diaChiEmail"
                value={duLieu.diaChiEmail}
                onChange={xuLyThayDoi}
                placeholder="example@gmail.com"
                required
                autoComplete="email"
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3.5 text-sm outline-none transition focus:border-black focus:bg-white focus:ring-2 focus:ring-black/5"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-neutral-700">
                Mật khẩu
              </label>

              <div className="relative">
                <input
                  type={hienMatKhau ? "text" : "password"}
                  name="matKhau"
                  value={duLieu.matKhau}
                  onChange={xuLyThayDoi}
                  placeholder="Nhập mật khẩu"
                  required
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3.5 pr-12 text-sm outline-none transition focus:border-black focus:bg-white focus:ring-2 focus:ring-black/5"
                />

                <button
                  type="button"
                  onClick={function () {
                    setHienMatKhau(!hienMatKhau);
                  }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black"
                >
                  {hienMatKhau ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {thongBaoLoi && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {thongBaoLoi}
              </div>
            )}

            <button
              type="submit"
              disabled={dangGui}
              className="w-full rounded-xl bg-black py-3.5 text-sm font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {dangGui ? "Đang đăng nhập..." : "Đăng nhập"}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-neutral-500">
            Chưa có tài khoản?{" "}
            <Link
              to="/dang-ky"
              className="font-semibold text-black hover:underline"
            >
              Đăng ký ngay
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default DangNhap;
