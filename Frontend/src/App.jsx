import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import {
  Cursor,
  CursorContainer,
  CursorFollow,
  CursorProvider,
} from "@animate-ui/react/primitives/cursor";

import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { useSampleAnimations } from "./effects/sampleAnimations";

import BaoVeTrang from "./routes/BaoVeTrang";
import AppLayout from "./components/layout/AppLayout";

import DangNhap from "./pages/xac-thuc/DangNhap";
import DangKy from "./pages/xac-thuc/DangKy";

import BangTin from "./pages/BangTin";
import ChiTietBaiViet from "./pages/ChiTietBaiViet";
import TimKiem from "./pages/TimKiem";
import HoSo from "./pages/HoSo";

import ThongBao from "./pages/ThongBao";
import Chat from "./pages/Chat";

// Con trỏ Animate UI: mũi tên dính vào con trỏ, nhãn bám theo bằng spring.
// "global" = thay con trỏ trên toàn trang. Màn hình cảm ứng tự được bỏ qua.
function ConTro() {
  return (
    <CursorProvider global>
      <CursorContainer>
        <Cursor className="z-[9999]">
          <svg
            className="size-6 text-ink-primary drop-shadow-[0_1px_2px_rgba(0,0,0,0.28)]"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 40 40"
            aria-hidden="true"
          >
            <path
              fill="currentColor"
              stroke="var(--surface-card)"
              strokeWidth="2.5"
              paintOrder="stroke"
              d="M1.8 4.4 7 36.2c.3 1.8 2.6 2.3 3.6.8l3.9-5.7c1.7-2.5 4.5-4.1 7.5-4.3l6.9-.5c1.8-.1 2.5-2.4 1.1-3.5L5 2.5c-1.4-1.1-3.5 0-3.3 1.9Z"
            />
          </svg>
        </Cursor>

        <CursorFollow
          className="z-[9999]"
          side="bottom"
          sideOffset={15}
          align="end"
          alignOffset={5}
        >
          <div className="rounded-md border border-border-subtle bg-accent-solid px-2 py-0.5 text-[11px] font-bold tracking-wide text-on-accent shadow-lg">
            MurMur
          </div>
        </CursorFollow>
      </CursorContainer>
    </CursorProvider>
  );
}

// Điều hướng đến hồ sơ của người dùng hiện tại nếu truy cập /ho-so
function DieuHuongHoSoCuaToi() {
  const { nguoiDung } = useAuth();

  if (!nguoiDung?.tenDangNhap) {
    return <Navigate to="/bang-tin" replace />;
  }

  return (
    <Navigate
      to={`/ho-so/${encodeURIComponent(nguoiDung.tenDangNhap)}`}
      replace
    />
  );
}

function App() {
  useSampleAnimations();

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Xác thực (không dùng layout chính) */}
          <Route path="/dang-nhap" element={<DangNhap />} />
          <Route path="/dang-ky" element={<DangKy />} />

          {/* Layout chính: AppLayout đứng yên, chỉ nội dung bên trong đổi và
              có animation vào / ra. Các trang con render qua <Outlet /> */}
          <Route
            element={
              <BaoVeTrang>
                <AppLayout />
              </BaoVeTrang>
            }
          >
            <Route path="/bang-tin" element={<BangTin />} />
            <Route path="/bai-viet/:maBaiViet" element={<ChiTietBaiViet />} />
            <Route path="/tim-kiem" element={<TimKiem />} />
            <Route path="/ho-so" element={<DieuHuongHoSoCuaToi />} />
            <Route path="/ho-so/:tenDangNhap" element={<HoSo />} />

            <Route path="/thong-bao" element={<ThongBao />} />
            <Route path="/tin-nhan" element={<Chat />} />
          </Route>

          <Route path="/" element={<Navigate to="/bang-tin" replace />} />
          <Route path="*" element={<Navigate to="/bang-tin" replace />} />
        </Routes>

        <ConTro />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
