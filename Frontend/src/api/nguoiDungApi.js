import axiosClient from "./axiosClient";

// ==========================================
// HỒ SƠ NGƯỜI DÙNG
// ==========================================

// Lấy hồ sơ của tài khoản hiện tại.
export async function layHoSoCuaToi() {
  const response = await axiosClient.get("/nguoi-dung/toi");

  return response.data;
}

// Lấy hồ sơ theo username.
export async function layHoSoTheoTenDangNhap(tenDangNhap) {
  const response = await axiosClient.get(
    `/nguoi-dung/${encodeURIComponent(tenDangNhap)}`,
  );

  return response.data;
}

// Cập nhật họ tên và tiểu sử.
export async function capNhatHoSo(duLieu) {
  const response = await axiosClient.put("/nguoi-dung/toi/ho-so", duLieu);

  return response.data;
}

// ==========================================
// TÌM KIẾM
// ==========================================

export async function timKiemNguoiDung(
  tuKhoa,
  trang = 1,
  kichThuocTrang = 10,
  signal,
) {
  const response = await axiosClient.get("/nguoi-dung/tim-kiem", {
    params: {
      tuKhoa,
      trang,
      kichThuocTrang,
    },
    signal,
  });

  return response.data;
}

// ==========================================
// ẢNH ĐẠI DIỆN
// ==========================================

export async function capNhatAnhDaiDien(formData) {
  const response = await axiosClient.put(
    "/nguoi-dung/toi/anh-dai-dien",
    formData,
  );

  return response.data;
}

export async function xoaAnhDaiDien() {
  const response = await axiosClient.delete("/nguoi-dung/toi/anh-dai-dien");

  return response.data;
}

// ==========================================
// ẢNH BÌA
// ==========================================

export async function capNhatAnhBia(formData) {
  const response = await axiosClient.put("/nguoi-dung/toi/anh-bia", formData);

  return response.data;
}

export async function xoaAnhBia() {
  const response = await axiosClient.delete("/nguoi-dung/toi/anh-bia");

  return response.data;
}
