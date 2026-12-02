import { useId, useState } from "react";
import { LoaderCircle, Quote, Repeat2 } from "lucide-react";

import { taoChiaSe, layDanhSachChiaSe, xoaChiaSe } from "../../api/baiVietApi";
import Avatar from "../common/Avatar";
import Modal from "../common/Modal";
import AlertBanner from "../common/AlertBanner";

function ChiaSeModal({ baiViet, nguoiDung, onDong, onThanhCong }) {
  const quoteInputId = useId();
  const [noiDungKemTheo, setNoiDungKemTheo] = useState("");
  const [dangXuLy, setDangXuLy] = useState(false);
  const [thongBaoLoi, setThongBaoLoi] = useState("");
  const [thongBaoThanhCong, setThongBaoThanhCong] = useState("");

  function layLoi(error) {
    const duLieuLoi = error.response?.data;

    return (
      duLieuLoi?.thong_bao ||
      duLieuLoi?.detail ||
      duLieuLoi?.title ||
      "Không thể thực hiện chia sẻ."
    );
  }

  // Tìm lượt repost của người đang đăng nhập.
  async function timLuotRepostCuaToi() {
    let trang = 1;
    let tongSoTrang = 1;

    while (trang <= tongSoTrang) {
      const ketQua = await layDanhSachChiaSe(baiViet.maBaiViet, trang, 30);
      const danhSach = ketQua.danhSach || [];

      const luotChiaSe = danhSach.find(function (item) {
        return (
          item.loaiChiaSe === "chia_se_lai" &&
          item.nguoiChiaSe?.maNguoiDung === nguoiDung.maNguoiDung
        );
      });

      if (luotChiaSe) {
        return luotChiaSe;
      }

      tongSoTrang = ketQua.tongSoTrang || 0;
      trang++;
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
        onThanhCong({ loaiChiaSe: "xoa_chia_se_lai" });
      } else {
        await taoChiaSe(baiViet.maBaiViet, {
          loaiChiaSe: "chia_se_lai",
          noiDungKemTheo: null,
        });

        setThongBaoThanhCong("Đã chia sẻ lại bài viết.");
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

    try {
      await taoChiaSe(baiViet.maBaiViet, {
        loaiChiaSe: "chia_se_kem_noi_dung",
        noiDungKemTheo: noiDung,
      });

      setThongBaoThanhCong("Đã tạo lượt trích dẫn.");
      onThanhCong({ loaiChiaSe: "chia_se_kem_noi_dung" });
    } catch (error) {
      setThongBaoLoi(layLoi(error));
    } finally {
      setDangXuLy(false);
    }
  }

  return (
    <Modal title="Chia sẻ bài viết" size="md" locked={dangXuLy} onClose={onDong}>
      <div className="space-y-5 p-5">
        {/* Người dùng */}
        <div className="flex items-center gap-3">
          <Avatar src={nguoiDung.duongDanAnhDaiDien} name={nguoiDung.hoTen} />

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
    </Modal>
  );
}

export default ChiaSeModal;
