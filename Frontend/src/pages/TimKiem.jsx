import { useEffect, useId, useState } from "react";
import {
  Search,
  X,
  LoaderCircle,
  Users,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import NguoiDungCard from "../components/nguoi-dung/NguoiDungCard";
import AlertBanner from "../components/common/AlertBanner";
import EmptyState from "../components/common/EmptyState";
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
  const searchInputId = useId();
  const [tuKhoa, setTuKhoa] = useState("");
  const [tuKhoaDaNhap, setTuKhoaDaNhap] = useState("");
  const [trang, setTrang] = useState(1);

  const [ketQua, setKetQua] = useState([]);
  const [tongSoKetQua, setTongSoKetQua] = useState(0);
  const [tongSoTrang, setTongSoTrang] = useState(0);

  const [dangTai, setDangTai] = useState(false);
  const [daTimKiem, setDaTimKiem] = useState(false);
  const [thongBaoLoi, setThongBaoLoi] = useState("");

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

  function xuLyXoaTuKhoa() {
    setTuKhoa("");
    setTuKhoaDaNhap("");
    setTrang(1);
    setKetQua([]);
    setDaTimKiem(false);
    setThongBaoLoi("");
  }

  return (
    <div>
      <section className="px-4 pb-5 pt-6 sm:px-5">
        <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-ink-subtle">
          Discover people
        </p>

        <h2 className="mt-1.5 text-2xl font-black tracking-tight text-ink-primary">
          Tìm kiếm
        </h2>

        <p className="mt-1 text-sm text-ink-muted">
          Tìm những người bạn muốn kết nối trên MurMur.
        </p>
      </section>

      {/* Ô tìm kiếm */}
      <section className="border-y border-border-subtle bg-surface-subtle/35 px-4 py-4 sm:px-5 sm:py-5">
        <search>
          <form
            onSubmit={function (event) {
              event.preventDefault();
            }}
          >
            <label htmlFor={searchInputId} className="sr-only">
              Tìm kiếm người dùng theo tên hoặc username
            </label>

            <div className="relative">
              <Search
                size={18}
                aria-hidden="true"
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-subtle"
              />

              <input
                id={searchInputId}
                type="search"
                value={tuKhoa}
                onChange={function (event) {
                  setTuKhoa(event.target.value.slice(0, 50));
                }}
                placeholder="Tìm theo tên hoặc username..."
                maxLength={50}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                className="min-h-12 w-full rounded-xl border border-border-control bg-surface-card py-3 pl-11 pr-12 text-base text-ink-primary outline-none transition placeholder:text-ink-subtle focus:border-accent-solid sm:text-sm"
              />

              {tuKhoa && (
                <button
                  type="button"
                  onClick={xuLyXoaTuKhoa}
                  className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary"
                  aria-label="Xóa từ khóa tìm kiếm"
                >
                  <X size={17} aria-hidden="true" />
                </button>
              )}
            </div>
          </form>
        </search>

        <p className="mt-2 text-xs text-ink-subtle">
          Nhập ít nhất 2 ký tự để tìm kiếm.
        </p>
      </section>

      {/* Số lượng kết quả */}
      {!dangTai && daTimKiem && !thongBaoLoi && tuKhoaDaNhap.length >= 2 && (
        <div className="flex items-center justify-between border-b border-border-subtle px-4 py-3.5 sm:px-5">
          <span className="text-sm font-bold text-ink-primary">
            Kết quả tìm kiếm
          </span>

          <span className="text-xs font-medium tabular-nums text-ink-subtle">
            {tongSoKetQua} người dùng
          </span>
        </div>
      )}

      {/* Loading */}
      {dangTai && (
        <div
          role="status"
          aria-busy="true"
          className="flex flex-col items-center py-16 text-ink-muted"
        >
          <LoaderCircle
            size={26}
            className="animate-spin"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm">Đang tìm kiếm...</p>
        </div>
      )}

      {/* Lỗi */}
      {thongBaoLoi && (
        <div className="px-4 py-5 sm:px-5">
          <AlertBanner variant="error" message={thongBaoLoi} />
        </div>
      )}

      {/* Chưa tìm kiếm */}
      {!dangTai && !thongBaoLoi && tuKhoaDaNhap.length < 2 && (
        <EmptyState
          icon={Search}
          title="Tìm kiếm mọi người"
          description="Nhập tên hoặc username để tìm kiếm tài khoản trên MurMur."
        />
      )}

      {/* Không có kết quả */}
      {!dangTai &&
        !thongBaoLoi &&
        daTimKiem &&
        tuKhoaDaNhap.length >= 2 &&
        ketQua.length === 0 && (
          <EmptyState
            icon={Users}
            title="Không tìm thấy người dùng"
            description="Thử tìm bằng tên hoặc username khác."
          />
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
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-control text-ink-primary transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Trang trước"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>

          <span className="text-sm font-medium tabular-nums text-ink-muted">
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
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border-control text-ink-primary transition hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Trang tiếp theo"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

export default TimKiem;
