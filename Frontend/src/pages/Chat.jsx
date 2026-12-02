import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ChevronLeft,
  ImagePlus,
  LoaderCircle,
  MessageCircle,
  Plus,
  Reply,
  Search,
  Send,
  Smile,
  Trash2,
  X,
} from "lucide-react";

import {
  layDanhSachCuocTroChuyen,
  taoCuocTroChuyenCaNhan,
  danhDauCuocTroChuyenDaDoc,
  layLichSuTinNhan,
  guiTinNhan,
  xoaTinNhan,
  capNhatCamXucTinNhan,
} from "../api/chatApi";
import { timKiemNguoiDung } from "../api/nguoiDungApi";
import { guiHub } from "../api/hub";
import { useHub } from "../hooks/useHub";
import { useAuth } from "../contexts/AuthContext";
import { docThoiDiem, gioPhut, nhanThoiGianNgan } from "../utils/thoiGian";

import Avatar from "../components/common/Avatar";
import Modal from "../components/common/Modal";
import AlertBanner from "../components/common/AlertBanner";
import EmptyState from "../components/common/EmptyState";
import XemAnhModal from "../components/bai-viet/XemAnhModal";

const DUONG_CONG = [0.22, 1, 0.36, 1];
const KICH_THUOC_TIN = 30;
const SO_ANH_TOI_DA = 5;
const DUNG_LUONG_TOI_DA = 5 * 1024 * 1024;
const LOAI_ANH_HOP_LE = ["image/jpeg", "image/png", "image/webp"];

// Bộ cảm xúc nhanh (backend nhận bất kỳ 1 emoji hợp lệ).
const CAC_CAM_XUC = ["❤️", "😂", "😮", "😢", "😡", "👍"];
const NOI_DUNG_DA_THU_HOI = "Tin nhắn đã bị thu hồi.";

function layThongBaoLoi(error) {
  const duLieuLoi = error.response?.data;

  return (
    duLieuLoi?.thong_bao ||
    duLieuLoi?.detail ||
    duLieuLoi?.title ||
    "Đã có lỗi xảy ra. Vui lòng thử lại."
  );
}

function tenHienThi(cuoc) {
  return cuoc.loaiCuocTroChuyen === "ca_nhan"
    ? cuoc.nguoiConLai?.hoTen || "Người dùng"
    : cuoc.tenCuocTroChuyen || "Nhóm chat";
}

function anhHienThi(cuoc) {
  return cuoc.loaiCuocTroChuyen === "ca_nhan"
    ? cuoc.nguoiConLai?.duongDanAnhDaiDien
    : cuoc.duongDanAnhDaiDien;
}

function cungMa(a, b) {
  if (!a || !b) {
    return false;
  }

  return String(a).toLowerCase() === String(b).toLowerCase();
}

function tomTatTinNhan(tinNhan) {
  if (!tinNhan) {
    return "";
  }

  if (tinNhan.daXoa) {
    return NOI_DUNG_DA_THU_HOI;
  }

  if (tinNhan.noiDung) {
    return tinNhan.noiDung;
  }

  return tinNhan.danhSachTepTinNhan?.length > 0 ? "[Hình ảnh]" : "";
}

function tinhCamXucSauKhiThaCuaToi(danhSachCu, bieuTuong, maToi) {
  const danhSach = danhSachCu || [];

  const emojiCu = danhSach.find(function (cx) {
    return cx.cuaToi;
  })?.bieuTuong;

  let moi = danhSach
    .map(function (cx) {
      if (!cx.cuaToi) {
        return cx;
      }

      return {
        ...cx,
        soLuong: cx.soLuong - 1,
        cuaToi: false,
        danhSachMaNguoiDung: (cx.danhSachMaNguoiDung || []).filter(
          function (ma) {
            return !cungMa(ma, maToi);
          },
        ),
      };
    })
    .filter(function (cx) {
      return cx.soLuong > 0;
    });

  if (emojiCu !== bieuTuong) {
    const daCo = moi.some(function (cx) {
      return cx.bieuTuong === bieuTuong;
    });

    if (daCo) {
      moi = moi.map(function (cx) {
        return cx.bieuTuong === bieuTuong
          ? {
              ...cx,
              soLuong: cx.soLuong + 1,
              cuaToi: true,
              danhSachMaNguoiDung: [...(cx.danhSachMaNguoiDung || []), maToi],
            }
          : cx;
      });
    } else {
      moi = [
        ...moi,
        {
          bieuTuong,
          soLuong: 1,
          cuaToi: true,
          danhSachMaNguoiDung: [maToi],
        },
      ];
    }
  }

  return moi;
}

function sapXepTinNhan(danhSach) {
  return [...danhSach].sort(function (a, b) {
    return (
      (docThoiDiem(a.ngayTao)?.getTime() || 0) -
      (docThoiDiem(b.ngayTao)?.getTime() || 0)
    );
  });
}

// ------------------------------------------------
// Bong bóng tin nhắn
// ------------------------------------------------

function NutThaoTac({ title, onClick, children }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary"
    >
      {children}
    </button>
  );
}

