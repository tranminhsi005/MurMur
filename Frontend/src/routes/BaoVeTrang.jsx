import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

function BaoVeTrang({ children }) {
  const { nguoiDung, dangKhoiTao } = useAuth();

  const location = useLocation();

  if (dangKhoiTao) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-sm text-neutral-500">
          Đang kiểm tra đăng nhập...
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
