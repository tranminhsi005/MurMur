import { useEffect, useRef, useState } from "react";

import { createPortal } from "react-dom";

import { AnimatePresence, motion } from "motion/react";

import {
  AlertCircle,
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

// Cuộc trò chuyện cá nhân lấy thông tin người còn lại, nhóm lấy tên nhóm.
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

// So sánh mã GUID không phân biệt hoa/thường.
function cungMa(a, b) {
  if (!a || !b) {
    return false;
  }

  return String(a).toLowerCase() === String(b).toLowerCase();
}

// Nội dung ngắn gọn của một tin nhắn (dùng cho thanh "đang trả lời").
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

// Tính trước danh sách cảm xúc sau khi tôi thả / đổi / gỡ (cập nhật lạc quan).
// Quy tắc giống backend: mỗi người 1 cảm xúc / tin, chọn lại emoji cũ = gỡ.
function tinhCamXucSauKhiThaCuaToi(danhSachCu, bieuTuong, maToi) {
  const danhSach = danhSachCu || [];

  const emojiCu = danhSach.find(function (cx) {
    return cx.cuaToi;
  })?.bieuTuong;

  // Gỡ cảm xúc cũ của tôi.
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

  // Chọn emoji khác (hoặc chưa thả) thì thêm cảm xúc mới.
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
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-neutral-400 transition hover:bg-neutral-100 hover:text-black"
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
}) {
  const cuaToi = tinNhan.laTinNhanCuaToi;

  const coAnh = tinNhan.danhSachTepTinNhan?.length > 0;

  const danhSachCamXuc = tinNhan.daXoa ? [] : tinNhan.danhSachCamXuc || [];

  const camXucCuaToi = danhSachCamXuc.find(function (cx) {
    return cx.cuaToi;
  })?.bieuTuong;

  // Tin nhắn gốc mà tin này đang trả lời.
  const goc = tinNhan.tinNhanDuocTraLoi;

  const [moThaoTac, setMoThaoTac] = useState(false);

  const [moBangCamXuc, setMoBangCamXuc] = useState(false);

  const [bangPhiaDuoi, setBangPhiaDuoi] = useState(false);

  const vungRef = useRef(null);

  const hienThaoTac = moThaoTac || moBangCamXuc;

  // Đóng thanh thao tác / bảng cảm xúc khi bấm ra ngoài hoặc nhấn Esc.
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
    // Tin gần đầu khung chat thì mở bảng xuống dưới để không bị cắt.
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

  // Màn hình cảm ứng không có hover: chạm vào bong bóng để hiện thao tác.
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
          : "pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100"
      }`}
    >
      <NutThaoTac title="Thả cảm xúc" onClick={xuLyBamNutCamXuc}>
        <Smile size={16} />
      </NutThaoTac>

      <NutThaoTac
        title="Trả lời"
        onClick={function () {
          setMoThaoTac(false);

          onTraLoi(tinNhan);
        }}
      >
        <Reply size={16} />
      </NutThaoTac>

      {cuaToi && (
        <NutThaoTac
          title="Thu hồi"
          onClick={function () {
            onThuHoi(tinNhan);
          }}
        >
          <Trash2 size={14} />
        </NutThaoTac>
      )}
    </div>
  );

  return (
    <motion.div
      id={`tin-nhan-${tinNhan.maTinNhan}`}
      // Chỉ tin mới (vừa gửi / vừa nhận) mới nảy vào, lịch sử hiện ngay.
      initial={tinNhan._moi ? { opacity: 0, scale: 0.8, y: 14 } : false}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 420, damping: 28 }}
      style={{
        transformOrigin: cuaToi ? "right bottom" : "left bottom",
        // Nâng cả dòng tin lên khi đang mở bảng cảm xúc để không bị tin dưới đè.
        zIndex: moBangCamXuc ? 30 : undefined,
      }}
      className={`group relative flex flex-col ${
        cuaToi ? "items-end" : "items-start"
      }`}
    >
      {hienTenNguoiGui && !cuaToi && (
        <span className="mb-1 ml-3 text-[11px] font-semibold text-neutral-400">
          {tinNhan.hoTenNguoiGui}
        </span>
      )}

      <div
        ref={vungRef}
        className={`relative max-w-[78%] ${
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
              className={`absolute z-20 flex gap-0.5 rounded-full border border-neutral-200 bg-white px-2 py-1.5 shadow-lg ${
                bangPhiaDuoi ? "top-full mt-2" : "bottom-full mb-2"
              } ${cuaToi ? "right-0" : "left-0"}`}
            >
              {CAC_CAM_XUC.map(function (bieuTuong) {
                const dangDung = camXucCuaToi === bieuTuong;

                return (
                  <motion.button
                    key={bieuTuong}
                    type="button"
                    whileHover={{ scale: 1.3, y: -3 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={function () {
                      xuLyChonCamXuc(bieuTuong);
                    }}
                    title={dangDung ? "Bấm để gỡ cảm xúc" : undefined}
                    className={`flex h-9 w-9 items-center justify-center rounded-full text-xl transition-colors ${
                      dangDung ? "bg-neutral-200" : "hover:bg-neutral-100"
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
          <div className="rounded-2xl border border-dashed border-neutral-200 px-4 py-2.5 text-sm italic text-neutral-400">
            Tin nhắn đã bị thu hồi.
          </div>
        ) : (
          <div
            onClick={xuLyChamBongBong}
            className={`overflow-hidden rounded-2xl text-sm leading-6 transition-shadow duration-300 ${
              cuaToi
                ? "rounded-br-md bg-black text-white"
                : "rounded-bl-md bg-neutral-100 text-neutral-900"
            } ${noiBat ? "ring-2 ring-neutral-400 ring-offset-2" : ""}`}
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
                    ? "border-white/50 bg-white/10"
                    : "border-neutral-400 bg-neutral-200/60"
                }`}
              >
                <span className="block truncate font-bold">
                  {cungMa(goc.maNguoiGui, maToi)
                    ? "Bạn"
                    : `@${goc.tenNguoiGui}`}
                </span>

                <span
                  className={`block truncate ${
                    cuaToi ? "text-white/70" : "text-neutral-500"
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
                {tinNhan.danhSachTepTinNhan.map(function (tep) {
                  return (
                    <img
                      key={tep.maTepTinNhan}
                      src={tep.urlCongKhai}
                      alt="Ảnh trong tin nhắn"
                      className="max-h-64 w-full object-cover"
                    />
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

        {/* Cảm xúc đã thả (đè nhẹ lên mép dưới bong bóng) */}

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
                  className={`flex items-center gap-1 rounded-full border bg-white px-1.5 py-0.5 text-xs shadow-sm transition-colors ${
                    cx.cuaToi
                      ? "border-black"
                      : "border-neutral-200 hover:border-neutral-400"
                  }`}
                >
                  <span>{cx.bieuTuong}</span>

                  {cx.soLuong > 1 && (
                    <span className="font-semibold text-neutral-600">
                      {cx.soLuong}
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
        )}
      </div>

      <span className="mx-2 mt-1 text-[10px] text-neutral-400">
        {gioPhut(tinNhan.ngayTao)}
      </span>
    </motion.div>
  );
}

// Ba chấm "đang nhập".
function DangNhapTin() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className="flex w-fit gap-1 rounded-2xl rounded-bl-md bg-neutral-100 px-4 py-3.5"
    >
      {[0, 1, 2].map(function (i) {
        return (
          <motion.span
            key={i}
            className="h-1.5 w-1.5 rounded-full bg-neutral-400"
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

      // Chờ người dùng ngừng gõ 350ms rồi mới tìm.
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

  useEffect(
    function () {
      function xuLyPhim(event) {
        if (event.key === "Escape") {
          onDong();
        }
      }

      window.addEventListener("keydown", xuLyPhim);

      return function () {
        window.removeEventListener("keydown", xuLyPhim);
      };
    },
    [onDong],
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

  return createPortal(
    <motion.div
      className="fixed inset-0 z-[100] grid place-items-center bg-black/45 p-5 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onClick={onDong}
    >
      <motion.div
        className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl"
        initial={{ opacity: 0, y: 50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.94 }}
        transition={{ type: "spring", stiffness: 400, damping: 28 }}
        onClick={function (e) {
          e.stopPropagation();
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-bold text-neutral-950">
            Cuộc trò chuyện mới
          </h3>

          <button
            onClick={onDong}
            className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100"
          >
            <X size={19} />
          </button>
        </div>

        <div className="relative">
          <Search
            size={17}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-neutral-400"
          />

          <input
            autoFocus
            value={tuKhoa}
            onChange={function (e) {
              setTuKhoa(e.target.value);
            }}
            placeholder="Tìm theo tên hoặc username..."
            className="w-full rounded-2xl border border-neutral-200 bg-neutral-50 py-3 pl-11 pr-4 text-sm outline-none transition focus:border-black focus:bg-white focus:ring-4 focus:ring-black/5"
          />
        </div>

        {loi && <p className="mt-3 text-sm text-red-600">{loi}</p>}

        <div className="mt-3 max-h-72 overflow-y-auto">
          {dangTim && (
            <div className="flex justify-center py-6 text-neutral-400">
              <LoaderCircle size={20} className="animate-spin" />
            </div>
          )}

          {!dangTim && tuKhoa.trim() && hienKetQua.length === 0 && (
            <p className="py-6 text-center text-sm text-neutral-400">
              Không tìm thấy người dùng nào.
            </p>
          )}

          {!dangTim &&
            hienKetQua.map(function (nguoi, i) {
              return (
                <motion.button
                  key={nguoi.maNguoiDung}
                  onClick={function () {
                    xuLyChon(nguoi);
                  }}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    delay: i * 0.04,
                    duration: 0.4,
                    ease: DUONG_CONG,
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-3 py-3 text-left transition hover:bg-neutral-100"
                >
                  <Avatar
                    src={nguoi.anhDaiDienUrl}
                    name={nguoi.hoTen}
                    size="h-11 w-11"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-neutral-900">
                      {nguoi.hoTen}
                    </p>

                    <p className="truncate text-xs text-neutral-400">
                      @{nguoi.tenDangNhap}
                    </p>
                  </div>

                  {dangTao === nguoi.maNguoiDung && (
                    <LoaderCircle size={16} className="animate-spin" />
                  )}
                </motion.button>
              );
            })}
        </div>
      </motion.div>
    </motion.div>,
    document.body,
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

  // { [maCuocTroChuyen]: true } khi người kia đang nhập.
  const [dangNhap, setDangNhap] = useState({});

  const [moModalMoi, setMoModalMoi] = useState(false);

  // Tin nhắn đang được chọn để trả lời.
  const [dangTraLoi, setDangTraLoi] = useState(null);

  // Tin nhắn gốc vừa được nhảy tới (nháy viền vài giây).
  const [maTinNoiBat, setMaTinNoiBat] = useState(null);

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

  // ================================================
  // 1. DANH SÁCH CUỘC TRÒ CHUYỆN
  // ================================================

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

  // ================================================
  // 2. TẢI TIN NHẮN KHI CHỌN CUỘC TRÒ CHUYỆN
  // ================================================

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

  // Cuộn: giữ nguyên vị trí khi tải tin cũ, còn lại cuộn xuống tin mới nhất.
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

  // ================================================
  // 3. THỜI GIAN THỰC (SignalR)
  // ================================================

  function themTinNhan(tinNhan) {
    setTinNhans(function (cu) {
      if (cu.some((t) => t.maTinNhan === tinNhan.maTinNhan)) {
        return cu;
      }

      return sapXepTinNhan([...cu, { ...tinNhan, _moi: true }]);
    });
  }

  // Cập nhật tin cuối + số chưa đọc + đưa cuộc trò chuyện lên đầu.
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

  // Đánh dấu tin đã thu hồi + dọn cảm xúc,
  // đồng thời cập nhật phần trích dẫn ở các tin đang trả lời tin này.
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

  // Ghi danh sách cảm xúc mới vào tin nhắn.
  // "cuaToi" tính lại từ danh sách mã người dùng, vì sự kiện realtime
  // được tính theo góc nhìn của người vừa thả chứ không phải của tôi.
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

    // Phòng khi mất sự kiện "ngừng nhập".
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

    // Người khác (hoặc chính mình ở thiết bị khác) thả / đổi / gỡ cảm xúc.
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

  // ================================================
  // 4. GỬI / THU HỒI / ẢNH
  // ================================================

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

      // Sự kiện ReceiveMessage cũng sẽ tới, hàm thêm tin tự loại trùng.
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

  // Thả / đổi / gỡ cảm xúc: cập nhật ngay trên giao diện,
  // lỗi thì hoàn lại như cũ.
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

  // Bấm vào phần trích dẫn: cuộn tới tin gốc và nháy viền.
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

  // ================================================
  // 5. GIAO DIỆN
  // ================================================

  return (
    <div className="flex h-[calc(100dvh-10rem)] overflow-hidden md:h-[calc(100dvh-6rem)]">
      {/* Cột trái: danh sách cuộc trò chuyện */}

      <section
        className={`w-full flex-col border-r border-neutral-100 sm:flex sm:w-[260px] sm:shrink-0 ${
          maDangChon ? "hidden" : "flex"
        }`}
      >
        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-5">
          <div>
            <h2 className="text-xl font-black tracking-tight text-neutral-950">
              Tin nhắn
            </h2>

            <p className="mt-0.5 text-xs text-neutral-400">
              Các cuộc trò chuyện của bạn
            </p>
          </div>

          <motion.button
            onClick={function () {
              setMoModalMoi(true);
            }}
            whileHover={{ y: -2 }}
            whileTap={{ scale: 0.94 }}
            className="flex items-center gap-1.5 rounded-xl bg-black px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800"
          >
            <Plus size={14} />
            Tạo mới
          </motion.button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {dangTaiDanhSach &&
            [0, 1, 2].map(function (i) {
              return (
                <div
                  key={i}
                  className="flex animate-pulse items-center gap-3 border-b border-neutral-100 px-5 py-4"
                >
                  <div className="h-11 w-11 rounded-full bg-neutral-200" />

                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-24 rounded bg-neutral-200" />

                    <div className="h-3 w-32 rounded bg-neutral-100" />
                  </div>
                </div>
              );
            })}

          {!dangTaiDanhSach && danhSachCuoc.length === 0 && (
            <p className="px-5 py-10 text-center text-sm leading-6 text-neutral-400">
              Chưa có cuộc trò chuyện nào. Bấm “Tạo mới” để bắt đầu.
            </p>
          )}

          <AnimatePresence initial={true}>
            {danhSachCuoc.map(function (cuoc, i) {
              const dangChon = cuoc.maCuocTroChuyen === maDangChon;

              return (
                <motion.button
                  key={cuoc.maCuocTroChuyen}
                  layout="position"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.5,
                    ease: DUONG_CONG,
                    delay: Math.min(i, 8) * 0.05,
                  }}
                  onClick={function () {
                    setMaDangChon(cuoc.maCuocTroChuyen);
                  }}
                  className={`relative flex w-full items-center gap-3 border-b border-neutral-100 px-5 py-4 text-left transition-colors ${
                    dangChon ? "bg-neutral-100" : "hover:bg-neutral-50"
                  }`}
                >
                  {dangChon && (
                    <motion.span
                      layoutId="chi-bao-cuoc-tro-chuyen"
                      className="absolute inset-y-0 left-0 w-[3px] bg-black"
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
                    <p className="truncate text-sm font-bold text-neutral-950">
                      {tenHienThi(cuoc)}
                    </p>

                    <p
                      className={`truncate text-xs ${
                        cuoc.soTinNhanChuaDoc > 0
                          ? "font-semibold text-neutral-800"
                          : "text-neutral-400"
                      }`}
                    >
                      {dangNhap[cuoc.maCuocTroChuyen]
                        ? "Đang nhập..."
                        : cuoc.noiDungTinNhanCuoi || "Bắt đầu trò chuyện"}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="text-[10px] text-neutral-400">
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
                          className="flex h-5 min-w-5 items-center justify-center rounded-full bg-black px-1.5 text-[10px] font-bold text-white"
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
              className="flex h-full flex-col items-center justify-center gap-4 text-neutral-400"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.4, ease: DUONG_CONG }}
            >
              <MessageCircle
                size={46}
                strokeWidth={1.4}
                className="animate-wobble"
              />

              <p className="text-sm">Chọn một cuộc trò chuyện để bắt đầu</p>
            </motion.div>
          ) : (
            <motion.div
              key={maDangChon}
              className="flex h-full min-h-0 flex-col"
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12, transition: { duration: 0.15 } }}
              transition={{ duration: 0.4, ease: DUONG_CONG }}
            >
              {/* Đầu khung chat */}

              <div className="flex items-center gap-3 border-b border-neutral-100 px-4 py-3.5">
                <button
                  onClick={function () {
                    setMaDangChon(null);
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-neutral-600 transition hover:bg-neutral-100 sm:hidden"
                  aria-label="Quay lại"
                >
                  <ChevronLeft size={22} />
                </button>

                <Avatar
                  src={anhHienThi(cuocDangChon)}
                  name={tenHienThi(cuocDangChon)}
                  size="h-10 w-10"
                />

                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-neutral-950">
                    {tenHienThi(cuocDangChon)}
                  </p>

                  <p className="truncate text-xs text-neutral-400">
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
                      onClick={taiTinCuHon}
                      disabled={dangTaiCu}
                      className="rounded-full border border-neutral-200 px-4 py-1.5 text-xs font-semibold text-neutral-500 transition hover:bg-neutral-100 disabled:opacity-50"
                    >
                      {dangTaiCu ? "Đang tải..." : "Tải tin nhắn cũ hơn"}
                    </button>
                  </div>
                )}

                {dangTaiTin && (
                  <div className="flex justify-center py-10 text-neutral-400">
                    <LoaderCircle size={22} className="animate-spin" />
                  </div>
                )}

                {!dangTaiTin && tinNhans.length === 0 && (
                  <p className="py-10 text-center text-sm text-neutral-400">
                    Hãy gửi lời chào đầu tiên 👋
                  </p>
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
                    className="overflow-hidden"
                  >
                    <div className="mx-4 mb-2 flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs text-red-600">
                      <AlertCircle size={15} className="shrink-0" />

                      <span className="flex-1">{thongBaoLoi}</span>

                      <button
                        onClick={function () {
                          setThongBaoLoi("");
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>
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
                    className="overflow-hidden border-t border-neutral-100"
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
                              alt="Xem trước"
                              className="h-full w-full rounded-xl object-cover"
                            />

                            <button
                              onClick={function () {
                                xuLyBoAnh(anh);
                              }}
                              className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black text-white"
                            >
                              <X size={11} />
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
                    className="overflow-hidden border-t border-neutral-100"
                  >
                    <div className="flex items-center gap-3 px-4 py-2.5">
                      <Reply size={16} className="shrink-0 text-neutral-400" />

                      <div className="min-w-0 flex-1 border-l-[3px] border-black pl-3">
                        <p className="truncate text-xs font-bold text-neutral-900">
                          Đang trả lời{" "}
                          {cungMa(dangTraLoi.maNguoiGui, maToi)
                            ? "chính mình"
                            : dangTraLoi.hoTenNguoiGui}
                        </p>

                        <p className="truncate text-xs text-neutral-500">
                          {tomTatTinNhan(dangTraLoi)}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={function () {
                          setDangTraLoi(null);
                        }}
                        aria-label="Hủy trả lời"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-neutral-400 transition hover:bg-neutral-100 hover:text-black"
                      >
                        <X size={15} />
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Ô nhập tin nhắn */}

              <form
                onSubmit={xuLyGui}
                className="flex items-center gap-2 border-t border-neutral-100 px-4 py-3"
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
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-neutral-500 transition hover:bg-neutral-100 hover:text-black"
                  aria-label="Đính kèm ảnh"
                >
                  <ImagePlus size={20} />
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
                  placeholder="Nhập tin nhắn..."
                  className="min-w-0 flex-1 rounded-full border border-neutral-200 bg-neutral-50 px-5 py-3 text-sm outline-none transition focus:border-black focus:bg-white focus:ring-4 focus:ring-black/5"
                />

                <motion.button
                  type="submit"
                  disabled={
                    dangGui || (!noiDung.trim() && anhDinhKem.length === 0)
                  }
                  whileTap={{ scale: 0.88, rotate: -12 }}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-black text-white transition-opacity disabled:opacity-30"
                  aria-label="Gửi"
                >
                  {dangGui ? (
                    <LoaderCircle size={18} className="animate-spin" />
                  ) : (
                    <Send size={18} />
                  )}
                </motion.button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Modal tạo cuộc trò chuyện mới */}

      <AnimatePresence>
        {moModalMoi && (
          <ModalChatMoi
            key="modal-chat-moi"
            onDong={function () {
              setMoModalMoi(false);
            }}
            onChon={xuLyChonCuocMoi}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

export default Chat;
