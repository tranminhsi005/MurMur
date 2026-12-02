import { useEffect, useId, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Check,
  LoaderCircle,
  LogOut,
  Pencil,
  Search,
  UserMinus,
  UserPlus,
} from "lucide-react";

import {
  capNhatThongTinNhom,
  layChiTietCuocTroChuyen,
  roiNhomChat,
  themThanhVienNhom,
  xoaThanhVienNhom,
} from "../../api/chatApi";
import { timKiemNguoiDung } from "../../api/nguoiDungApi";
import { cungMa } from "../../utils/camXuc";
import Avatar from "../common/Avatar";
import Modal from "../common/Modal";
import AlertBanner from "../common/AlertBanner";

function layThongBaoLoi(error) {
  const duLieuLoi = error.response?.data;

  return (
    duLieuLoi?.thong_bao ||
    duLieuLoi?.detail ||
    duLieuLoi?.title ||
    "Không thể cập nhật thông tin nhóm."
  );
}

function ModalThongTinNhom({
  cuocTroChuyen,
  maToi,
  nguoiOnline,
  onDong,
  onCapNhatCuoc,
  onRoiNhom,
}) {
  const nameInputId = useId();
  const addSearchId = useId();

  const [chiTiet, setChiTiet] = useState(cuocTroChuyen);
  const [dangTaiChiTiet, setDangTaiChiTiet] = useState(true);

  const [dangSuaTen, setDangSuaTen] = useState(false);
  const [tenMoi, setTenMoi] = useState(cuocTroChuyen.tenCuocTroChuyen || "");
  const [dangLuuTen, setDangLuuTen] = useState(false);

  const [tuKhoaThem, setTuKhoaThem] = useState("");
  const [ketQuaTim, setKetQuaTim] = useState([]);
  const [dangTim, setDangTim] = useState(false);
  const [thanhVienThem, setThanhVienThem] = useState([]);
  const [dangThem, setDangThem] = useState(false);

  const [maDangXoa, setMaDangXoa] = useState("");
  const [dangRoi, setDangRoi] = useState(false);
  const [loi, setLoi] = useState("");

  useEffect(
    function () {
      const boDieuKhien = new AbortController();

      async function taiChiTiet() {
        setDangTaiChiTiet(true);

        try {
          const duLieu = await layChiTietCuocTroChuyen(
            cuocTroChuyen.maCuocTroChuyen,
            boDieuKhien.signal,
          );

          if (!boDieuKhien.signal.aborted && duLieu) {
            setChiTiet(duLieu);
            setTenMoi(duLieu.tenCuocTroChuyen || "");
            onCapNhatCuoc(duLieu);
          }
        } catch {
          // Giữ dữ liệu hiện có nếu không tải lại được chi tiết.
        } finally {
          if (!boDieuKhien.signal.aborted) {
            setDangTaiChiTiet(false);
          }
        }
      }

      taiChiTiet();

      return function () {
        boDieuKhien.abort();
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cuocTroChuyen.maCuocTroChuyen],
  );

  const danhSachThanhVien = useMemo(
    function () {
      return chiTiet?.danhSachThanhVien || [];
    },
    [chiTiet],
  );
  const laQuanTri = Boolean(chiTiet?.laQuanTri);

  useEffect(
    function () {
      const tuKhoaSach = tuKhoaThem.trim();

      if (!tuKhoaSach || !laQuanTri) {
        return;
      }

      const boDieuKhien = new AbortController();

      const boDem = setTimeout(async function () {
        setDangTim(true);

        try {
          const du = await timKiemNguoiDung(
            tuKhoaSach,
            1,
            10,
            boDieuKhien.signal,
          );

          if (!boDieuKhien.signal.aborted) {
            const tapHienCo = new Set(
              danhSachThanhVien.map((tv) =>
                String(tv.maNguoiDung).toLowerCase(),
              ),
            );

            setKetQuaTim(
              (du.danhSach || []).filter(function (nguoi) {
                return !tapHienCo.has(
                  String(nguoi.maNguoiDung).toLowerCase(),
                );
              }),
            );
          }
        } catch {
          // Bỏ qua lỗi khi gõ.
        } finally {
          if (!boDieuKhien.signal.aborted) {
            setDangTim(false);
          }
        }
      }, 350);

      return function () {
        clearTimeout(boDem);
        boDieuKhien.abort();
      };
    },
    [tuKhoaThem, laQuanTri, danhSachThanhVien],
  );

  async function xuLyLuuTen(event) {
    event.preventDefault();

    const tenSach = tenMoi.trim();

    if (!tenSach) {
      setLoi("Tên nhóm không được để trống.");
      return;
    }

    setDangLuuTen(true);
    setLoi("");

    try {
      const capNhat = await capNhatThongTinNhom(
        chiTiet.maCuocTroChuyen,
        tenSach,
      );
      setChiTiet(capNhat);
      onCapNhatCuoc(capNhat);
      setDangSuaTen(false);
    } catch (error) {
      setLoi(layThongBaoLoi(error));
    } finally {
      setDangLuuTen(false);
    }
  }

  function xuLyChonThem(nguoi) {
    setThanhVienThem(function (cu) {
      const daChon = cu.some((x) => cungMa(x.maNguoiDung, nguoi.maNguoiDung));
      return daChon
        ? cu.filter((x) => !cungMa(x.maNguoiDung, nguoi.maNguoiDung))
        : [...cu, nguoi];
    });
  }

  async function xuLyThemThanhVien() {
    if (thanhVienThem.length === 0 || dangThem) {
      return;
    }

    setDangThem(true);
    setLoi("");

    try {
      const capNhat = await themThanhVienNhom(
        chiTiet.maCuocTroChuyen,
        thanhVienThem.map((x) => x.maNguoiDung),
      );
      setChiTiet(capNhat);
      onCapNhatCuoc(capNhat);
      setThanhVienThem([]);
      setTuKhoaThem("");
      setKetQuaTim([]);
    } catch (error) {
      setLoi(layThongBaoLoi(error));
    } finally {
      setDangThem(false);
    }
  }

  async function xuLyXoaThanhVien(tv) {
    if (maDangXoa) {
      return;
    }

    const xacNhan = window.confirm(
      `Bạn có chắc muốn xóa ${tv.hoTen} khỏi nhóm?`,
    );

    if (!xacNhan) {
      return;
    }

    setMaDangXoa(tv.maNguoiDung);
    setLoi("");

    try {
      await xoaThanhVienNhom(chiTiet.maCuocTroChuyen, tv.maNguoiDung);
      const moi = {
        ...chiTiet,
        danhSachThanhVien: danhSachThanhVien.filter(
          (x) => !cungMa(x.maNguoiDung, tv.maNguoiDung),
        ),
        soThanhVien: Math.max(0, (chiTiet.soThanhVien || 1) - 1),
      };
      setChiTiet(moi);
      onCapNhatCuoc(moi);
    } catch (error) {
      setLoi(layThongBaoLoi(error));
    } finally {
      setMaDangXoa("");
    }
  }

  async function xuLyRoiNhom() {
    if (dangRoi) {
      return;
    }

    const xacNhan = window.confirm("Bạn có chắc chắn muốn rời khỏi nhóm này?");
    if (!xacNhan) {
      return;
    }

    setDangRoi(true);
    setLoi("");

    try {
      await roiNhomChat(chiTiet.maCuocTroChuyen);
      onRoiNhom(chiTiet.maCuocTroChuyen);
    } catch (error) {
      setLoi(layThongBaoLoi(error));
      setDangRoi(false);
    }
  }

  return (
    <Modal
      title="Thông tin nhóm"
      size="md"
      locked={dangLuuTen || dangThem || dangRoi}
      onClose={onDong}
    >
      <div className="space-y-5 p-5">
        {loi && <AlertBanner variant="error" message={loi} />}

        {/* Tên nhóm */}
        <div className="rounded-xl border border-border-subtle bg-surface-subtle/40 p-4">
          {dangSuaTen ? (
            <form onSubmit={xuLyLuuTen} className="space-y-3">
              <label
                htmlFor={nameInputId}
                className="block text-xs font-semibold text-ink-secondary"
              >
                Tên nhóm mới
              </label>

              <input
                id={nameInputId}
                type="text"
                maxLength={100}
                value={tenMoi}
                onChange={function (e) {
                  setTenMoi(e.target.value);
                }}
                className="min-h-10 w-full rounded-xl border border-border-control bg-surface-card px-3 py-2 text-sm text-ink-primary outline-none focus:border-accent-solid"
              />

              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={dangLuuTen || !tenMoi.trim()}
                  className="min-h-9 rounded-lg bg-accent-solid px-3.5 py-1.5 text-xs font-semibold text-on-accent hover:bg-accent-hover disabled:opacity-50"
                >
                  {dangLuuTen ? "Đang lưu..." : "Lưu tên"}
                </button>

                <button
                  type="button"
                  onClick={function () {
                    setDangSuaTen(false);
                    setTenMoi(chiTiet?.tenCuocTroChuyen || "");
                  }}
                  className="min-h-9 rounded-lg border border-border-subtle bg-surface-card px-3.5 py-1.5 text-xs font-semibold text-ink-secondary hover:bg-surface-hover"
                >
                  Hủy
                </button>
              </div>
            </form>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-subtle">
                  Nhóm chat · {chiTiet?.soThanhVien || danhSachThanhVien.length}{" "}
                  thành viên
                </p>
                <p className="mt-1 truncate text-base font-bold text-ink-primary">
                  {chiTiet?.tenCuocTroChuyen || "Nhóm chat"}
                </p>
              </div>

              {laQuanTri && (
                <button
                  type="button"
                  onClick={function () {
                    setDangSuaTen(true);
                  }}
                  className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-xl border border-border-control bg-surface-card px-3 py-1.5 text-xs font-semibold text-ink-primary hover:bg-surface-hover"
                >
                  <Pencil size={13} aria-hidden="true" />
                  <span>Đổi tên</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Thêm thành viên (chỉ quản trị) */}
        {laQuanTri && (
          <div className="rounded-xl border border-border-subtle bg-surface-subtle/40 p-4">
            <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-secondary">
              <UserPlus size={14} aria-hidden="true" />
              <span>Thêm thành viên</span>
            </h3>

            <div className="relative mt-2.5">
              <label htmlFor={addSearchId} className="sr-only">
                Tìm người dùng để thêm vào nhóm
              </label>
              <Search
                size={15}
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-subtle"
              />
              <input
                id={addSearchId}
                type="search"
                value={tuKhoaThem}
                onChange={function (e) {
                  setTuKhoaThem(e.target.value);
                }}
                placeholder="Tìm người dùng để thêm..."
                className="min-h-10 w-full rounded-xl border border-border-control bg-surface-card py-2 pl-9 pr-3 text-sm text-ink-primary outline-none placeholder:text-ink-subtle focus:border-accent-solid"
              />
            </div>

            {tuKhoaThem.trim() && (
              <div className="mt-2 max-h-40 space-y-1 overflow-y-auto">
                {dangTim ? (
                  <div className="flex justify-center py-3 text-ink-muted">
                    <LoaderCircle
                      size={16}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  </div>
                ) : ketQuaTim.length === 0 ? (
                  <p className="py-2 text-center text-xs text-ink-subtle">
                    Không tìm thấy thành viên mới phù hợp.
                  </p>
                ) : (
                  ketQuaTim.map(function (nguoi) {
                    const daChon = thanhVienThem.some((x) =>
                      cungMa(x.maNguoiDung, nguoi.maNguoiDung),
                    );

                    return (
                      <button
                        key={nguoi.maNguoiDung}
                        type="button"
                        onClick={function () {
                          xuLyChonThem(nguoi);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-surface-hover"
                      >
                        <Avatar
                          src={nguoi.anhDaiDienUrl}
                          name={nguoi.hoTen}
                          size="h-8 w-8"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-ink-primary">
                            {nguoi.hoTen}
                          </p>
                          <p className="truncate text-[11px] text-ink-subtle">
                            @{nguoi.tenDangNhap}
                          </p>
                        </div>
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                            daChon
                              ? "border-accent-solid bg-accent-solid text-on-accent"
                              : "border-border-control bg-surface-card"
                          }`}
                        >
                          {daChon && <Check size={12} aria-hidden="true" />}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {thanhVienThem.length > 0 && (
              <button
                type="button"
                disabled={dangThem}
                onClick={xuLyThemThanhVien}
                className="mt-3 flex min-h-10 w-full items-center justify-center gap-2 rounded-xl bg-accent-solid px-4 py-2 text-xs font-semibold text-on-accent hover:bg-accent-hover disabled:opacity-50"
              >
                {dangThem ? (
                  <LoaderCircle
                    size={15}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <UserPlus size={15} aria-hidden="true" />
                )}
                <span>Thêm {thanhVienThem.length} thành viên đã chọn</span>
              </button>
            )}
          </div>
        )}

        {/* Danh sách thành viên */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
              Thành viên
            </h3>
            {dangTaiChiTiet && (
              <LoaderCircle
                size={14}
                className="animate-spin text-ink-muted"
                aria-hidden="true"
              />
            )}
          </div>

          <ul className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
            {danhSachThanhVien.map(function (tv) {
              const laChinhToi = cungMa(tv.maNguoiDung, maToi);
              const trucTuyen = Boolean(
                nguoiOnline?.[String(tv.maNguoiDung).toLowerCase()] ??
                  tv.dangTrucTuyen,
              );
              const hoSoUrl = tv.tenDangNhap
                ? `/ho-so/${encodeURIComponent(tv.tenDangNhap)}`
                : "/tim-kiem";

              return (
                <li
                  key={tv.maNguoiDung}
                  className="flex items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-surface-subtle/60"
                >
                  <Link
                    to={hoSoUrl}
                    onClick={onDong}
                    className="relative shrink-0"
                  >
                    <Avatar
                      src={tv.anhDaiDienUrl}
                      name={tv.hoTen}
                      size="h-9 w-9"
                    />
                    {trucTuyen && (
                      <span
                        title="Đang hoạt động"
                        className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-surface-card"
                      />
                    )}
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Link
                        to={hoSoUrl}
                        onClick={onDong}
                        className="truncate text-sm font-bold text-ink-primary hover:underline"
                      >
                        {tv.hoTen}
                        {laChinhToi ? " (Bạn)" : ""}
                      </Link>

                      {tv.vaiTro === "quan_tri" && (
                        <span className="shrink-0 rounded-full border border-border-subtle bg-surface-subtle px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
                          Quản trị
                        </span>
                      )}
                    </div>

                    <p className="truncate text-xs text-ink-subtle">
                      @{tv.tenDangNhap}
                    </p>
                  </div>

                  {laQuanTri && !laChinhToi && (
                    <button
                      type="button"
                      disabled={maDangXoa === tv.maNguoiDung}
                      onClick={function () {
                        xuLyXoaThanhVien(tv);
                      }}
                      title="Xóa khỏi nhóm"
                      aria-label={`Xóa ${tv.hoTen} khỏi nhóm`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-danger-bg hover:text-danger-text disabled:opacity-50"
                    >
                      {maDangXoa === tv.maNguoiDung ? (
                        <LoaderCircle
                          size={14}
                          className="animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <UserMinus size={14} aria-hidden="true" />
                      )}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* Rời nhóm */}
        <div className="border-t border-border-subtle pt-4">
          <button
            type="button"
            disabled={dangRoi}
            onClick={xuLyRoiNhom}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-xl border border-border-control bg-surface-card px-4 py-2 text-xs font-semibold text-danger-text transition hover:bg-danger-bg disabled:opacity-50"
          >
            {dangRoi ? (
              <LoaderCircle
                size={15}
                className="animate-spin"
                aria-hidden="true"
              />
            ) : (
              <LogOut size={15} aria-hidden="true" />
            )}
            <span>Rời nhóm chat</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}

export default ModalThongTinNhom;
