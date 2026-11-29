import {
  HubConnectionBuilder,
  HubConnectionState,
  LogLevel,
} from "@microsoft/signalr";

// VITE_API_BASE_URL = https://localhost:7193/api  →  hub = https://localhost:7193/hubs/chat
function layDiaChiHub() {
  const goc = (import.meta.env.VITE_API_BASE_URL || "").replace(
    /\/api\/?$/,
    "",
  );

  return `${goc}/hubs/chat`;
}

let ketNoi = null;
let soNguoiDung = 0;
let boDemNgat = null;
let dangKhoiDong = null;

// Mỗi component dùng hub "thuê" kết nối, trả lại khi hủy.
// Khi không còn ai dùng (đăng xuất) thì ngắt kết nối.
export function thueKetNoi() {
  if (boDemNgat) {
    clearTimeout(boDemNgat);
    boDemNgat = null;
  }

  if (!ketNoi) {
    ketNoi = new HubConnectionBuilder()
      .withUrl(layDiaChiHub(), {
        accessTokenFactory: function () {
          return localStorage.getItem("accessToken") || "";
        },
      })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build();
  }

  soNguoiDung += 1;

  return ketNoi;
}

export function khoiDongKetNoi() {
  if (!ketNoi) {
    return Promise.resolve();
  }

  if (ketNoi.state === HubConnectionState.Disconnected && !dangKhoiDong) {
    dangKhoiDong = ketNoi
      .start()
      .catch(function (error) {
        console.warn("Không thể kết nối SignalR:", error);
      })
      .finally(function () {
        dangKhoiDong = null;
      });
  }

  return dangKhoiDong || Promise.resolve();
}

export function traKetNoi() {
  soNguoiDung = Math.max(0, soNguoiDung - 1);

  if (soNguoiDung > 0 || !ketNoi) {
    return;
  }

  // Chờ một chút để tránh ngắt oan khi StrictMode / đổi trang.
  boDemNgat = setTimeout(function () {
    if (soNguoiDung === 0 && ketNoi) {
      ketNoi.stop().catch(function () {});
      ketNoi = null;
    }

    boDemNgat = null;
  }, 400);
}

// Gọi phương thức trên hub (BatDauNhap / NgungNhap).
export async function guiHub(tenPhuongThuc, ...thamSo) {
  await khoiDongKetNoi();

  if (ketNoi?.state === HubConnectionState.Connected) {
    return ketNoi.invoke(tenPhuongThuc, ...thamSo);
  }
}
