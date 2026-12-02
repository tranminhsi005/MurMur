import { useEffect, useId, useState } from "react";
import { motion } from "motion/react";
import { Check, LoaderCircle, Search, Users, X } from "lucide-react";

import { taoCuocTroChuyenCaNhan, taoNhomChat } from "../../api/chatApi";
import { timKiemNguoiDung } from "../../api/nguoiDungApi";
import { cungMa } from "../../utils/camXuc";
import Avatar from "../common/Avatar";
import Modal from "../common/Modal";
import AlertBanner from "../common/AlertBanner";

const DUONG_CONG = [0.22, 1, 0.36, 1];

function layThongBaoLoi(error) {
  const duLieuLoi = error.response?.data;

  return (
    duLieuLoi?.thong_bao ||
    duLieuLoi?.detail ||
    duLieuLoi?.title ||
    "Không thể tạo cuộc trò chuyện. Vui lòng thử lại."
  );
}

function ModalTaoChat({ maToi, onDong, onChon }) {
  const searchInputId = useId();
  const groupNameId = useId();

  const [tab, setTab] = useState("ca-nhan");
  const [tuKhoa, setTuKhoa] = useState("");
  const [ketQua, setKetQua] = useState([]);
  const [dangTim, setDangTim] = useState(false);

  const [tenNhom, setTenNhom] = useState("");
  const [thanhVienChon, setThanhVienChon] = useState([]);

  const [dangTaoCaNhan, setDangTaoCaNhan] = useState("");
  const [dangTaoNhom, setDangTaoNhom] = useState(false);
  const [loi, setLoi] = useState("");

  useEffect(
    function () {
      const tuKhoaSach = tuKhoa.trim();

      if (!tuKhoaSach) {
        return;
      }

      const boDieuKhien = new AbortController();

      const boDem = setTimeout(async function () {
        setDangTim(true);

        try {
          const du = await timKiemNguoiDung(
            tuKhoaSach,
            1,
            12,
            boDieuKhien.signal,
          );

          if (!boDieuKhien.signal.aborted) {
            setKetQua(
              (du.danhSach || []).filter(function (nguoi) {
                return !cungMa(nguoi.maNguoiDung, maToi);
              }),
            );
          }
        } catch {
          // Bỏ qua lỗi hủy / mạng khi đang gõ.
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
    [tuKhoa, maToi],
  );

  async function xuLyChonCaNhan(nguoi) {
    if (dangTaoCaNhan || dangTaoNhom) {
      return;
    }

    setDangTaoCaNhan(nguoi.maNguoiDung);
    setLoi("");

    try {
      const cuoc = await taoCuocTroChuyenCaNhan(nguoi.maNguoiDung);
      onChon(cuoc);
    } catch (error) {
      setLoi(layThongBaoLoi(error));
      setDangTaoCaNhan("");
    }
  }

  function xuLyChonThanhVienNhom(nguoi) {
    setLoi("");

    setThanhVienChon(function (cu) {
      const daChon = cu.some((x) => cungMa(x.maNguoiDung, nguoi.maNguoiDung));

      if (daChon) {
        return cu.filter((x) => !cungMa(x.maNguoiDung, nguoi.maNguoiDung));
      }

      if (cu.length >= 49) {
        setLoi("Chỉ được thêm tối đa 49 thành viên khác.");
        return cu;
      }

      return [...cu, nguoi];
    });
  }

  async function xuLyTaoNhom(event) {
    event.preventDefault();

    const tenSach = tenNhom.trim();

    if (!tenSach) {
      setLoi("Vui lòng nhập tên nhóm.");
      return;
    }

    if (thanhVienChon.length === 0) {
      setLoi("Vui lòng chọn ít nhất một thành viên.");
      return;
    }

    setDangTaoNhom(true);
    setLoi("");

    try {
      const cuoc = await taoNhomChat(
        tenSach,
        thanhVienChon.map((x) => x.maNguoiDung),
      );
      onChon(cuoc);
    } catch (error) {
      setLoi(layThongBaoLoi(error));
    } finally {
      setDangTaoNhom(false);
    }
  }

  const hienKetQua = tuKhoa.trim() ? ketQua : [];

  return (
    <Modal
      title="Cuộc trò chuyện mới"
      size="sm"
      locked={dangTaoNhom}
      onClose={onDong}
    >
      <div className="flex border-b border-border-subtle px-5">
        {[
          { ma: "ca-nhan", nhan: "Cá nhân" },
          { ma: "nhom", nhan: "Tạo nhóm" },
        ].map(function (muc) {
          const dangChon = tab === muc.ma;

          return (
            <button
              key={muc.ma}
              type="button"
              onClick={function () {
                setTab(muc.ma);
                setLoi("");
              }}
              className={`min-h-11 flex-1 text-xs font-bold transition-colors ${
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

      <div className="space-y-4 p-5">
        {tab === "nhom" && (
          <div>
            <label
              htmlFor={groupNameId}
              className="mb-1.5 block text-xs font-semibold text-ink-secondary"
            >
              Tên nhóm
            </label>

            <input
              id={groupNameId}
              type="text"
              maxLength={100}
              value={tenNhom}
              onChange={function (e) {
                setTenNhom(e.target.value);
                setLoi("");
              }}
              placeholder="Ví dụ: Hội bạn thân"
              className="min-h-11 w-full rounded-xl border border-border-control bg-surface-subtle px-3.5 py-2.5 text-base text-ink-primary outline-none transition placeholder:text-ink-subtle focus:border-accent-solid focus:bg-surface-card sm:text-sm"
            />

            {thanhVienChon.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {thanhVienChon.map(function (tv) {
                  return (
                    <span
                      key={tv.maNguoiDung}
                      className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface-subtle py-1 pl-2 pr-1 text-xs font-medium text-ink-primary"
                    >
                      <span className="max-w-28 truncate">{tv.hoTen}</span>
                      <button
                        type="button"
                        onClick={function () {
                          xuLyChonThanhVienNhom(tv);
                        }}
                        aria-label={`Bỏ chọn ${tv.hoTen}`}
                        className="flex h-5 w-5 items-center justify-center rounded-full text-ink-muted hover:bg-surface-hover hover:text-ink-primary"
                      >
                        <X size={12} aria-hidden="true" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="relative">
          <label htmlFor={searchInputId} className="sr-only">
            Tìm người dùng theo tên hoặc username
          </label>
          <Search
            size={17}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle"
          />

          <input
            id={searchInputId}
            autoFocus={tab === "ca-nhan"}
            type="search"
            value={tuKhoa}
            onChange={function (e) {
              setTuKhoa(e.target.value);
            }}
            placeholder="Tìm theo tên hoặc username..."
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="min-h-11 w-full rounded-xl border border-border-control bg-surface-subtle py-2.5 pl-10 pr-4 text-base text-ink-primary outline-none transition placeholder:text-ink-subtle focus:border-accent-solid focus:bg-surface-card sm:text-sm"
          />
        </div>

        {loi && <AlertBanner variant="error" message={loi} />}

        <div className="max-h-64 overflow-y-auto">
          {dangTim && (
            <div
              role="status"
              className="flex justify-center py-6 text-ink-muted"
            >
              <LoaderCircle
                size={20}
                className="animate-spin"
                aria-hidden="true"
              />
            </div>
          )}

          {!dangTim && tuKhoa.trim() && hienKetQua.length === 0 && (
            <p className="py-6 text-center text-sm text-ink-subtle">
              Không tìm thấy người dùng nào.
            </p>
          )}

          {!dangTim &&
            hienKetQua.map(function (nguoi, i) {
              const daChon =
                tab === "nhom" &&
                thanhVienChon.some((x) =>
                  cungMa(x.maNguoiDung, nguoi.maNguoiDung),
                );

              return (
                <motion.button
                  key={nguoi.maNguoiDung}
                  type="button"
                  onClick={function () {
                    if (tab === "nhom") {
                      xuLyChonThanhVienNhom(nguoi);
                    } else {
                      xuLyChonCaNhan(nguoi);
                    }
                  }}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: i * 0.03,
                    duration: 0.3,
                    ease: DUONG_CONG,
                  }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-surface-hover"
                >
                  <Avatar
                    src={nguoi.anhDaiDienUrl}
                    name={nguoi.hoTen}
                    size="h-10 w-10"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink-primary">
                      {nguoi.hoTen}
                    </p>

                    <p className="truncate text-xs text-ink-subtle">
                      @{nguoi.tenDangNhap}
                    </p>
                  </div>

                  {tab === "ca-nhan" && dangTaoCaNhan === nguoi.maNguoiDung && (
                    <LoaderCircle
                      size={16}
                      className="animate-spin text-ink-muted"
                      aria-hidden="true"
                    />
                  )}

                  {tab === "nhom" && (
                    <span
                      className={`flex h-6 w-6 items-center justify-center rounded-full border transition ${
                        daChon
                          ? "border-accent-solid bg-accent-solid text-on-accent"
                          : "border-border-control bg-surface-card"
                      }`}
                    >
                      {daChon && <Check size={13} aria-hidden="true" />}
                    </span>
                  )}
                </motion.button>
              );
            })}
        </div>

        {tab === "nhom" && (
          <button
            type="button"
            disabled={
              dangTaoNhom || !tenNhom.trim() || thanhVienChon.length === 0
            }
            onClick={xuLyTaoNhom}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent-solid px-4 py-2.5 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {dangTaoNhom ? (
              <LoaderCircle
                size={16}
                className="animate-spin"
                aria-hidden="true"
              />
            ) : (
              <Users size={16} aria-hidden="true" />
            )}
            <span>Tạo nhóm ({thanhVienChon.length + 1} thành viên)</span>
          </button>
        )}
      </div>
    </Modal>
  );
}

export default ModalTaoChat;
