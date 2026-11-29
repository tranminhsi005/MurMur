// Backend trả DateTime UTC, có thể thiếu hậu tố múi giờ → tự thêm "Z".
export function docThoiDiem(giaTri) {
  if (!giaTri) {
    return null;
  }

  const chuoi = String(giaTri);

  const coMuiGio = /(Z|[+-]\d{2}:?\d{2})$/i.test(chuoi);

  const ngay = new Date(coMuiGio ? chuoi : `${chuoi}Z`);

  return Number.isNaN(ngay.getTime()) ? null : ngay;
}

export function thoiGianTuongDoi(giaTri) {
  const ngay = docThoiDiem(giaTri);

  if (!ngay) {
    return "";
  }

  const giay = Math.floor((Date.now() - ngay.getTime()) / 1000);

  if (giay < 45) {
    return "Vừa xong";
  }

  const phut = Math.floor(giay / 60);

  if (phut < 60) {
    return `${phut} phút trước`;
  }

  const gio = Math.floor(phut / 60);

  if (gio < 24) {
    return `${gio} giờ trước`;
  }

  const soNgay = Math.floor(gio / 24);

  if (soNgay < 7) {
    return `${soNgay} ngày trước`;
  }

  return ngay.toLocaleDateString("vi-VN");
}

export function gioPhut(giaTri) {
  const ngay = docThoiDiem(giaTri);

  return ngay
    ? ngay.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
    : "";
}

// Danh sách cuộc trò chuyện: hôm nay hiện giờ, ngày khác hiện dd/MM.
export function nhanThoiGianNgan(giaTri) {
  const ngay = docThoiDiem(giaTri);

  if (!ngay) {
    return "";
  }

  const homNay = new Date().toDateString() === ngay.toDateString();

  return homNay
    ? gioPhut(giaTri)
    : ngay.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}
