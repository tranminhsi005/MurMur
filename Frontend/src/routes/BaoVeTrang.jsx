import { Navigate, useLocation } from "react-router-dom";
import { LoaderCircle, MessageCircle } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

function BaoVeTrang({ children }) {
  const { nguoiDung, dangKhoiTao } = useAuth();

  const location = useLocation();

  if (dangKhoiTao) {
    return (
      <div
        role="status"
        className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface-canvas px-4 text-ink-primary"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-solid text-on-accent shadow-sm">
          <MessageCircle size={22} aria-hidden="true" />
        </div>
        <div className="flex items-center gap-2 text-sm font-medium text-ink-muted">
          <LoaderCircle
            size={16}
            className="animate-spin"
            aria-hidden="true"
          />
          <span>Đang kiểm tra đăng nhập...</span>
        </div>
      </div>
    );
  }

  if (!nguoiDung) {
    return <Navigate to="/dang-nhap" replace state={{ from: location }} />;
  }

  return children;
}

export default BaoVeTrang;
