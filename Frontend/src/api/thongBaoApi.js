import axiosClient from "./axiosClient";

export async function layDanhSachThongBao(
  trang = 1,
  kichThuocTrang = 20,
  chiChuaDoc = false,
  signal,
) {
  const response = await axiosClient.get("/thong-bao", {
    params: { trang, kichThuocTrang, chiChuaDoc },
    signal,
  });

  return response.data;
}

export async function layDemChuaDoc() {
  const response = await axiosClient.get("/thong-bao/chua-doc/dem");

  return response.data;
}

export async function danhDauDaDoc(maThongBao) {
  const response = await axiosClient.put(`/thong-bao/${maThongBao}/da-doc`);

  return response.data;
}

export async function danhDauTatCaDaDoc() {
  const response = await axiosClient.put("/thong-bao/da-doc-tat-ca");

  return response.data;
}

export async function xoaThongBao(maThongBao) {
  const response = await axiosClient.delete(`/thong-bao/${maThongBao}`);

  return response.data;
}
