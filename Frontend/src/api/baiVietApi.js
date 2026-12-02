import axiosClient from "./axiosClient";

// ==========================================
// BÀI VIẾT
// ==========================================

// Lấy bảng tin.
export async function layBangTin(trang = 1, kichThuocTrang = 10, signal) {
  const response = await axiosClient.get("/bai-viet/bang-tin", {
    params: {
      trang,
      kichThuocTrang,
    },
    signal,
  });

  return response.data;
}

// Tạo bài viết.
export async function taoBaiViet(duLieu, config = {}) {
  const response = await axiosClient.post("/bai-viet", duLieu, config);

  return response.data;
}

// Lấy chi tiết bài viết.
export async function layChiTietBaiViet(maBaiViet, signal) {
  const response = await axiosClient.get(`/bai-viet/${maBaiViet}`, {
    signal,
  });

  return response.data;
}

// Sửa nội dung bài viết.
export async function capNhatNoiDungBaiViet(maBaiViet, noiDung) {
  const response = await axiosClient.put(`/bai-viet/${maBaiViet}`, {
    noiDung,
  });

  return response.data;
}

// Xóa bài viết.
export async function xoaBaiViet(maBaiViet) {
  const response = await axiosClient.delete(`/bai-viet/${maBaiViet}`);

  return response.data;
}

// ==========================================
// THÍCH BÀI VIẾT
// ==========================================

// Thích bài viết.
export async function thichBaiViet(maBaiViet) {
  const response = await axiosClient.post(`/bai-viet/${maBaiViet}/thich`);

  return response.data;
}

// Bỏ thích bài viết.
export async function boThichBaiViet(maBaiViet) {
  const response = await axiosClient.delete(`/bai-viet/${maBaiViet}/thich`);

  return response.data;
}

// ==========================================
// BÌNH LUẬN
// ==========================================

// Lấy danh sách bình luận.
export async function layDanhSachBinhLuan(
  maBaiViet,
  trang = 1,
  kichThuocTrang = 10,
) {
  const response = await axiosClient.get(`/bai-viet/${maBaiViet}/binh-luan`, {
    params: {
      trang,
      kichThuocTrang,
    },
  });

  return response.data;
}

// Tạo bình luận hoặc trả lời.
export async function taoBinhLuan(maBaiViet, duLieu) {
  const response = await axiosClient.post(
    `/bai-viet/${maBaiViet}/binh-luan`,
    duLieu,
  );

  return response.data;
}

// Sửa bình luận.
export async function capNhatBinhLuan(maBinhLuan, noiDung) {
  const response = await axiosClient.put(`/binh-luan/${maBinhLuan}`, {
    noiDung,
  });

  return response.data;
}

// Xóa bình luận.
export async function xoaBinhLuan(maBinhLuan) {
  const response = await axiosClient.delete(`/binh-luan/${maBinhLuan}`);

  return response.data;
}

// Thả / đổi / gỡ cảm xúc bình luận.
export async function capNhatCamXucBinhLuan(maBinhLuan, bieuTuong) {
  const response = await axiosClient.put(`/binh-luan/${maBinhLuan}/cam-xuc`, {
    bieuTuong,
  });

  return response.data;
}

// ==========================================
// CHIA SẺ
// ==========================================

// Tạo chia sẻ hoặc trích dẫn.
export async function taoChiaSe(maBaiViet, duLieu) {
  const response = await axiosClient.post(
    `/bai-viet/${maBaiViet}/chia-se`,
    duLieu,
  );

  return response.data;
}

// Lấy danh sách chia sẻ.
export async function layDanhSachChiaSe(
  maBaiViet,
  trang = 1,
  kichThuocTrang = 30,
  signal,
) {
  const response = await axiosClient.get(`/bai-viet/${maBaiViet}/chia-se`, {
    params: {
      trang,
      kichThuocTrang,
    },
    signal,
  });

  return response.data;
}

// Xóa lượt chia sẻ.
export async function xoaChiaSe(maLuotChiaSe) {
  const response = await axiosClient.delete(`/chia-se/${maLuotChiaSe}`);

  return response.data;
}

// Lấy danh sách bài viết của một người dùng.
export async function layBaiVietTheoNguoiDung(
  tenDangNhap,
  trang = 1,
  kichThuocTrang = 10,
  signal,
) {
  const response = await axiosClient.get(
    `/bai-viet/nguoi-dung/${encodeURIComponent(tenDangNhap)}`,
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

// Lấy danh sách bài viết tôi đã thích (mới thích nhất xếp trước).
// Chỉ xem được của chính mình.
export async function layBaiVietDaThich(
  trang = 1,
  kichThuocTrang = 10,
  signal,
) {
  const response = await axiosClient.get("/bai-viet/da-thich", {
    params: {
      trang,
      kichThuocTrang,
    },
    signal,
  });

  return response.data;
}
