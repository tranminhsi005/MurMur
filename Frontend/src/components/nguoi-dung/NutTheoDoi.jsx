import { useEffect, useState } from "react";
import { UserPlus, UserCheck, LoaderCircle } from "lucide-react";

import { theoDoiNguoiDung, boTheoDoiNguoiDung } from "../../api/theoDoiApi";

function NutTheoDoi({ tenDangNhap, dangTheoDoi, onCapNhat }) {
  const [trangThai, setTrangThai] = useState(Boolean(dangTheoDoi));
  const [dangXuLy, setDangXuLy] = useState(false);
  const [thongBaoLoi, setThongBaoLoi] = useState("");

  useEffect(
    function () {
      setTrangThai(Boolean(dangTheoDoi));
    },
    [dangTheoDoi, tenDangNhap],
  );

  async function xuLyTheoDoi() {
    if (dangXuLy) {
      return;
    }

    setDangXuLy(true);
    setThongBaoLoi("");

    try {
      const ketQua = trangThai
        ? await boTheoDoiNguoiDung(tenDangNhap)
        : await theoDoiNguoiDung(tenDangNhap);

      setTrangThai(ketQua.dangTheoDoi);

      if (onCapNhat) {
        onCapNhat(ketQua);
      }
    } catch (error) {
      const duLieuLoi = error.response?.data;

      setThongBaoLoi(
        duLieuLoi?.thong_bao ||
          duLieuLoi?.detail ||
          duLieuLoi?.title ||
          "Không thể cập nhật trạng thái theo dõi.",
      );
    } finally {
      setDangXuLy(false);
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={xuLyTheoDoi}
        disabled={dangXuLy}
        aria-pressed={trangThai}
        className={`flex min-h-10 min-w-32 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
          trangThai
            ? "border border-border-control bg-surface-card text-ink-primary hover:border-danger-border hover:bg-danger-bg hover:text-danger-text"
            : "bg-accent-solid text-on-accent hover:bg-accent-hover"
        }`}
      >
        {dangXuLy ? (
          <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
        ) : trangThai ? (
          <UserCheck size={16} aria-hidden="true" />
        ) : (
          <UserPlus size={16} aria-hidden="true" />
        )}

        <span>
          {dangXuLy ? "Đang xử lý..." : trangThai ? "Đang theo dõi" : "Theo dõi"}
        </span>
      </button>

      {thongBaoLoi && (
        <div
          role="alert"
          className="absolute right-0 top-full z-20 mt-2 w-64 rounded-xl border border-danger-border bg-danger-bg p-3 text-xs text-danger-text shadow-lg"
        >
          {thongBaoLoi}
        </div>
      )}
    </div>
  );
}

export default NutTheoDoi;
