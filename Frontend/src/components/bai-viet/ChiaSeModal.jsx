import { useEffect, useId, useState } from "react";
import { Link } from "react-router-dom";
import { LoaderCircle, Quote, Repeat2, Trash2 } from "lucide-react";

import { taoChiaSe, layDanhSachChiaSe, xoaChiaSe } from "../../api/baiVietApi";
import { thoiGianTuongDoi } from "../../utils/thoiGian";
import { cungMa } from "../../utils/camXuc";
import Avatar from "../common/Avatar";
import Modal from "../common/Modal";
import AlertBanner from "../common/AlertBanner";

function ChiaSeModal({ baiViet, nguoiDung, onDong, onThanhCong }) {
  const quoteInputId = useId();
  const [tab, setTab] = useState("chia-se");
  const [noiDungKemTheo, setNoiDungKemTheo] = useState("");
  const [dangXuLy, setDangXuLy] = useState(false);
  const [thongBaoLoi, setThongBaoLoi] = useState("");
  const [thongBaoThanhCong, setThongBaoThanhCong] = useState("");

  // Danh sách lượt chia sẻ / trích dẫn.
  const [danhSach, setDanhSach] = useState([]);
  const [trang, setTrang] = useState(1);
  const [tongSoTrang, setTongSoTrang] = useState(0);
  const [tongSoKetQua, setTongSoKetQua] = useState(0);
  const [dangTaiDanhSach, setDangTaiDanhSach] = useState(false);
  const [dangTaiThem, setDangTaiThem] = useState(false);
  const [daTaiDanhSach, setDaTaiDanhSach] = useState(false);
  const [maDangXoa, setMaDangXoa] = useState(null);

  function layLoi(error) {
    const duLieuLoi = error.response?.data;

    return (
      duLieuLoi?.thong_bao ||
      duLieuLoi?.detail ||
      duLieuLoi?.title ||
      "Không thể thực hiện chia sẻ."
    );
  }

  useEffect(
    function () {
      if (tab !== "danh-sach" || daTaiDanhSach) {
        return;
      }

      const boDieuKhien = new AbortController();

      async function taiDanhSach() {
        setDangTaiDanhSach(true);
        setThongBaoLoi("");

        try {
          const ketQua = await layDanhSachChiaSe(
            baiViet.maBaiViet,
            1,
            20,
            boDieuKhien.signal,
          );

          if (boDieuKhien.signal.aborted) {
            return;
          }

          setDanhSach(ketQua.danhSach || []);
          setTrang(ketQua.trang || 1);
          setTongSoTrang(ketQua.tongSoTrang || 0);
          setTongSoKetQua(ketQua.tongSoKetQua || 0);
          setDaTaiDanhSach(true);
        } catch (error) {
          if (!boDieuKhien.signal.aborted) {
            setThongBaoLoi(layLoi(error));
          }
        } finally {
          if (!boDieuKhien.signal.aborted) {
            setDangTaiDanhSach(false);
          }
        }
      }

      taiDanhSach();

      return function () {
        boDieuKhien.abort();
      };
    },
    [tab, daTaiDanhSach, baiViet.maBaiViet],
  );

  async function xuLyTaiThemDanhSach() {
    if (dangTaiThem || trang >= tongSoTrang) {
      return;
    }

    setDangTaiThem(true);
    setThongBaoLoi("");

    try {
      const trangTiep = trang + 1;
      const ketQua = await layDanhSachChiaSe(baiViet.maBaiViet, trangTiep, 20);

      setDanhSach(function (cu) {
        const tapMa = new Set(cu.map((x) => x.maLuotChiaSe));
        return [
          ...cu,
          ...(ketQua.danhSach || []).filter((x) => !tapMa.has(x.maLuotChiaSe)),
        ];
      });
      setTrang(ketQua.trang || trangTiep);
      setTongSoTrang(ketQua.tongSoTrang || 0);
      setTongSoKetQua(ketQua.tongSoKetQua || 0);
    } catch (error) {
      setThongBaoLoi(layLoi(error));
    } finally {
      setDangTaiThem(false);
    }
  }

  // Tìm lượt repost của người đang đăng nhập.
  async function timLuotRepostCuaToi() {
    let trangTim = 1;
    let tongTrangTim = 1;

    while (trangTim <= tongTrangTim) {
      const ketQua = await layDanhSachChiaSe(baiViet.maBaiViet, trangTim, 30);
      const mucTim = (ketQua.danhSach || []).find(function (item) {
        return (
          item.loaiChiaSe === "chia_se_lai" &&
          cungMa(item.nguoiChiaSe?.maNguoiDung, nguoiDung?.maNguoiDung)
        );
      });

      if (mucTim) {
        return mucTim;
      }

      tongTrangTim = ketQua.tongSoTrang || 0;
      trangTim++;
    }

    return null;
  }

  // Repost hoặc bỏ repost.
  async function xuLyChiaSeLai() {
    setDangXuLy(true);
    setThongBaoLoi("");
    setThongBaoThanhCong("");

    try {
      if (baiViet.daChiaSeLai) {
        const luotChiaSe = await timLuotRepostCuaToi();

        if (!luotChiaSe) {
          throw new Error("Không tìm thấy lượt chia sẻ của bạn.");
        }

        await xoaChiaSe(luotChiaSe.maLuotChiaSe);
        setThongBaoThanhCong("Đã bỏ chia sẻ lại bài viết.");
        setDaTaiDanhSach(false);
        onThanhCong({ loaiChiaSe: "xoa_chia_se_lai" });
      } else {
        await taoChiaSe(baiViet.maBaiViet, {
          loaiChiaSe: "chia_se_lai",
          noiDungKemTheo: null,
        });

        setThongBaoThanhCong("Đã chia sẻ lại bài viết.");
        setDaTaiDanhSach(false);
        onThanhCong({ loaiChiaSe: "chia_se_lai" });
      }
    } catch (error) {
      setThongBaoLoi(error.response ? layLoi(error) : error.message);
    } finally {
      setDangXuLy(false);
    }
  }

  // Trích dẫn bài viết.
  async function xuLyTrichDan(event) {
    event.preventDefault();

    const noiDung = noiDungKemTheo.trim();

    if (!noiDung) {
      setThongBaoLoi("Vui lòng nhập nội dung trước khi trích dẫn.");
      return;
    }

    if (noiDung.length > 500) {
      setThongBaoLoi("Nội dung trích dẫn không được vượt quá 500 ký tự.");
      return;
    }

    setDangXuLy(true);
    setThongBaoLoi("");
    setThongBaoThanhCong("");

    try {
      await taoChiaSe(baiViet.maBaiViet, {
        loaiChiaSe: "chia_se_kem_noi_dung",
        noiDungKemTheo: noiDung,
      });

      setNoiDungKemTheo("");
      setThongBaoThanhCong("Đã tạo lượt trích dẫn.");
      setDaTaiDanhSach(false);
      onThanhCong({ loaiChiaSe: "chia_se_kem_noi_dung" });
    } catch (error) {
      setThongBaoLoi(layLoi(error));
    } finally {
      setDangXuLy(false);
    }
  }

  async function xuLyXoaChiaSe(item) {
    if (maDangXoa) {
      return;
    }

    const xacNhan = window.confirm("Bạn có chắc muốn gỡ lượt chia sẻ này?");
    if (!xacNhan) {
      return;
    }

    setMaDangXoa(item.maLuotChiaSe);
    setThongBaoLoi("");
    setThongBaoThanhCong("");

    try {
      await xoaChiaSe(item.maLuotChiaSe);
      setDanhSach((cu) =>
        cu.filter((x) => x.maLuotChiaSe !== item.maLuotChiaSe),
      );
      setTongSoKetQua((n) => Math.max(0, n - 1));
      onThanhCong({
        loaiChiaSe:
          item.loaiChiaSe === "chia_se_lai"
            ? "xoa_chia_se_lai"
            : "xoa_chia_se_kem_noi_dung",
      });
    } catch (error) {
      setThongBaoLoi(layLoi(error));
    } finally {
      setMaDangXoa(null);
    }
  }

  return (
    <Modal title="Chia sẻ bài viết" size="md" locked={dangXuLy} onClose={onDong}>
      <div className="flex border-b border-border-subtle px-5">
        {[
          { ma: "chia-se", nhan: "Chia sẻ" },
          { ma: "danh-sach", nhan: "Lượt chia sẻ" },
        ].map(function (muc) {
          const dangChon = tab === muc.ma;

          return (
            <button
              key={muc.ma}
              type="button"
              onClick={function () {
                setTab(muc.ma);
                setThongBaoLoi("");
              }}
              className={`relative min-h-11 flex-1 text-xs font-bold transition-colors ${
                dangChon
                  ? "border-b-2 border-accent-solid text-ink-primary"
                  : "text-ink-subtle hover:text-ink-secondary"
              }`}
            >
              {muc.nhan}
            </button>
          );
        })}
      </div>

      {tab === "chia-se" ? (
        <div className="space-y-5 p-5">
          {/* Người dùng */}
          <div className="flex items-center gap-3">
            <Avatar
              src={nguoiDung.duongDanAnhDaiDien}
              name={nguoiDung.hoTen}
            />

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-ink-primary">
                {nguoiDung.hoTen}
              </p>

              <p className="truncate text-xs text-ink-subtle">
                @{nguoiDung.tenDangNhap}
              </p>
            </div>
          </div>

          {/* Repost */}
          <div className="rounded-xl border border-border-subtle bg-surface-subtle/40 p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-surface-card text-ink-primary">
                <Repeat2 size={19} aria-hidden="true" />
              </div>

              <div className="flex-1">
                <h3 className="text-sm font-bold text-ink-primary">
                  Chia sẻ lại
                </h3>

                <p className="mt-1 text-xs leading-5 text-ink-muted">
                  Chia sẻ trực tiếp bài viết này đến những người theo dõi bạn.
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={dangXuLy}
              onClick={xuLyChiaSeLai}
              className={`mt-4 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:opacity-50 ${
                baiViet.daChiaSeLai
                  ? "border border-border-control bg-surface-card text-ink-primary hover:bg-surface-hover"
                  : "bg-accent-solid text-on-accent hover:bg-accent-hover"
              }`}
            >
              {dangXuLy ? (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Repeat2 size={17} aria-hidden="true" />
              )}

              <span>
                {baiViet.daChiaSeLai ? "Bỏ chia sẻ lại" : "Chia sẻ lại ngay"}
              </span>
            </button>
          </div>

          {/* Quote */}
          <form
            onSubmit={xuLyTrichDan}
            className="rounded-xl border border-border-subtle bg-surface-subtle/40 p-4"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-surface-card text-ink-primary">
                <Quote size={19} aria-hidden="true" />
              </div>

              <div>
                <h3 className="text-sm font-bold text-ink-primary">
                  Trích dẫn bài viết
                </h3>

                <p className="mt-1 text-xs leading-5 text-ink-muted">
                  Thêm suy nghĩ của bạn trước khi trích dẫn bài viết gốc.
                </p>
              </div>
            </div>

            <label htmlFor={quoteInputId} className="sr-only">
              Nội dung trích dẫn
            </label>
            <textarea
              id={quoteInputId}
              value={noiDungKemTheo}
              onChange={function (event) {
                setNoiDungKemTheo(event.target.value.slice(0, 500));
                setThongBaoLoi("");
              }}
              maxLength={500}
              rows={4}
              placeholder="Bạn nghĩ gì về bài viết này?"
              className="mt-4 w-full resize-y rounded-xl border border-border-control bg-surface-card p-3 text-base leading-6 text-ink-primary outline-none transition placeholder:text-ink-subtle focus:border-accent-solid sm:text-sm"
            />

            <div className="mt-2 text-right text-xs tabular-nums text-ink-subtle">
              {noiDungKemTheo.length}/500
            </div>

            <button
              type="submit"
              disabled={dangXuLy || !noiDungKemTheo.trim()}
              className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent-solid px-4 py-2.5 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {dangXuLy ? (
                <LoaderCircle
                  size={17}
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Quote size={17} aria-hidden="true" />
              )}
              <span>Đăng trích dẫn</span>
            </button>
          </form>

          {thongBaoLoi && <AlertBanner variant="error" message={thongBaoLoi} />}

          {thongBaoThanhCong && (
            <AlertBanner variant="success" message={thongBaoThanhCong} />
          )}
        </div>
      ) : (
        <div className="p-5">
          {thongBaoLoi && (
            <AlertBanner variant="error" message={thongBaoLoi} className="mb-4" />
          )}

          {dangTaiDanhSach ? (
            <div
              role="status"
              className="flex justify-center py-10 text-ink-muted"
            >
              <LoaderCircle
                size={22}
                className="animate-spin"
                aria-hidden="true"
              />
            </div>
          ) : danhSach.length === 0 ? (
            <p className="py-10 text-center text-sm text-ink-subtle">
              Chưa có lượt chia sẻ nào cho bài viết này.
            </p>
          ) : (
            <>
              <p className="mb-3 text-xs font-semibold text-ink-subtle">
                Tổng cộng {tongSoKetQua} lượt chia sẻ
              </p>

              <ul className="max-h-96 space-y-3 overflow-y-auto pr-1">
                {danhSach.map(function (item) {
                  const nguoi = item.nguoiChiaSe || {};
                  const cuaToi = cungMa(
                    nguoi.maNguoiDung,
                    nguoiDung?.maNguoiDung,
                  );
                  const hoSoUrl = nguoi.tenDangNhap
                    ? `/ho-so/${encodeURIComponent(nguoi.tenDangNhap)}`
                    : "/tim-kiem";

                  return (
                    <li
                      key={item.maLuotChiaSe}
                      className="rounded-xl border border-border-subtle bg-surface-subtle/40 p-3.5"
                    >
                      <div className="flex items-start gap-3">
                        <Link
                          to={hoSoUrl}
                          onClick={onDong}
                          className="shrink-0 rounded-full hover:opacity-85"
                        >
                          <Avatar
                            src={nguoi.duongDanAnhDaiDien}
                            name={nguoi.hoTen}
                            size="h-9 w-9"
                          />
                        </Link>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <Link
                              to={hoSoUrl}
                              onClick={onDong}
                              className="truncate text-sm font-bold text-ink-primary hover:underline"
                            >
                              {nguoi.hoTen || "Người dùng"}
                            </Link>

                            <span className="truncate text-xs text-ink-subtle">
                              @{nguoi.tenDangNhap}
                            </span>

                            <span className="rounded-full border border-border-subtle bg-surface-card px-2 py-0.5 text-[10px] font-semibold text-ink-muted">
                              {item.loaiChiaSe === "chia_se_lai"
                                ? "Chia sẻ lại"
                                : "Trích dẫn"}
                            </span>
                          </div>

                          <p className="mt-0.5 text-[11px] text-ink-subtle">
                            {thoiGianTuongDoi(item.ngayTao)}
                          </p>

                          {item.noiDungKemTheo && (
                            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-ink-secondary">
                              {item.noiDungKemTheo}
                            </p>
                          )}
                        </div>

                        {cuaToi && (
                          <button
                            type="button"
                            disabled={maDangXoa === item.maLuotChiaSe}
                            onClick={function () {
                              xuLyXoaChiaSe(item);
                            }}
                            aria-label="Xóa lượt chia sẻ"
                            title="Xóa lượt chia sẻ"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-danger-bg hover:text-danger-text disabled:opacity-50"
                          >
                            {maDangXoa === item.maLuotChiaSe ? (
                              <LoaderCircle
                                size={14}
                                className="animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <Trash2 size={14} aria-hidden="true" />
                            )}
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>

              {trang < tongSoTrang && (
                <div className="mt-4 text-center">
                  <button
                    type="button"
                    disabled={dangTaiThem}
                    onClick={xuLyTaiThemDanhSach}
                    className="min-h-9 rounded-xl border border-border-control bg-surface-card px-4 py-1.5 text-xs font-semibold text-ink-primary transition hover:bg-surface-hover disabled:opacity-50"
                  >
                    {dangTaiThem ? "Đang tải..." : "Tải thêm lượt chia sẻ"}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

export default ChiaSeModal;
