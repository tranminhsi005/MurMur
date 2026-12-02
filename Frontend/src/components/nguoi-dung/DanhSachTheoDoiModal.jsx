import { useEffect, useState } from "react";
import { LoaderCircle, Users, ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

import {
  layDanhSachNguoiTheoDoi,
  layDanhSachDangTheoDoi,
} from "../../api/theoDoiApi";
import Avatar from "../common/Avatar";
import Modal from "../common/Modal";
import AlertBanner from "../common/AlertBanner";
import EmptyState from "../common/EmptyState";
import NutTheoDoi from "./NutTheoDoi";

const KICH_THUOC_TRANG = 10;

function DanhSachTheoDoiModal({
  tenDangNhap,
  loaiDanhSach,
  nguoiDung,
  onDong,
}) {
  const [danhSach, setDanhSach] = useState([]);
  const [trang, setTrang] = useState(1);
  const [tongSoTrang, setTongSoTrang] = useState(0);
  const [tongSoKetQua, setTongSoKetQua] = useState(0);

  const [dangTai, setDangTai] = useState(true);
  const [thongBaoLoi, setThongBaoLoi] = useState("");

  const tieuDe =
    loaiDanhSach === "followers" ? "Người theo dõi" : "Đang theo dõi";

  useEffect(
    function () {
      const boDieuKhien = new AbortController();

      async function taiDanhSach() {
        setDangTai(true);
        setThongBaoLoi("");

        try {
          let ketQua;

          if (loaiDanhSach === "followers") {
            ketQua = await layDanhSachNguoiTheoDoi(
              tenDangNhap,
              trang,
              KICH_THUOC_TRANG,
              boDieuKhien.signal,
            );
          } else {
            ketQua = await layDanhSachDangTheoDoi(
              tenDangNhap,
              trang,
              KICH_THUOC_TRANG,
              boDieuKhien.signal,
            );
          }

          if (boDieuKhien.signal.aborted) {
            return;
          }

          setDanhSach(ketQua.danhSach || []);
          setTongSoTrang(ketQua.tongSoTrang || 0);
          setTongSoKetQua(ketQua.tongSoKetQua || 0);
        } catch (error) {
          if (boDieuKhien.signal.aborted) {
            return;
          }

          const duLieuLoi = error.response?.data;

          setThongBaoLoi(
            duLieuLoi?.thong_bao ||
              duLieuLoi?.detail ||
              "Không thể tải danh sách.",
          );
        } finally {
          if (!boDieuKhien.signal.aborted) {
            setDangTai(false);
          }
        }
      }

      taiDanhSach();

      return function () {
        boDieuKhien.abort();
      };
    },
    [tenDangNhap, loaiDanhSach, trang],
  );

  const footerPagination =
    !dangTai && !thongBaoLoi && tongSoTrang > 1 ? (
      <div className="flex items-center justify-center gap-5">
        <button
          type="button"
          disabled={trang <= 1}
          onClick={function () {
            setTrang(function (giaTri) {
              return giaTri - 1;
            });
          }}
          aria-label="Trang trước"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border-control text-ink-primary transition hover:bg-surface-hover disabled:opacity-40"
        >
          <ChevronLeft size={18} aria-hidden="true" />
        </button>

        <span className="text-xs font-medium tabular-nums text-ink-muted">
          {trang} / {tongSoTrang}
        </span>

        <button
          type="button"
          disabled={trang >= tongSoTrang}
          onClick={function () {
            setTrang(function (giaTri) {
              return giaTri + 1;
            });
          }}
          aria-label="Trang tiếp theo"
          className="flex h-9 w-9 items-center justify-center rounded-lg border border-border-control text-ink-primary transition hover:bg-surface-hover disabled:opacity-40"
        >
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>
    ) : null;

  return (
    <Modal
      title={tieuDe}
      subtitle={`${tongSoKetQua} người`}
      size="md"
      onClose={onDong}
      footer={footerPagination}
    >
      {dangTai && (
        <div
          role="status"
          aria-busy="true"
          className="py-12 text-center text-ink-muted"
        >
          <LoaderCircle
            size={24}
            className="mx-auto animate-spin"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm">Đang tải danh sách...</p>
        </div>
      )}

      {thongBaoLoi && (
        <div className="p-5">
          <AlertBanner variant="error" message={thongBaoLoi} />
        </div>
      )}

      {!dangTai && !thongBaoLoi && danhSach.length === 0 && (
        <EmptyState
          icon={Users}
          title="Chưa có dữ liệu"
          description="Danh sách này hiện chưa có người dùng nào."
          compact
        />
      )}

      {!dangTai &&
        !thongBaoLoi &&
        danhSach.map(function (item) {
          const laTaiKhoanCuaToi = item.maNguoiDung === nguoiDung?.maNguoiDung;

          return (
            <div
              key={item.maNguoiDung}
              className="flex items-center gap-3 border-b border-border-subtle px-5 py-4 last:border-b-0"
            >
              <Link
                to={`/ho-so/${encodeURIComponent(item.tenDangNhap)}`}
                onClick={onDong}
                className="shrink-0 rounded-full"
              >
                <Avatar src={item.anhDaiDienUrl} name={item.hoTen} />
              </Link>

              <div className="min-w-0 flex-1">
                <Link
                  to={`/ho-so/${encodeURIComponent(item.tenDangNhap)}`}
                  onClick={onDong}
                  className="block truncate text-sm font-bold text-ink-primary underline-offset-4 hover:underline"
                >
                  {item.hoTen}
                </Link>

                <p className="mt-0.5 truncate text-xs text-ink-subtle">
                  @{item.tenDangNhap}
                </p>

                {item.tieuSu && (
                  <p className="mt-1 line-clamp-1 text-xs text-ink-muted">
                    {item.tieuSu}
                  </p>
                )}
              </div>

              {!laTaiKhoanCuaToi && (
                <NutTheoDoi
                  tenDangNhap={item.tenDangNhap}
                  dangTheoDoi={item.dangTheoDoi}
                />
              )}
            </div>
          );
        })}
    </Modal>
  );
}

export default DanhSachTheoDoiModal;
