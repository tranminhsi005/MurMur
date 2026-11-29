import axiosClient from "./axiosClient";

// Theo dõi người dùng.
export async function theoDoiNguoiDung(tenDangNhap) {
  const response = await axiosClient.post(
    `/nguoi-dung/${encodeURIComponent(tenDangNhap)}/theo-doi`,
  );

  return response.data;
}

// Bỏ theo dõi người dùng.
export async function boTheoDoiNguoiDung(tenDangNhap) {
  const response = await axiosClient.delete(
    `/nguoi-dung/${encodeURIComponent(tenDangNhap)}/theo-doi`,
  );

  return response.data;
}

// Danh sách người theo dõi tài khoản.
export async function layDanhSachNguoiTheoDoi(
  tenDangNhap,
  trang = 1,
  kichThuocTrang = 10,
  signal,
) {
  const response = await axiosClient.get(
    `/nguoi-dung/${encodeURIComponent(tenDangNhap)}/nguoi-theo-doi`,
    {
      params: {
        trang,
        kichThuocTrang,
      },
      signal,
    },
  );

  return response.data;
}

// Danh sách tài khoản mà người dùng đang theo dõi.
export async function layDanhSachDangTheoDoi(
  tenDangNhap,
  trang = 1,
  kichThuocTrang = 10,
  signal,
) {
  const response = await axiosClient.get(
    `/nguoi-dung/${encodeURIComponent(tenDangNhap)}/dang-theo-doi`,
    {
      params: {
        trang,
        kichThuocTrang,
      },
      signal,
    },
  );

  return response.data;
}
