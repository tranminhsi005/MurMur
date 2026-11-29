import { useEffect, useState } from "react";

import {
  Search,
  X,
  LoaderCircle,
  Users,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import NguoiDungCard from "../components/nguoi-dung/NguoiDungCard";

import { timKiemNguoiDung } from "../api/nguoiDungApi";

const KICH_THUOC_TRANG = 10;

function layThongBaoLoi(error) {
  const duLieuLoi = error.response?.data;

  return (
    duLieuLoi?.thong_bao ||
    duLieuLoi?.detail ||
    duLieuLoi?.title ||
    "Không thể tìm kiếm người dùng."
  );
}

function TimKiem() {
  const [tuKhoa, setTuKhoa] = useState("");

  const [tuKhoaDaNhap, setTuKhoaDaNhap] = useState("");

  const [trang, setTrang] = useState(1);

  const [ketQua, setKetQua] = useState([]);

  const [tongSoKetQua, setTongSoKetQua] = useState(0);

  const [tongSoTrang, setTongSoTrang] = useState(0);

  const [dangTai, setDangTai] = useState(false);

  const [daTimKiem, setDaTimKiem] = useState(false);

  const [thongBaoLoi, setThongBaoLoi] = useState("");

  // ==========================================
  // 1. DEBOUNCE TỪ KHÓA
  // ==========================================

  useEffect(
    function () {
      const boDem = setTimeout(function () {
        setTuKhoaDaNhap(tuKhoa.trim());
        setTrang(1);
      }, 400);

      return function () {
        clearTimeout(boDem);
      };
    },
    [tuKhoa],
  );

  // ==========================================
  // 2. TÌM KIẾM NGƯỜI DÙNG
  // ==========================================

  useEffect(
    function () {
      const tuKhoaChuan = tuKhoaDaNhap.trim();

      if (tuKhoaChuan.length < 2) {
        setKetQua([]);
        setTongSoKetQua(0);
        setTongSoTrang(0);
        setThongBaoLoi("");
        setDangTai(false);
        setDaTimKiem(false);

        return;
      }

      const boDieuKhien = new AbortController();

      async function thucHienTimKiem() {
        setDangTai(true);
        setThongBaoLoi("");
        setDaTimKiem(true);

        try {
          const duLieu = await timKiemNguoiDung(
            tuKhoaChuan,
            trang,
            KICH_THUOC_TRANG,
            boDieuKhien.signal,
          );

          if (boDieuKhien.signal.aborted) {
            return;
          }

          setKetQua(duLieu.danhSach || []);

          setTongSoKetQua(duLieu.tongSoKetQua || 0);

          setTongSoTrang(duLieu.tongSoTrang || 0);
        } catch (error) {
          if (boDieuKhien.signal.aborted) {
            return;
          }

          setThongBaoLoi(layThongBaoLoi(error));
        } finally {
          if (!boDieuKhien.signal.aborted) {
            setDangTai(false);
          }
        }
      }

      thucHienTimKiem();

      return function () {
        boDieuKhien.abort();
      };
    },
    [tuKhoaDaNhap, trang],
  );

  // ==========================================
  // 3. XÓA TỪ KHÓA
  // ==========================================

  function xuLyXoaTuKhoa() {
    setTuKhoa("");
    setTuKhoaDaNhap("");
    setTrang(1);
    setKetQua([]);
    setDaTimKiem(false);
    setThongBaoLoi("");
  }

  // ==========================================
  // 4. GIAO DIỆN
  // ==========================================

  return (
    <div>
      <section className="px-5 pb-6 pt-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-400">
            DISCOVER PEOPLE
          </p>

          <h2 className="mt-2 text-2xl font-black tracking-tight text-neutral-950">
            Tìm kiếm
          </h2>

          <p className="mt-2 text-sm text-neutral-500">
            Tìm những người bạn muốn kết nối trên MurMur.
          </p>
        </section>

        {/* Ô tìm kiếm */}

        <section className="border-y border-neutral-100 px-5 py-5">
          <div className="relative">
            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
            />

            <input
              type="text"
              value={tuKhoa}
              onChange={function (event) {
                setTuKhoa(event.target.value.slice(0, 50));
              }}
              placeholder="Tìm theo tên hoặc username..."
              maxLength={50}
              autoComplete="off"
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-4 pl-12 pr-12 text-sm outline-none transition focus:border-black focus:bg-white focus:ring-2 focus:ring-black/5"
            />

            {tuKhoa && (
              <button
                type="button"
                onClick={xuLyXoaTuKhoa}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-black"
                aria-label="Xóa từ khóa"
              >
                <X size={18} />
              </button>
            )}
          </div>

          <p className="mt-2 text-xs text-neutral-400">
            Nhập ít nhất 2 ký tự để tìm kiếm.
          </p>
        </section>

        {/* Số lượng kết quả */}

        {!dangTai && daTimKiem && !thongBaoLoi && tuKhoaDaNhap.length >= 2 && (
          <div className="flex items-center justify-between px-5 py-4">
            <span className="text-sm font-semibold text-neutral-800">
              Kết quả tìm kiếm
            </span>

            <span className="text-xs text-neutral-400">
              {tongSoKetQua} người dùng
            </span>
          </div>
        )}

        {/* Loading */}

        {dangTai && (
          <div className="flex flex-col items-center py-16">
            <LoaderCircle size={28} className="animate-spin text-neutral-500" />

            <p className="mt-3 text-sm text-neutral-400">Đang tìm kiếm...</p>
          </div>
        )}

        {/* Lỗi */}

        {thongBaoLoi && (
          <div className="mx-5 my-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            {thongBaoLoi}
          </div>
        )}

        {/* Chưa tìm kiếm */}

        {!dangTai && !thongBaoLoi && tuKhoaDaNhap.length < 2 && (
          <div className="px-5 py-20 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-400">
              <Search size={29} />
            </div>

            <h3 className="mt-5 font-bold text-neutral-900">
              Tìm kiếm mọi người
            </h3>

            <p className="mt-2 text-sm text-neutral-500">
              Nhập tên hoặc username để tìm kiếm tài khoản.
            </p>
          </div>
        )}

        {/* Không có kết quả */}

        {!dangTai &&
          !thongBaoLoi &&
          daTimKiem &&
          tuKhoaDaNhap.length >= 2 &&
          ketQua.length === 0 && (
            <div className="px-5 py-20 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-neutral-100 text-neutral-400">
                <Users size={29} />
              </div>

              <h3 className="mt-5 font-bold text-neutral-900">
                Không tìm thấy người dùng
              </h3>

              <p className="mt-2 text-sm text-neutral-500">
                Thử tìm bằng tên hoặc username khác.
              </p>
            </div>
          )}

        {/* Danh sách kết quả */}

        {!dangTai && !thongBaoLoi && ketQua.length > 0 && (
          <div>
            {ketQua.map(function (nguoiDung) {
              return (
                <NguoiDungCard
                  key={nguoiDung.maNguoiDung}
                  nguoiDung={nguoiDung}
                />
              );
            })}
          </div>
        )}

        {/* Phân trang */}

        {!dangTai && !thongBaoLoi && tongSoTrang > 1 && (
          <div className="flex items-center justify-center gap-4 px-5 py-8">
            <button
              type="button"
              disabled={trang <= 1}
              onClick={function () {
                setTrang(function (trangCu) {
                  return trangCu - 1;
                });
              }}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Trang trước"
            >
              <ChevronLeft size={19} />
            </button>

            <span className="text-sm text-neutral-500">
              Trang {trang} / {tongSoTrang}
            </span>

            <button
              type="button"
              disabled={trang >= tongSoTrang}
              onClick={function () {
                setTrang(function (trangCu) {
                  return trangCu + 1;
                });
              }}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 text-neutral-600 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Trang tiếp theo"
            >
              <ChevronRight size={19} />
            </button>
          </div>
        )}
      </div>
  );
}

export default TimKiem;
