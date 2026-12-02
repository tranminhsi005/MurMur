import { useMemo, useState } from "react";
import { Popover } from "radix-ui";
import { ChevronLeft, Clock, LoaderCircle, Plus, Search, X } from "lucide-react";

import { CAC_CAM_XUC } from "../../utils/camXuc";

const KHOA_EMOJI_GAN_DAY = "murmur_emoji_gan_day";
const SO_EMOJI_GAN_DAY_TOI_DA = 16;

let duLieuEmojiDaTai = null;

function layEmojiGanDay() {
  try {
    const chuoi = localStorage.getItem(KHOA_EMOJI_GAN_DAY);
    if (!chuoi) {
      return [];
    }

    const danhSach = JSON.parse(chuoi);
    return Array.isArray(danhSach)
      ? danhSach.filter((x) => typeof x === "string" && x.length > 0)
      : [];
  } catch {
    return [];
  }
}

function luuEmojiGanDay(bieuTuong) {
  if (!bieuTuong) {
    return;
  }

  try {
    const cu = layEmojiGanDay().filter((x) => x !== bieuTuong);
    const moi = [bieuTuong, ...cu].slice(0, SO_EMOJI_GAN_DAY_TOI_DA);
    localStorage.setItem(KHOA_EMOJI_GAN_DAY, JSON.stringify(moi));
  } catch {
    // Bỏ qua nếu trình duyệt chặn localStorage.
  }
}

