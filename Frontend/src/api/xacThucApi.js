import axiosClient from "./axiosClient";

// ==========================================
// XÁC THỰC TÀI KHOẢN
// ==========================================

// Đăng nhập bằng email và mật khẩu.
export async function dangNhap(duLieu) {
  const response = await axiosClient.post("/xac-thuc/dang-nhap", duLieu);

  return response.data;
}

// Lấy thông tin tài khoản hiện tại từ access token.
export async function layTaiKhoanHienTai() {
  const response = await axiosClient.get("/xac-thuc/toi");

  return response.data;
}

// Gửi OTP đăng ký tài khoản.
export async function guiOtpDangKy(duLieu) {
  const response = await axiosClient.post("/xac-thuc/dang-ky/gui-otp", duLieu);

  return response.data;
}

// Xác thực OTP và hoàn tất đăng ký tài khoản.
export async function xacThucOtpDangKy(duLieu) {
  const response = await axiosClient.post(
    "/xac-thuc/dang-ky/xac-thuc-otp",
    duLieu,
  );

  return response.data;
}

/* Các API thông báo nằm trong thongBaoApi.js. */

// ==========================================
// THÔNG BÁO
// ==========================================

// Lấy danh sách thông báo của tài khoản hiện tại.
// Backend: GET /api/thong-bao
// Tham số:
// - trang: Trang hiện tại
// - kichThuocTrang: Số thông báo mỗi trang
// - chiChuaDoc: Chỉ lấy thông báo chưa đọc
export async function layDanhSachThongBao(
  trang = 1,
  kichThuocTrang = 20,
  chiChuaDoc = false,
  signal,
) {
  const response = await axiosClient.get("/thong-bao", {
    params: {
      trang,
      kichThuocTrang,
      chiChuaDoc,
    },
    signal,
  });

  return response.data;
}

// ==========================================
// ĐẾM THÔNG BÁO CHƯA ĐỌC
// ==========================================

// Backend: GET /api/thong-bao/chua-doc/dem
export async function laySoThongBaoChuaDoc(signal) {
  const response = await axiosClient.get("/thong-bao/chua-doc/dem", {
    signal,
  });

  return response.data;
}

// ==========================================
// ĐÁNH DẤU THÔNG BÁO ĐÃ ĐỌC
// ==========================================

// Backend: PUT /api/thong-bao/{maThongBao}/da-doc
export async function danhDauThongBaoDaDoc(maThongBao) {
  const response = await axiosClient.put(`/thong-bao/${maThongBao}/da-doc`);

  return response.data;
}

// ==========================================
// ĐÁNH DẤU TẤT CẢ THÔNG BÁO ĐÃ ĐỌC
// ==========================================

// Backend: PUT /api/thong-bao/da-doc-tat-ca
export async function danhDauTatCaThongBaoDaDoc() {
  const response = await axiosClient.put("/thong-bao/da-doc-tat-ca");

  return response.data;
}

// ==========================================
// XÓA THÔNG BÁO
// ==========================================

// Backend: DELETE /api/thong-bao/{maThongBao}
export async function xoaThongBao(maThongBao) {
  const response = await axiosClient.delete(`/thong-bao/${maThongBao}`);

  return response.data;
}