function BongBongTin({
  tinNhan,
  hienTenNguoiGui,
  maToi,
  noiBat,
  onThuHoi,
  onTraLoi,
  onThaCamXuc,
  onNhayToiTin,
  onXemAnh,
}) {
  const cuaToi = tinNhan.laTinNhanCuaToi;
  const coAnh = tinNhan.danhSachTepTinNhan?.length > 0;
  const danhSachCamXuc = tinNhan.daXoa ? [] : tinNhan.danhSachCamXuc || [];
  const camXucCuaToi = danhSachCamXuc.find(function (cx) {
    return cx.cuaToi;
  })?.bieuTuong;

  const goc = tinNhan.tinNhanDuocTraLoi;

  const [moThaoTac, setMoThaoTac] = useState(false);
  const [moBangCamXuc, setMoBangCamXuc] = useState(false);
  const [bangPhiaDuoi, setBangPhiaDuoi] = useState(false);

  const vungRef = useRef(null);
  const hienThaoTac = moThaoTac || moBangCamXuc;

  useEffect(
    function () {
      if (!hienThaoTac) {
        return;
      }

      function dong() {
        setMoThaoTac(false);
        setMoBangCamXuc(false);
      }

      function xuLy(event) {
        if (event.type === "keydown") {
          if (event.key === "Escape") {
            dong();
          }
          return;
        }

        if (vungRef.current && !vungRef.current.contains(event.target)) {
          dong();
        }
      }

      document.addEventListener("mousedown", xuLy);
      document.addEventListener("touchstart", xuLy);
      document.addEventListener("keydown", xuLy);

      return function () {
        document.removeEventListener("mousedown", xuLy);
        document.removeEventListener("touchstart", xuLy);
        document.removeEventListener("keydown", xuLy);
      };
    },
    [hienThaoTac],
  );

  function xuLyBamNutCamXuc() {
    const khung = vungRef.current?.closest("[data-khung-tin-nhan]");

    if (khung && vungRef.current) {
      const khoangCach =
        vungRef.current.getBoundingClientRect().top -
        khung.getBoundingClientRect().top;

      setBangPhiaDuoi(khoangCach < 64);
    }

    setMoBangCamXuc(function (giaTri) {
      return !giaTri;
    });
  }

  function xuLyChonCamXuc(bieuTuong) {
    setMoBangCamXuc(false);
    setMoThaoTac(false);
    onThaCamXuc(tinNhan, bieuTuong);
  }

  function xuLyChamBongBong() {
    if (window.matchMedia?.("(hover: none)").matches) {
      setMoThaoTac(function (giaTri) {
        return !giaTri;
      });
    }
  }

  const thanhThaoTac = !tinNhan.daXoa && (
    <div
      className={`absolute top-1/2 z-10 flex -translate-y-1/2 items-center transition-opacity ${
        cuaToi ? "right-full mr-1" : "left-full ml-1"
      } ${
        hienThaoTac
          ? "opacity-100"
          : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100"
      }`}
    >
      <NutThaoTac title="Thả cảm xúc" onClick={xuLyBamNutCamXuc}>
        <Smile size={16} aria-hidden="true" />
      </NutThaoTac>

      <NutThaoTac
        title="Trả lời"
        onClick={function () {
          setMoThaoTac(false);
          onTraLoi(tinNhan);
        }}
      >
        <Reply size={16} aria-hidden="true" />
      </NutThaoTac>

      {cuaToi && (
        <NutThaoTac
          title="Thu hồi"
          onClick={function () {
            onThuHoi(tinNhan);
          }}
        >
          <Trash2 size={14} aria-hidden="true" />
        </NutThaoTac>
      )}
    </div>
  );

  return (
    <motion.div
      id={`tin-nhan-${tinNhan.maTinNhan}`}
      initial={tinNhan._moi ? { opacity: 0, scale: 0.85, y: 12 } : false}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 420, damping: 28 }}
      style={{
        transformOrigin: cuaToi ? "right bottom" : "left bottom",
        zIndex: moBangCamXuc ? 30 : undefined,
      }}
      className={`group relative flex flex-col ${
        cuaToi ? "items-end" : "items-start"
      }`}
    >
      {hienTenNguoiGui && !cuaToi && (
        <span className="mb-1 ml-3 text-[11px] font-semibold text-ink-subtle">
          {tinNhan.hoTenNguoiGui}
        </span>
      )}

      <div
        ref={vungRef}
        className={`relative max-w-[80%] sm:max-w-[75%] ${
          danhSachCamXuc.length > 0 ? "mb-3.5" : ""
        }`}
      >
        {thanhThaoTac}

        {/* Bảng chọn cảm xúc */}
        <AnimatePresence>
          {moBangCamXuc && !tinNhan.daXoa && (
            <motion.div
              key="bang-cam-xuc"
              initial={{ opacity: 0, scale: 0.85, y: bangPhiaDuoi ? -6 : 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 520, damping: 30 }}
              className={`absolute z-20 flex gap-0.5 rounded-full border border-border-subtle bg-surface-card px-2 py-1.5 shadow-lg ${
                bangPhiaDuoi ? "top-full mt-2" : "bottom-full mb-2"
              } ${cuaToi ? "right-0" : "left-0"}`}
            >
              {CAC_CAM_XUC.map(function (bieuTuong) {
                const dangDung = camXucCuaToi === bieuTuong;

                return (
                  <motion.button
                    key={bieuTuong}
                    type="button"
                    whileHover={{ scale: 1.25, y: -2 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={function () {
                      xuLyChonCamXuc(bieuTuong);
                    }}
                    title={dangDung ? "Bấm để gỡ cảm xúc" : undefined}
                    aria-label={`Thả cảm xúc ${bieuTuong}`}
                    aria-pressed={dangDung}
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-xl transition-colors ${
                      dangDung ? "bg-surface-hover" : "hover:bg-surface-subtle"
                    }`}
                  >
                    {bieuTuong}
                  </motion.button>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Nội dung tin nhắn */}
        {tinNhan.daXoa ? (
          <div className="rounded-2xl border border-dashed border-border-control px-4 py-2.5 text-sm italic text-ink-subtle">
            Tin nhắn đã bị thu hồi.
          </div>
        ) : (
          <div
            onClick={xuLyChamBongBong}
            className={`overflow-hidden rounded-2xl text-sm leading-6 transition-shadow duration-300 ${
              cuaToi
                ? "rounded-br-md bg-accent-solid text-on-accent"
                : "rounded-bl-md bg-surface-subtle text-ink-primary"
            } ${noiBat ? "ring-2 ring-border-control ring-offset-2" : ""}`}
          >
            {/* Trích dẫn tin nhắn đang được trả lời */}
            {goc && (
              <button
                type="button"
                onClick={function (event) {
                  event.stopPropagation();
                  onNhayToiTin(goc.maTinNhan);
                }}
                className={`block w-full border-l-[3px] px-3 py-1.5 text-left text-xs ${
                  cuaToi
                    ? "border-on-accent/55 bg-surface-card/15"
                    : "border-border-control bg-surface-hover"
                }`}
              >
                <span className="block truncate font-bold">
                  {cungMa(goc.maNguoiGui, maToi)
                    ? "Bạn"
                    : `@${goc.tenNguoiGui}`}
                </span>

                <span
                  className={`block truncate ${
                    cuaToi ? "opacity-80" : "text-ink-muted"
                  } ${goc.daXoa ? "italic" : ""}`}
                >
                  {goc.daXoa
                    ? NOI_DUNG_DA_THU_HOI
                    : goc.noiDung || "[Hình ảnh]"}
                </span>
              </button>
            )}

            {coAnh && (
              <div
                className={`grid gap-0.5 ${
                  tinNhan.danhSachTepTinNhan.length > 1 ? "grid-cols-2" : ""
                }`}
              >
                {tinNhan.danhSachTepTinNhan.map(function (tep, index) {
                  return (
                    <button
                      key={tep.maTepTinNhan}
                      type="button"
                      onClick={function (event) {
                        event.stopPropagation();
                        onXemAnh(tinNhan.danhSachTepTinNhan, index);
                      }}
                      aria-label={`Xem ảnh ${index + 1} trong tin nhắn`}
                      className="block overflow-hidden"
                    >
                      <img
                        src={tep.urlCongKhai}
                        alt="Ảnh trong tin nhắn"
                        className="max-h-64 w-full object-cover transition duration-200 hover:opacity-90"
                      />
                    </button>
                  );
                })}
              </div>
            )}

            {tinNhan.noiDung && (
              <p className="whitespace-pre-wrap break-words px-4 py-2.5">
                {tinNhan.noiDung}
              </p>
            )}
          </div>
        )}

        {/* Cảm xúc đã thả */}
        {danhSachCamXuc.length > 0 && (
          <div
            className={`absolute -bottom-3 flex gap-1 ${
              cuaToi ? "right-2" : "left-2"
            }`}
          >
            {danhSachCamXuc.map(function (cx) {
              return (
                <motion.button
                  key={cx.bieuTuong}
                  type="button"
                  initial={{ scale: 0.4, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  whileTap={{ scale: 0.9 }}
                  transition={{ type: "spring", stiffness: 500, damping: 22 }}
                  onClick={function () {
                    onThaCamXuc(tinNhan, cx.bieuTuong);
                  }}
                  title={
                    cx.cuaToi ? "Bấm để gỡ cảm xúc" : "Bấm để thả cùng cảm xúc"
                  }
                  aria-pressed={cx.cuaToi}
                  className={`flex items-center gap-1 rounded-full border bg-surface-card px-1.5 py-0.5 text-xs shadow-sm transition-colors ${
                    cx.cuaToi
                      ? "border-accent-solid"
                      : "border-border-subtle hover:border-border-control"
                  }`}
                >
                  <span>{cx.bieuTuong}</span>

                  {cx.soLuong > 1 && (
                    <span className="font-semibold tabular-nums text-ink-secondary">
                      {cx.soLuong}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      <span className="mx-2 mt-1 text-[10px] tabular-nums text-ink-subtle">
        {gioPhut(tinNhan.ngayTao)}
      </span>
    </motion.div>
  );
}

// Ba chấm "đang nhập".
function DangNhapTin() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.85, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.85 }}
      className="flex w-fit gap-1 rounded-2xl rounded-bl-md bg-surface-subtle px-4 py-3.5"
      aria-label="Đang nhập tin nhắn"
    >
      {[0, 1, 2].map(function (i) {
        return (
          <motion.span
            key={i}
            className="h-1.5 w-1.5 rounded-full bg-ink-subtle"
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 0.8, repeat: Infinity, delay: i * 0.15 }}
          />
        );
      })}
    </motion.div>
  );
}

// ------------------------------------------------
// Modal tạo cuộc trò chuyện mới
// ------------------------------------------------

function ModalChatMoi({ onDong, onChon }) {
  const inputId = useId();
  const [tuKhoa, setTuKhoa] = useState("");
  const [ketQua, setKetQua] = useState([]);
  const [dangTim, setDangTim] = useState(false);
  const [dangTao, setDangTao] = useState("");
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
            10,
            boDieuKhien.signal,
          );

          if (!boDieuKhien.signal.aborted) {
            setKetQua(du.danhSach || []);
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
    [tuKhoa],
  );

  async function xuLyChon(nguoi) {
    if (dangTao) {
      return;
    }

    setDangTao(nguoi.maNguoiDung);
    setLoi("");

    try {
      const cuoc = await taoCuocTroChuyenCaNhan(nguoi.maNguoiDung);
      onChon(cuoc);
    } catch (error) {
      setLoi(layThongBaoLoi(error));
      setDangTao("");
    }
  }

  const hienKetQua = tuKhoa.trim() ? ketQua : [];

  return (
    <Modal title="Cuộc trò chuyện mới" size="sm" onClose={onDong}>
      <div className="p-5">
        <div className="relative">
          <label htmlFor={inputId} className="sr-only">
            Tìm người dùng theo tên hoặc username
          </label>
          <Search
            size={17}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-subtle"
          />

          <input
            id={inputId}
            autoFocus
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

        {loi && <AlertBanner variant="error" message={loi} className="mt-3" />}

        <div className="mt-3 max-h-72 overflow-y-auto">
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
              return (
                <motion.button
                  key={nguoi.maNguoiDung}
                  type="button"
                  onClick={function () {
                    xuLyChon(nguoi);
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
                    size="h-11 w-11"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink-primary">
                      {nguoi.hoTen}
                    </p>

                    <p className="truncate text-xs text-ink-subtle">
                      @{nguoi.tenDangNhap}
                    </p>
                  </div>

                  {dangTao === nguoi.maNguoiDung && (
                    <LoaderCircle
                      size={16}
                      className="animate-spin text-ink-muted"
                      aria-hidden="true"
                    />
                  )}
                </motion.button>
              );
            })}
        </div>
      </div>
    </Modal>
  );
}

// ------------------------------------------------
// Trang Tin nhắn
// ------------------------------------------------

function Chat() {
  const { nguoiDung } = useAuth();
  const maToi = nguoiDung?.maNguoiDung;

  const [danhSachCuoc, setDanhSachCuoc] = useState([]);
  const [dangTaiDanhSach, setDangTaiDanhSach] = useState(true);
  const [maDangChon, setMaDangChon] = useState(null);

  const [tinNhans, setTinNhans] = useState([]);
  const [trangTin, setTrangTin] = useState(1);
  const [tongTrangTin, setTongTrangTin] = useState(0);
  const [dangTaiTin, setDangTaiTin] = useState(false);
  const [dangTaiCu, setDangTaiCu] = useState(false);

  const [noiDung, setNoiDung] = useState("");
  const [anhDinhKem, setAnhDinhKem] = useState([]);
  const [dangGui, setDangGui] = useState(false);
  const [thongBaoLoi, setThongBaoLoi] = useState("");

  const [dangNhap, setDangNhap] = useState({});
  const [moModalMoi, setMoModalMoi] = useState(false);
  const [dangTraLoi, setDangTraLoi] = useState(null);
  const [maTinNoiBat, setMaTinNoiBat] = useState(null);
  const [anhXem, setAnhXem] = useState(null);

  const khungCuonRef = useRef(null);
  const inputTinRef = useRef(null);
  const boDemNoiBatRef = useRef(null);
  const tuDongCuonRef = useRef(true);
  const giuViTriRef = useRef(null);
  const inputAnhRef = useRef(null);
  const boDemNhapRef = useRef({});
  const boDemBaoNhapRef = useRef(null);
  const dangBaoNhapRef = useRef(false);

  const cuocDangChon = danhSachCuoc.find(function (c) {
    return c.maCuocTroChuyen === maDangChon;
  });

  const laNhom = cuocDangChon?.loaiCuocTroChuyen === "nhom";

  async function taiDanhSach() {
    try {
      const ketQua = await layDanhSachCuocTroChuyen(1, 50);
      setDanhSachCuoc(ketQua.danhSach || []);
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangTaiDanhSach(false);
    }
  }

  useEffect(function () {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    taiDanhSach();
  }, []);

  useEffect(
    function () {
      if (!maDangChon) {
        return;
      }

      const boDieuKhien = new AbortController();

      async function taiTinNhan() {
        setDangTaiTin(true);
        setTinNhans([]);
        setDangTraLoi(null);
        setThongBaoLoi("");
        tuDongCuonRef.current = true;

        try {
          const ketQua = await layLichSuTinNhan(
            maDangChon,
            1,
            KICH_THUOC_TIN,
            boDieuKhien.signal,
          );

          if (boDieuKhien.signal.aborted) {
            return;
          }

          setTinNhans(sapXepTinNhan(ketQua.danhSach || []));
          setTrangTin(ketQua.trang || 1);
          setTongTrangTin(ketQua.tongSoTrang || 0);

          danhDauCuocTroChuyenDaDoc(maDangChon).catch(function () {});

          setDanhSachCuoc(function (cu) {
            return cu.map(function (c) {
              return c.maCuocTroChuyen === maDangChon
                ? { ...c, soTinNhanChuaDoc: 0 }
                : c;
            });
          });
        } catch (error) {
          if (!boDieuKhien.signal.aborted) {
            setThongBaoLoi(layThongBaoLoi(error));
          }
        } finally {
          if (!boDieuKhien.signal.aborted) {
            setDangTaiTin(false);
          }
        }
      }

      taiTinNhan();

      return function () {
        boDieuKhien.abort();
      };
    },
    [maDangChon],
  );

  useEffect(
    function () {
      const khung = khungCuonRef.current;

      if (!khung) {
        return;
      }

      if (giuViTriRef.current !== null) {
        khung.scrollTop = khung.scrollHeight - giuViTriRef.current;
        giuViTriRef.current = null;
      } else if (tuDongCuonRef.current) {
        khung.scrollTo({
          top: khung.scrollHeight,
          behavior: tinNhans.some((t) => t._moi) ? "smooth" : "auto",
        });
      }
    },
    [tinNhans, dangNhap, maDangChon],
  );

  function xuLyCuon() {
    const khung = khungCuonRef.current;

    if (khung) {
      tuDongCuonRef.current =
        khung.scrollHeight - khung.scrollTop - khung.clientHeight < 140;
    }
  }

  async function taiTinCuHon() {
    if (dangTaiCu || trangTin >= tongTrangTin) {
      return;
    }

    setDangTaiCu(true);

    try {
      const ketQua = await layLichSuTinNhan(
        maDangChon,
        trangTin + 1,
        KICH_THUOC_TIN,
      );

      giuViTriRef.current = khungCuonRef.current?.scrollHeight ?? null;

      setTinNhans(function (cu) {
        const daCo = new Set(cu.map((t) => t.maTinNhan));

        return sapXepTinNhan([
          ...(ketQua.danhSach || []).filter((t) => !daCo.has(t.maTinNhan)),
          ...cu,
        ]);
      });

      setTrangTin(ketQua.trang || trangTin + 1);
      setTongTrangTin(ketQua.tongSoTrang || 0);
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangTaiCu(false);
    }
  }

  function themTinNhan(tinNhan) {
    setTinNhans(function (cu) {
      if (cu.some((t) => t.maTinNhan === tinNhan.maTinNhan)) {
        return cu;
      }

      return sapXepTinNhan([...cu, { ...tinNhan, _moi: true }]);
    });
  }

  function capNhatDanhSachKhiCoTin(tinNhan, dangMo) {
    const daCo = danhSachCuoc.some(
      (c) => c.maCuocTroChuyen === tinNhan.maCuocTroChuyen,
    );

    if (!daCo) {
      taiDanhSach();
      return;
    }

    setDanhSachCuoc(function (cu) {
      const cuoc = cu.find(
        (c) => c.maCuocTroChuyen === tinNhan.maCuocTroChuyen,
      );

      if (!cuoc) {
        return cu;
      }

      const capNhat = {
        ...cuoc,
        noiDungTinNhanCuoi: tinNhan.daXoa
          ? "Tin nhắn đã bị thu hồi."
          : tinNhan.noiDung || "[Hình ảnh]",
        thoiDiemTinNhanCuoi: tinNhan.ngayTao,
        soTinNhanChuaDoc:
          dangMo || tinNhan.laTinNhanCuaToi
            ? 0
            : (cuoc.soTinNhanChuaDoc || 0) + 1,
      };

      return [
        capNhat,
        ...cu.filter((c) => c.maCuocTroChuyen !== tinNhan.maCuocTroChuyen),
      ];
    });
  }

  function danhDauTinDaXoa(maTinNhan) {
    setTinNhans(function (cu) {
      return cu.map(function (t) {
        if (t.maTinNhan === maTinNhan) {
          return {
            ...t,
            daXoa: true,
            noiDung: null,
            danhSachTepTinNhan: [],
            danhSachCamXuc: [],
          };
        }

        if (t.tinNhanDuocTraLoi?.maTinNhan === maTinNhan) {
          return {
            ...t,
            tinNhanDuocTraLoi: {
              ...t.tinNhanDuocTraLoi,
              daXoa: true,
              noiDung: NOI_DUNG_DA_THU_HOI,
            },
          };
        }

        return t;
      });
    });

    setDangTraLoi(function (cu) {
      return cu?.maTinNhan === maTinNhan ? null : cu;
    });
  }

  function apDungCamXuc(maTinNhan, danhSachCamXuc) {
    const danhSach = (danhSachCamXuc || []).map(function (cx) {
      return {
        ...cx,
        cuaToi: (cx.danhSachMaNguoiDung || []).some(function (ma) {
          return cungMa(ma, maToi);
        }),
      };
    });

    setTinNhans(function (cu) {
      return cu.map(function (t) {
        return t.maTinNhan === maTinNhan && !t.daXoa
          ? { ...t, danhSachCamXuc: danhSach }
          : t;
      });
    });
  }

  function batNhap(maCuoc) {
    if (!maCuoc) {
      return;
    }

    setDangNhap((cu) => ({ ...cu, [maCuoc]: true }));
    clearTimeout(boDemNhapRef.current[maCuoc]);

    boDemNhapRef.current[maCuoc] = setTimeout(function () {
      tatNhap(maCuoc);
    }, 5000);
  }

  function tatNhap(maCuoc) {
    clearTimeout(boDemNhapRef.current[maCuoc]);

    setDangNhap(function (cu) {
      const moi = { ...cu };
      delete moi[maCuoc];
      return moi;
    });
  }

  useHub({
    ReceiveMessage: function (tinNhan) {
      if (!tinNhan?.maTinNhan) {
        return;
      }

      const dangMo = tinNhan.maCuocTroChuyen === maDangChon;

      if (dangMo) {
        themTinNhan(tinNhan);

        if (!tinNhan.laTinNhanCuaToi) {
          danhDauCuocTroChuyenDaDoc(tinNhan.maCuocTroChuyen).catch(
            function () {},
          );
        }
      }

      tatNhap(tinNhan.maCuocTroChuyen);
      capNhatDanhSachKhiCoTin(tinNhan, dangMo);
    },

    MessageDeleted: function (duLieu) {
      if (!duLieu?.maTinNhan) {
        return;
      }

      danhDauTinDaXoa(duLieu.maTinNhan);
      taiDanhSach();
    },

    MessageReactionUpdated: function (duLieu) {
      if (!duLieu?.maTinNhan) {
        return;
      }

      apDungCamXuc(duLieu.maTinNhan, duLieu.danhSachCamXuc);
    },

    NguoiDungDangNhap: function (duLieu) {
      batNhap(duLieu?.maCuocTroChuyen);
    },

    NguoiDungNgungNhap: function (duLieu) {
      tatNhap(duLieu?.maCuocTroChuyen);
    },
  });

  function baoNgungNhap() {
    clearTimeout(boDemBaoNhapRef.current);

    if (dangBaoNhapRef.current && maDangChon) {
      dangBaoNhapRef.current = false;
      guiHub("NgungNhap", maDangChon).catch(function () {});
    }
  }

  function xuLyDoiNoiDung(giaTri) {
    setNoiDung(giaTri);

    if (!maDangChon) {
      return;
    }

    if (!dangBaoNhapRef.current) {
      dangBaoNhapRef.current = true;
      guiHub("BatDauNhap", maDangChon).catch(function () {});
    }

    clearTimeout(boDemBaoNhapRef.current);
    boDemBaoNhapRef.current = setTimeout(baoNgungNhap, 1500);
  }

  async function xuLyGui(event) {
    event?.preventDefault();

    const van = noiDung.trim();

    if (!maDangChon || dangGui || (!van && anhDinhKem.length === 0)) {
      return;
    }

    setDangGui(true);
    setThongBaoLoi("");

    try {
      const ketQua = await guiTinNhan(
        maDangChon,
        van,
        anhDinhKem.map((a) => a.file),
        dangTraLoi?.maTinNhan || null,
      );

      anhDinhKem.forEach((a) => URL.revokeObjectURL(a.previewUrl));
      setAnhDinhKem([]);
      setNoiDung("");
      setDangTraLoi(null);
      tuDongCuonRef.current = true;
      baoNgungNhap();

      if (ketQua?.maTinNhan) {
        const tinCuaToi = { ...ketQua, laTinNhanCuaToi: true };
        themTinNhan(tinCuaToi);
        capNhatDanhSachKhiCoTin(tinCuaToi, true);
      }
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    } finally {
      setDangGui(false);
    }
  }

  async function xuLyThuHoi(tinNhan) {
    try {
      await xoaTinNhan(tinNhan.maTinNhan);
      danhDauTinDaXoa(tinNhan.maTinNhan);
      taiDanhSach();
    } catch (error) {
      setThongBaoLoi(layThongBaoLoi(error));
    }
  }

  async function xuLyThaCamXuc(tinNhan, bieuTuong) {
    if (tinNhan.daXoa || !maToi) {
      return;
    }

    const danhSachTruoc = tinNhan.danhSachCamXuc || [];

    apDungCamXuc(
      tinNhan.maTinNhan,
      tinhCamXucSauKhiThaCuaToi(danhSachTruoc, bieuTuong, maToi),
    );

    try {
      const ketQua = await capNhatCamXucTinNhan(tinNhan.maTinNhan, bieuTuong);
      apDungCamXuc(tinNhan.maTinNhan, ketQua.danhSachCamXuc);
    } catch (error) {
      apDungCamXuc(tinNhan.maTinNhan, danhSachTruoc);
      setThongBaoLoi(layThongBaoLoi(error));
    }
  }

  function xuLyChonTraLoi(tinNhan) {
    if (tinNhan.daXoa) {
      return;
    }

    setDangTraLoi(tinNhan);
    inputTinRef.current?.focus();
  }

  function xuLyNhayToiTin(maTinNhan) {
    const phanTu = document.getElementById(`tin-nhan-${maTinNhan}`);
    const khung = khungCuonRef.current;

    if (!phanTu || !khung) {
      setThongBaoLoi(
        "Tin nhắn gốc nằm ở phần cũ hơn. Hãy bấm “Tải tin nhắn cũ hơn” rồi thử lại.",
      );
      return;
    }

    const doLech =
      phanTu.getBoundingClientRect().top -
      khung.getBoundingClientRect().top -
      khung.clientHeight / 2 +
      phanTu.clientHeight / 2;

    khung.scrollBy({ top: doLech, behavior: "smooth" });
    setMaTinNoiBat(maTinNhan);
    clearTimeout(boDemNoiBatRef.current);

    boDemNoiBatRef.current = setTimeout(function () {
      setMaTinNoiBat(null);
    }, 1600);
  }

  function xuLyChonAnh(event) {
    const cacTep = Array.from(event.target.files || []);
    event.target.value = "";

    const hopLe = [];

    cacTep.forEach(function (tep) {
      if (!LOAI_ANH_HOP_LE.includes(tep.type)) {
        setThongBaoLoi("Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.");
        return;
      }

      if (tep.size > DUNG_LUONG_TOI_DA) {
        setThongBaoLoi("Mỗi ảnh tối đa 5MB.");
        return;
      }

      hopLe.push({ file: tep, previewUrl: URL.createObjectURL(tep) });
    });

    setAnhDinhKem((cu) => [...cu, ...hopLe].slice(0, SO_ANH_TOI_DA));
  }

  function xuLyBoAnh(anh) {
    URL.revokeObjectURL(anh.previewUrl);
    setAnhDinhKem((cu) => cu.filter((a) => a !== anh));
  }

  function xuLyChonCuocMoi(cuoc) {
    setDanhSachCuoc((cu) =>
      cu.some((c) => c.maCuocTroChuyen === cuoc.maCuocTroChuyen)
        ? cu
        : [cuoc, ...cu],
    );

    setMaDangChon(cuoc.maCuocTroChuyen);
    setMoModalMoi(false);
  }

  function xuLyXemAnhTinNhan(danhSachTep, viTri) {
    setAnhXem({
      danhSachAnh: danhSachTep.map(function (tep) {
        return {
          maAnhBaiViet: tep.maTepTinNhan,
          duongDanAnh: tep.urlCongKhai,
        };
      }),
      viTriBanDau: viTri,
    });
  }

  return (
    <div className="flex h-[calc(100dvh-4rem-4.25rem-env(safe-area-inset-bottom,0px))] overflow-hidden lg:h-[calc(100dvh-4rem)]">
      {/* Cột trái: danh sách cuộc trò chuyện */}
      <section
        className={`w-full flex-col border-r border-border-subtle sm:flex sm:w-[260px] sm:shrink-0 ${
          maDangChon ? "hidden" : "flex"
        }`}
      >
        <div className="flex items-center justify-between border-b border-border-subtle px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-lg font-black tracking-tight text-ink-primary">
              Tin nhắn
            </h2>

            <p className="mt-0.5 text-xs text-ink-subtle">
              Các cuộc trò chuyện của bạn
            </p>
          </div>

          <motion.button
            type="button"
            onClick={function () {
              setMoModalMoi(true);
            }}
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.94 }}
            className="flex min-h-9 items-center gap-1.5 rounded-xl bg-accent-solid px-3 py-2 text-xs font-semibold text-on-accent transition-colors hover:bg-accent-hover"
          >
            <Plus size={14} aria-hidden="true" />
            <span>Tạo mới</span>
          </motion.button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {dangTaiDanhSach && (
            <div role="status" aria-busy="true" aria-label="Đang tải hội thoại">
              {[0, 1, 2].map(function (i) {
                return (
                  <div
                    key={i}
                    className="flex animate-pulse items-center gap-3 border-b border-border-subtle px-4 py-4 sm:px-5"
                  >
                    <div className="h-11 w-11 rounded-full bg-surface-subtle" />

                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-24 rounded bg-surface-subtle" />
                      <div className="h-3 w-32 rounded bg-surface-subtle" />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {!dangTaiDanhSach && danhSachCuoc.length === 0 && (
            <EmptyState
              icon={MessageCircle}
              title="Chưa có cuộc trò chuyện"
              description="Bấm “Tạo mới” để bắt đầu nhắn tin."
              compact
            />
          )}

          <AnimatePresence initial={true}>
            {danhSachCuoc.map(function (cuoc, i) {
              const dangChon = cuoc.maCuocTroChuyen === maDangChon;

              return (
                <motion.button
                  key={cuoc.maCuocTroChuyen}
                  type="button"
                  layout="position"
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.35,
                    ease: DUONG_CONG,
                    delay: Math.min(i, 6) * 0.04,
                  }}
                  onClick={function () {
                    setMaDangChon(cuoc.maCuocTroChuyen);
                  }}
                  className={`relative flex w-full items-center gap-3 border-b border-border-subtle px-4 py-3.5 text-left transition-colors sm:px-5 ${
                    dangChon
                      ? "bg-surface-hover"
                      : "hover:bg-surface-subtle/60"
                  }`}
                >
                  {dangChon && (
                    <motion.span
                      layoutId="chi-bao-cuoc-tro-chuyen"
                      className="murmur-indicator absolute inset-y-0 left-0 w-[3px] bg-accent-solid"
                      transition={{
                        type: "spring",
                        stiffness: 500,
                        damping: 35,
                      }}
                    />
                  )}

                  <Avatar
                    src={anhHienThi(cuoc)}
                    name={tenHienThi(cuoc)}
                    size="h-11 w-11"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink-primary">
                      {tenHienThi(cuoc)}
                    </p>

                    <p
                      className={`truncate text-xs ${
                        cuoc.soTinNhanChuaDoc > 0
                          ? "font-semibold text-ink-primary"
                          : "text-ink-subtle"
                      }`}
                    >
                      {dangNhap[cuoc.maCuocTroChuyen]
                        ? "Đang nhập..."
                        : cuoc.noiDungTinNhanCuoi || "Bắt đầu trò chuyện"}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="text-[10px] tabular-nums text-ink-subtle">
                      {nhanThoiGianNgan(cuoc.thoiDiemTinNhanCuoi)}
                    </span>

                    <AnimatePresence>
                      {cuoc.soTinNhanChuaDoc > 0 && (
                        <motion.span
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          exit={{ scale: 0 }}
                          transition={{
                            type: "spring",
                            stiffness: 500,
                            damping: 18,
                          }}
                          className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-solid px-1.5 text-[10px] font-bold tabular-nums text-on-accent"
                        >
                          {cuoc.soTinNhanChuaDoc > 99
                            ? "99+"
                            : cuoc.soTinNhanChuaDoc}
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </div>
      </section>

      {/* Cột phải: khung chat */}
      <section
        className={`min-w-0 flex-1 flex-col sm:flex ${
          maDangChon ? "flex" : "hidden"
        }`}
      >
        <AnimatePresence mode="wait">
          {!maDangChon || !cuocDangChon ? (
            <motion.div
              key="trong"
              className="flex h-full flex-col items-center justify-center gap-4 px-5 text-center text-ink-subtle"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: DUONG_CONG }}
            >
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-border-subtle bg-surface-subtle text-ink-muted">
                <MessageCircle
                  size={30}
                  strokeWidth={1.6}
                  className="animate-wobble"
                  aria-hidden="true"
                />
              </div>

              <p className="text-sm font-medium text-ink-muted">
                Chọn một cuộc trò chuyện để bắt đầu
              </p>
            </motion.div>
          ) : (
            <motion.div
              key={maDangChon}
              className="flex h-full min-h-0 flex-col"
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10, transition: { duration: 0.14 } }}
              transition={{ duration: 0.3, ease: DUONG_CONG }}
            >
              {/* Đầu khung chat */}
              <div className="flex items-center gap-3 border-b border-border-subtle bg-surface-card px-4 py-3">
                <button
                  type="button"
                  onClick={function () {
                    setMaDangChon(null);
                  }}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary sm:hidden"
                  aria-label="Quay lại danh sách trò chuyện"
                >
                  <ChevronLeft size={22} aria-hidden="true" />
                </button>

                <Avatar
                  src={anhHienThi(cuocDangChon)}
                  name={tenHienThi(cuocDangChon)}
                  size="h-10 w-10"
                />

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-ink-primary">
                    {tenHienThi(cuocDangChon)}
                  </p>

                  <p className="truncate text-xs text-ink-subtle">
                    {dangNhap[maDangChon]
                      ? "Đang nhập..."
                      : laNhom
                        ? `${cuocDangChon.soThanhVien} thành viên`
                        : `@${cuocDangChon.nguoiConLai?.tenDangNhap || ""}`}
                  </p>
                </div>
              </div>

              {/* Tin nhắn */}
              <div
                ref={khungCuonRef}
                onScroll={xuLyCuon}
                data-khung-tin-nhan=""
                className="flex-1 space-y-2 overflow-y-auto px-4 py-5"
              >
                {trangTin < tongTrangTin && (
                  <div className="pb-2 text-center">
                    <button
                      type="button"
                      onClick={taiTinCuHon}
                      disabled={dangTaiCu}
                      className="min-h-9 rounded-full border border-border-control bg-surface-card px-4 py-1.5 text-xs font-semibold text-ink-primary transition hover:bg-surface-hover disabled:opacity-50"
                    >
                      {dangTaiCu ? "Đang tải..." : "Tải tin nhắn cũ hơn"}
                    </button>
                  </div>
                )}

                {dangTaiTin && (
                  <div
                    role="status"
                    aria-busy="true"
                    className="flex justify-center py-10 text-ink-muted"
                  >
                    <LoaderCircle
                      size={22}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  </div>
                )}

                {!dangTaiTin && tinNhans.length === 0 && (
                  <EmptyState
                    icon={MessageCircle}
                    title="Chưa có tin nhắn"
                    description="Hãy gửi lời chào đầu tiên để bắt đầu cuộc trò chuyện."
                    compact
                  />
                )}

                {tinNhans.map(function (tinNhan, i) {
                  return (
                    <BongBongTin
                      key={tinNhan.maTinNhan}
                      tinNhan={tinNhan}
                      hienTenNguoiGui={
                        laNhom &&
                        tinNhans[i - 1]?.maNguoiGui !== tinNhan.maNguoiGui
                      }
                      maToi={maToi}
                      noiBat={maTinNoiBat === tinNhan.maTinNhan}
                      onThuHoi={xuLyThuHoi}
                      onTraLoi={xuLyChonTraLoi}
                      onThaCamXuc={xuLyThaCamXuc}
                      onNhayToiTin={xuLyNhayToiTin}
                      onXemAnh={xuLyXemAnhTinNhan}
                    />
                  );
                })}

                <AnimatePresence>
                  {dangNhap[maDangChon] && <DangNhapTin key="dang-nhap" />}
                </AnimatePresence>
              </div>

              {/* Lỗi */}
              <AnimatePresence>
                {thongBaoLoi && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden px-4 pb-2"
                  >
                    <AlertBanner
                      variant="error"
                      message={thongBaoLoi}
                      onDismiss={function () {
                        setThongBaoLoi("");
                      }}
                      className="py-2 text-xs"
                    />
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Ảnh đính kèm */}
              <AnimatePresence>
                {anhDinhKem.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden border-t border-border-subtle"
                  >
                    <div className="flex gap-2 overflow-x-auto px-4 py-3">
                      {anhDinhKem.map(function (anh) {
                        return (
                          <motion.div
                            key={anh.previewUrl}
                            initial={{ scale: 0.6, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            exit={{ scale: 0.6, opacity: 0 }}
                            className="relative h-16 w-16 shrink-0"
                          >
                            <img
                              src={anh.previewUrl}
                              alt="Xem trước ảnh đính kèm"
                              className="h-full w-full rounded-xl border border-border-subtle object-cover"
                            />

                            <button
                              type="button"
                              onClick={function () {
                                xuLyBoAnh(anh);
                              }}
                              aria-label="Bỏ ảnh đính kèm"
                              className="absolute -right-1.5 -top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-accent-solid text-on-accent shadow"
                            >
                              <X size={12} aria-hidden="true" />
                            </button>
                          </motion.div>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Đang trả lời một tin nhắn */}
              <AnimatePresence>
                {dangTraLoi && (
                  <motion.div
                    key="thanh-tra-loi"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden border-t border-border-subtle bg-surface-subtle/50"
                  >
                    <div className="flex items-center gap-3 px-4 py-2.5">
                      <Reply
                        size={16}
                        className="shrink-0 text-ink-muted"
                        aria-hidden="true"
                      />

                      <div className="min-w-0 flex-1 border-l-[3px] border-accent-solid pl-3">
                        <p className="truncate text-xs font-bold text-ink-primary">
                          Đang trả lời{" "}
                          {cungMa(dangTraLoi.maNguoiGui, maToi)
                            ? "chính mình"
                            : dangTraLoi.hoTenNguoiGui}
                        </p>

                        <p className="truncate text-xs text-ink-muted">
                          {tomTatTinNhan(dangTraLoi)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={function () {
                          setDangTraLoi(null);
                        }}
                        aria-label="Hủy trả lời"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary"
                      >
                        <X size={15} aria-hidden="true" />
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Ô nhập tin nhắn */}
              <form
                onSubmit={xuLyGui}
                className="flex items-center gap-2 border-t border-border-subtle bg-surface-card px-3 py-3 sm:px-4"
              >
                <input
                  ref={inputAnhRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  hidden
                  onChange={xuLyChonAnh}
                />

                <button
                  type="button"
                  onClick={function () {
                    inputAnhRef.current?.click();
                  }}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary"
                  aria-label="Đính kèm ảnh"
                >
                  <ImagePlus size={20} aria-hidden="true" />
                </button>

                <input
                  ref={inputTinRef}
                  value={noiDung}
                  onChange={function (e) {
                    xuLyDoiNoiDung(e.target.value);
                  }}
                  onKeyDown={function (e) {
                    if (e.key === "Escape" && dangTraLoi) {
                      setDangTraLoi(null);
                    }
                  }}
                  maxLength={2000}
                  aria-label="Nhập tin nhắn"
                  placeholder="Nhập tin nhắn..."
                  className="min-h-11 min-w-0 flex-1 rounded-full border border-border-control bg-surface-subtle px-4 py-2.5 text-base text-ink-primary outline-none transition placeholder:text-ink-subtle focus:border-accent-solid focus:bg-surface-card sm:px-5 sm:text-sm"
                />

                <motion.button
                  type="submit"
                  disabled={
                    dangGui || (!noiDung.trim() && anhDinhKem.length === 0)
                  }
                  whileTap={{ scale: 0.9, rotate: -10 }}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-solid text-on-accent transition-opacity hover:bg-accent-hover disabled:opacity-35"
                  aria-label="Gửi tin nhắn"
                >
                  {dangGui ? (
                    <LoaderCircle
                      size={18}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  ) : (
                    <Send size={18} aria-hidden="true" />
                  )}
                </motion.button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Modal tạo cuộc trò chuyện mới */}
      {moModalMoi && (
        <ModalChatMoi
          onDong={function () {
            setMoModalMoi(false);
          }}
          onChon={xuLyChonCuocMoi}
        />
      )}

      {/* Lightbox xem ảnh trong tin nhắn */}
      {anhXem && (
        <XemAnhModal
          danhSachAnh={anhXem.danhSachAnh}
          viTriBanDau={anhXem.viTriBanDau}
          onDong={function () {
            setAnhXem(null);
          }}
        />
      )}
    </div>
  );
}

export default Chat;
