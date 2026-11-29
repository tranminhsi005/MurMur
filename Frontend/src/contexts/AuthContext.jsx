import { createContext, useContext, useEffect, useState } from "react";

import { dangNhap as apiDangNhap, layTaiKhoanHienTai } from "../api/xacThucApi";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [nguoiDung, setNguoiDung] = useState(null);

  const [dangKhoiTao, setDangKhoiTao] = useState(true);

  // Nhận và lưu thông tin phiên đăng nhập.
  // Dùng chung cho đăng nhập thường và đăng ký OTP.
  function capNhatPhien(ketQua) {
    if (!ketQua?.accessToken || !ketQua?.nguoiDung) {
      throw new Error("Dữ liệu xác thực từ máy chủ không hợp lệ.");
    }

    localStorage.setItem("accessToken", ketQua.accessToken);

    setNguoiDung(ketQua.nguoiDung);
  }

  // Kiểm tra token khi mở ứng dụng.
  useEffect(function () {
    let daHuy = false;

    async function khoiTaoTaiKhoan() {
      const accessToken = localStorage.getItem("accessToken");

      if (!accessToken) {
        setDangKhoiTao(false);
        return;
      }

      try {
        const ketQua = await layTaiKhoanHienTai();

        if (!daHuy) {
          setNguoiDung(ketQua);
        }
      } catch (error) {
        localStorage.removeItem("accessToken");

        if (!daHuy) {
          setNguoiDung(null);
        }
      } finally {
        if (!daHuy) {
          setDangKhoiTao(false);
        }
      }
    }

    khoiTaoTaiKhoan();

    return function () {
      daHuy = true;
    };
  }, []);

  // Xử lý khi token hết hạn hoặc không hợp lệ.
  useEffect(function () {
    function xuLyHetHanToken() {
      localStorage.removeItem("accessToken");

      setNguoiDung(null);
      setDangKhoiTao(false);
    }

    window.addEventListener("murmur:unauthorized", xuLyHetHanToken);

    return function () {
      window.removeEventListener("murmur:unauthorized", xuLyHetHanToken);
    };
  }, []);

  // Đăng nhập bằng email và mật khẩu.
  async function dangNhap(duLieu) {
    const ketQua = await apiDangNhap(duLieu);

    capNhatPhien(ketQua);

    return ketQua;
  }

  // Đăng xuất.
  function dangXuat() {
    localStorage.removeItem("accessToken");

    setNguoiDung(null);
  }

  // Đồng bộ thông tin hồ sơ vừa cập nhật vào Context.
  function capNhatThongTinNguoiDung(duLieu) {
    setNguoiDung(function (nguoiDungCu) {
      if (!nguoiDungCu) {
        return nguoiDungCu;
      }

      const nguoiDungMoi = {
        ...nguoiDungCu,
      };

      if (Object.hasOwn(duLieu, "hoTen")) {
        nguoiDungMoi.hoTen = duLieu.hoTen;
      }

      if (Object.hasOwn(duLieu, "tieuSu")) {
        nguoiDungMoi.tieuSu = duLieu.tieuSu;
      }

      if (Object.hasOwn(duLieu, "anhDaiDienUrl")) {
        nguoiDungMoi.duongDanAnhDaiDien = duLieu.anhDaiDienUrl;
      }

      return nguoiDungMoi;
    });
  }

  const giaTri = {
    nguoiDung,
    dangKhoiTao,
    dangNhap,
    dangXuat,
    capNhatPhien,
    capNhatThongTinNguoiDung,
    daDangNhap: Boolean(nguoiDung),
  };

  return <AuthContext.Provider value={giaTri}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth phải được sử dụng bên trong AuthProvider.");
  }

  return context;
}
