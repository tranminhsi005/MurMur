import axiosClient from "./axiosClient";

export async function layDanhSachCuocTroChuyen(
  trang = 1,
  kichThuocTrang = 50,
  signal,
) {
  const response = await axiosClient.get("/cuoc-tro-chuyen", {
    params: { trang, kichThuocTrang },
    signal,
  });

  return response.data;
}

export async function taoCuocTroChuyenCaNhan(maNguoiDungDoiThoai) {
  const response = await axiosClient.post("/cuoc-tro-chuyen/ca-nhan", {
    maNguoiDungDoiThoai,
  });

  return response.data;
}

export async function danhDauCuocTroChuyenDaDoc(maCuocTroChuyen) {
  const response = await axiosClient.put(
    `/cuoc-tro-chuyen/${maCuocTroChuyen}/da-doc`,
  );

  return response.data;
}

export async function layLichSuTinNhan(
  maCuocTroChuyen,
  trang = 1,
  kichThuocTrang = 30,
  signal,
) {
  const response = await axiosClient.get(
    `/cuoc-tro-chuyen/${maCuocTroChuyen}/tin-nhan`,
    { params: { trang, kichThuocTrang }, signal },
  );

  return response.data;
}

// Backend nhận multipart: NoiDung + DanhSachAnh (nhiều file)
// + MaTinNhanTraLoi (tuỳ chọn, khi trả lời một tin nhắn).
export async function guiTinNhan(
  maCuocTroChuyen,
  noiDung,
  danhSachAnh = [],
  maTinNhanTraLoi = null,
) {
  const formData = new FormData();

  if (noiDung) {
    formData.append("NoiDung", noiDung);
  }

  if (maTinNhanTraLoi) {
    formData.append("MaTinNhanTraLoi", maTinNhanTraLoi);
  }

  danhSachAnh.forEach(function (anh) {
    formData.append("DanhSachAnh", anh);
  });

  const response = await axiosClient.post(
    `/cuoc-tro-chuyen/${maCuocTroChuyen}/tin-nhan`,
    formData,
  );

  return response.data;
}

export async function xoaTinNhan(maTinNhan) {
  const response = await axiosClient.delete(`/tin-nhan/${maTinNhan}`);

  return response.data;
}

// Thả / đổi / gỡ cảm xúc.
// Gửi lại đúng emoji mình đang thả thì backend sẽ gỡ cảm xúc đó.
// Trả về TinNhanResponseDTO mới nhất của tin nhắn.
export async function capNhatCamXucTinNhan(maTinNhan, bieuTuong) {
  const response = await axiosClient.put(`/tin-nhan/${maTinNhan}/cam-xuc`, {
    bieuTuong,
  });

  return response.data;
}
