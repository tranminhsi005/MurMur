import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

import {
  X,
  LoaderCircle,
  Users,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { Link } from "react-router-dom";

import {
  layDanhSachNguoiTheoDoi,
  layDanhSachDangTheoDoi,
} from "../../api/theoDoiApi";

import Avatar from "../common/Avatar";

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

  // ==========================================
  // TẢI DANH SÁCH
  // ==========================================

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

  return createPortal(
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center bg-black/50 px-3 py-5 backdrop-blur-sm animate-modal-backdrop"
      onMouseDown={function (event) {
        if (event.target === event.currentTarget) {
          onDong();
        }
      }}
    >
      <div className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl animate-modal-spring">
        {/* Header */}

        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
          <div>
            <h2 className="font-bold text-neutral-950">{tieuDe}</h2>

            <p className="mt-1 text-xs text-neutral-400">
              {tongSoKetQua} người
            </p>
          </div>

          <button
            type="button"
            onClick={onDong}
            className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-100"
          >
            <X size={19} />
          </button>
        </div>

        {/* Nội dung */}

        <div className="min-h-0 flex-1 overflow-y-auto">
          {dangTai && (
            <div className="py-12 text-center">
              <LoaderCircle
                size={25}
                className="mx-auto animate-spin text-neutral-400"
              />

              <p className="mt-3 text-sm text-neutral-400">
                Đang tải danh sách...
              </p>
            </div>
          )}

          {thongBaoLoi && (
            <div className="m-5 rounded-xl bg-red-50 p-4 text-sm text-red-600">
              {thongBaoLoi}
            </div>
          )}

          {!dangTai && !thongBaoLoi && danhSach.length === 0 && (
            <div className="px-5 py-14 text-center">
              <Users size={30} className="mx-auto text-neutral-300" />

              <p className="mt-3 text-sm text-neutral-500">Chưa có dữ liệu.</p>
            </div>
          )}

          {!dangTai &&
            !thongBaoLoi &&
            danhSach.map(function (item) {
              const laTaiKhoanCuaToi =
                item.maNguoiDung === nguoiDung?.maNguoiDung;

              return (
                <div
                  key={item.maNguoiDung}
                  className="flex items-center gap-3 border-b border-neutral-100 px-5 py-4"
                >
                  <Avatar src={item.anhDaiDienUrl} name={item.hoTen} />

                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/ho-so/${encodeURIComponent(item.tenDangNhap)}`}
                      onClick={onDong}
                      className="block truncate text-sm font-bold text-neutral-900 hover:underline"
                    >
                      {item.hoTen}
                    </Link>

                    <p className="mt-0.5 truncate text-xs text-neutral-400">
                      @{item.tenDangNhap}
                    </p>

                    {item.tieuSu && (
                      <p className="mt-1 line-clamp-1 text-xs text-neutral-500">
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
        </div>

        {/* Phân trang */}

        {!dangTai && !thongBaoLoi && tongSoTrang > 1 && (
          <div className="flex items-center justify-center gap-5 border-t border-neutral-100 px-5 py-3">
            <button
              type="button"
              disabled={trang <= 1}
              onClick={function () {
                setTrang(function (giaTri) {
                  return giaTri - 1;
                });
              }}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-100 disabled:opacity-40"
            >
              <ChevronLeft size={18} />
            </button>

            <span className="text-xs text-neutral-500">
              {trang}/{tongSoTrang}
            </span>

            <button
              type="button"
              disabled={trang >= tongSoTrang}
              onClick={function () {
                setTrang(function (giaTri) {
                  return giaTri + 1;
                });
              }}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-100 disabled:opacity-40"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}

export default DanhSachTheoDoiModal;
