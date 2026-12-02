import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { layChiTietBaiViet } from "../api/baiVietApi";
import { useAuth } from "../contexts/AuthContext";
import AlertBanner from "../components/common/AlertBanner";
import BaiVietCard from "../components/bai-viet/BaiVietCard";

function layThongBaoLoi(error) {
  const duLieuLoi = error.response?.data;

  return (
    duLieuLoi?.thong_bao ||
    duLieuLoi?.detail ||
    duLieuLoi?.title ||
    "Không thể tải bài viết. Vui lòng thử lại."
  );
}

function ChiTietBaiViet() {
  const { maBaiViet } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { nguoiDung } = useAuth();

  const maBinhLuanNoiBat = searchParams.get("binhLuan");

  const [baiViet, setBaiViet] = useState(null);
  const [dangTai, setDangTai] = useState(true);
  const [thongBaoLoi, setThongBaoLoi] = useState("");
  const [lanTaiLai, setLanTaiLai] = useState(0);

  useEffect(
    function () {
      const boDieuKhien = new AbortController();

      async function taiBaiViet() {
        setDangTai(true);
        setThongBaoLoi("");

        try {
          const ketQua = await layChiTietBaiViet(maBaiViet, boDieuKhien.signal);

          if (!boDieuKhien.signal.aborted) {
            setBaiViet(ketQua);
          }
        } catch (error) {
          if (!boDieuKhien.signal.aborted) {
            setThongBaoLoi(layThongBaoLoi(error));
          }
        } finally {
          if (!boDieuKhien.signal.aborted) {
            setDangTai(false);
          }
        }
      }

      if (maBaiViet) {
        taiBaiViet();
      }

      return function () {
        boDieuKhien.abort();
      };
    },
    [maBaiViet, lanTaiLai],
  );

  return (
    <div>
      <div className="flex items-center gap-3 border-b border-border-subtle px-4 py-3 sm:px-5">
        <button
          type="button"
          onClick={function () {
            if (window.history.length > 1) {
              navigate(-1);
            } else {
              navigate("/bang-tin");
            }
          }}
          className="inline-flex min-h-9 items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Quay lại</span>
        </button>
      </div>

      {dangTai && (
        <div
          role="status"
          aria-busy="true"
          aria-label="Đang tải bài viết"
          className="animate-pulse border-b border-border-subtle px-4 py-6 sm:px-5"
        >
          <div className="flex items-start gap-3">
            <div className="h-10 w-10 rounded-full bg-surface-subtle" />
            <div className="flex-1 space-y-3">
              <div className="h-3.5 w-36 rounded bg-surface-subtle" />
              <div className="h-3 w-full rounded bg-surface-subtle" />
              <div className="h-3 w-3/4 rounded bg-surface-subtle" />
              <div className="h-44 rounded-2xl bg-surface-subtle" />
            </div>
          </div>
        </div>
      )}

      {!dangTai && thongBaoLoi && (
        <div className="px-4 py-8 sm:px-5">
          <AlertBanner
            variant="error"
            title="Không tìm thấy bài viết"
            message={thongBaoLoi}
            onRetry={function () {
              setLanTaiLai((n) => n + 1);
            }}
          />
        </div>
      )}

      {!dangTai && !thongBaoLoi && baiViet && (
        <BaiVietCard
          baiViet={baiViet}
          nguoiDung={nguoiDung}
          macDinhMoBinhLuan
          maBinhLuanNoiBat={maBinhLuanNoiBat}
          onCapNhat={setBaiViet}
          onXoa={function () {
            navigate("/bang-tin", { replace: true });
          }}
        />
      )}
    </div>
  );
}

export default ChiTietBaiViet;