function BangChonCamXuc({
  trigger,
  camXucHienTai,
  onChon,
  open,
  onOpenChange,
  align = "start",
  side = "top",
}) {
  const [openNoiBo, setOpenNoiBo] = useState(false);
  const dangMo = open !== undefined ? open : openNoiBo;

  const [moRong, setMoRong] = useState(false);
  const [duLieuEmoji, setDuLieuEmoji] = useState(function () {
    return duLieuEmojiDaTai;
  });
  const [dangTaiEmoji, setDangTaiEmoji] = useState(false);
  const [danhMucId, setDanhMucId] = useState("mat-cuoi");
  const [tuKhoa, setTuKhoa] = useState("");
  const [emojiGanDay, setEmojiGanDay] = useState(layEmojiGanDay);

  function datTrangThaiMo(moMoi) {
    if (moMoi) {
      setEmojiGanDay(layEmojiGanDay());
    } else {
      setMoRong(false);
      setTuKhoa("");
    }

    if (onOpenChange) {
      onOpenChange(moMoi);
    } else {
      setOpenNoiBo(moMoi);
    }
  }

  async function xuLyMoRong() {
    setMoRong(true);

    if (duLieuEmoji) {
      return;
    }

    if (duLieuEmojiDaTai) {
      setDuLieuEmoji(duLieuEmojiDaTai);
      return;
    }

    setDangTaiEmoji(true);
    try {
      const mod = await import("../../data/emojiData");
      duLieuEmojiDaTai = mod;
      setDuLieuEmoji(mod);
    } finally {
      setDangTaiEmoji(false);
    }
  }

  function xuLyChon(bieuTuong) {
    if (bieuTuong !== camXucHienTai) {
      luuEmojiGanDay(bieuTuong);
      setEmojiGanDay(layEmojiGanDay());
    }

    datTrangThaiMo(false);
    onChon(bieuTuong);
  }

  const ketQuaHienThi = useMemo(
    function () {
      if (!duLieuEmoji) {
        return [];
      }

      const { DANH_MUC_EMOJI, TU_KHOA_EMOJI, chuanHoaTuKhoa } = duLieuEmoji;
      const tuKhoaSach = chuanHoaTuKhoa(tuKhoa);

      if (tuKhoaSach) {
        const daCo = new Set();
        const ketQua = [];

        DANH_MUC_EMOJI.forEach(function (dm) {
          const khopDanhMuc =
            chuanHoaTuKhoa(dm.ten).includes(tuKhoaSach) ||
            chuanHoaTuKhoa(dm.tuKhoaChung).includes(tuKhoaSach);

          dm.danhSach.forEach(function (emoji) {
            if (daCo.has(emoji)) {
              return;
            }

            const tuKhoaRieng = TU_KHOA_EMOJI[emoji] || "";
            if (khopDanhMuc || tuKhoaRieng.includes(tuKhoaSach)) {
              daCo.add(emoji);
              ketQua.push(emoji);
            }
          });
        });

        return ketQua;
      }

      if (danhMucId === "gan-day" && emojiGanDay.length > 0) {
        return emojiGanDay;
      }

      const danhMuc =
        DANH_MUC_EMOJI.find((dm) => dm.id === danhMucId) || DANH_MUC_EMOJI[0];

      return danhMuc.danhSach;
    },
    [duLieuEmoji, tuKhoa, danhMucId, emojiGanDay],
  );

  const tenDanhMucHienTai = useMemo(
    function () {
      if (!duLieuEmoji) {
        return "Chọn emoji";
      }

      if (duLieuEmoji.chuanHoaTuKhoa(tuKhoa)) {
        return `Kết quả tìm kiếm (${ketQuaHienThi.length})`;
      }

      if (danhMucId === "gan-day" && emojiGanDay.length > 0) {
        return "Sử dụng gần đây";
      }

      const dm =
        duLieuEmoji.DANH_MUC_EMOJI.find((x) => x.id === danhMucId) ||
        duLieuEmoji.DANH_MUC_EMOJI[0];

      return dm.ten;
    },
    [duLieuEmoji, tuKhoa, ketQuaHienThi.length, danhMucId, emojiGanDay.length],
  );

  return (
    <Popover.Root open={dangMo} onOpenChange={datTrangThaiMo}>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          side={side}
          align={align}
          sideOffset={8}
          collisionPadding={12}
          onCloseAutoFocus={function (e) {
            e.preventDefault();
          }}
          className="z-[140] focus:outline-none"
        >
          {!moRong ? (
            <div className="flex items-center gap-0.5 rounded-full border border-border-subtle bg-surface-card px-2 py-1.5 shadow-lg">
              {CAC_CAM_XUC.map(function (bieuTuong) {
                const dangDung = camXucHienTai === bieuTuong;

                return (
                  <button
                    key={bieuTuong}
                    type="button"
                    onClick={function () {
                      xuLyChon(bieuTuong);
                    }}
                    title={
                      dangDung ? "Bấm để gỡ cảm xúc" : `Thả ${bieuTuong}`
                    }
                    aria-label={`Thả cảm xúc ${bieuTuong}`}
                    aria-pressed={dangDung}
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-xl transition hover:scale-115 ${
                      dangDung ? "bg-surface-hover" : "hover:bg-surface-subtle"
                    }`}
                  >
                    {bieuTuong}
                  </button>
                );
              })}

              <span
                className="mx-0.5 h-5 w-px bg-border-subtle"
                aria-hidden="true"
              />

              <button
                type="button"
                onClick={xuLyMoRong}
                title="Mở toàn bộ bảng emoji"
                aria-label="Mở toàn bộ bảng emoji"
                className="flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary"
              >
                <Plus size={17} aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="w-[min(352px,calc(100vw-24px))] overflow-hidden rounded-2xl border border-border-subtle bg-surface-card shadow-xl">
              {/* Thanh tìm kiếm & nút thu gọn */}
              <div className="flex items-center gap-2 border-b border-border-subtle p-2.5">
                <button
                  type="button"
                  onClick={function () {
                    setMoRong(false);
                    setTuKhoa("");
                  }}
                  title="Quay lại thanh chọn nhanh"
                  aria-label="Thu gọn bảng emoji"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary"
                >
                  <ChevronLeft size={16} aria-hidden="true" />
                </button>

                <div className="relative flex-1">
                  <Search
                    size={14}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-subtle"
                  />
                  <input
                    type="text"
                    value={tuKhoa}
                    onChange={function (e) {
                      setTuKhoa(e.target.value);
                    }}
                    placeholder="Tìm emoji (vd: tim, cuoi, meo)..."
                    aria-label="Tìm kiếm emoji"
                    className="h-8 w-full rounded-lg border border-border-control bg-surface-subtle pl-8 pr-7 text-xs text-ink-primary outline-none placeholder:text-ink-subtle focus:border-accent-solid focus:bg-surface-card"
                  />
                  {tuKhoa && (
                    <button
                      type="button"
                      onClick={function () {
                        setTuKhoa("");
                      }}
                      aria-label="Xóa từ khóa"
                      className="absolute right-1.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-ink-muted hover:text-ink-primary"
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {dangTaiEmoji || !duLieuEmoji ? (
                <div
                  role="status"
                  className="flex h-60 items-center justify-center text-ink-muted"
                >
                  <LoaderCircle
                    size={22}
                    className="animate-spin"
                    aria-hidden="true"
                  />
                </div>
              ) : (
                <>
                  {/* Danh mục emoji */}
                  {!duLieuEmoji.chuanHoaTuKhoa(tuKhoa) && (
                    <div
                      role="tablist"
                      aria-label="Danh mục emoji"
                      className="flex items-center gap-0.5 overflow-x-auto border-b border-border-subtle px-2 py-1.5"
                    >
                      {emojiGanDay.length > 0 && (
                        <button
                          type="button"
                          role="tab"
                          aria-selected={danhMucId === "gan-day"}
                          onClick={function () {
                            setDanhMucId("gan-day");
                          }}
                          title="Gần đây"
                          aria-label="Gần đây"
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                            danhMucId === "gan-day"
                              ? "bg-surface-hover text-ink-primary"
                              : "text-ink-muted hover:bg-surface-subtle hover:text-ink-primary"
                          }`}
                        >
                          <Clock size={15} aria-hidden="true" />
                        </button>
                      )}

                      {duLieuEmoji.DANH_MUC_EMOJI.map(function (dm) {
                        const dangChon = danhMucId === dm.id;

                        return (
                          <button
                            key={dm.id}
                            type="button"
                            role="tab"
                            aria-selected={dangChon}
                            onClick={function () {
                              setDanhMucId(dm.id);
                            }}
                            title={dm.ten}
                            aria-label={dm.ten}
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-base transition ${
                              dangChon
                                ? "bg-surface-hover ring-1 ring-border-control"
                                : "opacity-75 hover:bg-surface-subtle hover:opacity-100"
                            }`}
                          >
                            {dm.bieuTuong}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="border-b border-border-subtle bg-surface-subtle/35 px-3 py-1.5 text-[11px] font-semibold text-ink-subtle">
                    {tenDanhMucHienTai}
                  </div>

                  {/* Lưới emoji */}
                  <div className="grid h-60 grid-cols-8 content-start gap-0.5 overflow-y-auto p-2">
                    {ketQuaHienThi.length === 0 ? (
                      <p className="col-span-8 py-16 text-center text-xs text-ink-subtle">
                        Không tìm thấy emoji phù hợp.
                      </p>
                    ) : (
                      ketQuaHienThi.map(function (emoji) {
                        const dangDung = camXucHienTai === emoji;

                        return (
                          <button
                            key={emoji}
                            type="button"
                            onClick={function () {
                              xuLyChon(emoji);
                            }}
                            title={
                              dangDung ? "Bấm để gỡ cảm xúc" : emoji
                            }
                            aria-label={`Thả cảm xúc ${emoji}`}
                            aria-pressed={dangDung}
                            className={`flex h-9 w-9 items-center justify-center rounded-lg text-xl transition hover:scale-110 ${
                              dangDung
                                ? "bg-surface-hover ring-1 ring-accent-solid"
                                : "hover:bg-surface-subtle"
                            }`}
                          >
                            {emoji}
                          </button>
                        );
                      })
                    )}
                  </div>
                </>
              )}

              {camXucHienTai && (
                <div className="flex items-center justify-between border-t border-border-subtle bg-surface-subtle/40 px-3 py-2 text-xs">
                  <span className="text-ink-muted">
                    Đang chọn:{" "}
                    <span className="text-base leading-none">
                      {camXucHienTai}
                    </span>
                  </span>

                  <button
                    type="button"
                    onClick={function () {
                      xuLyChon(camXucHienTai);
                    }}
                    className="rounded-lg px-2 py-1 font-semibold text-danger-text transition hover:bg-danger-bg"
                  >
                    Gỡ cảm xúc
                  </button>
                </div>
              )}
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

export default BangChonCamXuc;
