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
        className={`flex min-w-32 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
          trangThai
            ? "border border-neutral-200 bg-white text-neutral-800 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            : "bg-black text-white hover:bg-neutral-800"
        }`}
      >
        {dangXuLy ? (
          <LoaderCircle size={17} className="animate-spin" />
        ) : trangThai ? (
          <UserCheck size={17} />
        ) : (
          <UserPlus size={17} />
        )}

        {dangXuLy ? "Đang xử lý..." : trangThai ? "Đang theo dõi" : "Theo dõi"}
      </button>

      {thongBaoLoi && (
        <div
          role="alert"
          className="absolute right-0 top-full z-20 mt-2 w-64 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-600 shadow-lg"
        >
          {thongBaoLoi}
        </div>
      )}
    </div>
  );
}

export default NutTheoDoi;
