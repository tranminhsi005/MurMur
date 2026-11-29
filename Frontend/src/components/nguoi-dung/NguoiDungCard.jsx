import { Link } from "react-router-dom";

import { ArrowUpRight } from "lucide-react";

import Avatar from "../common/Avatar";

function NguoiDungCard({ nguoiDung }) {
  return (
    <article
      data-reveal="user"
      className="flex items-center gap-3 border-b border-neutral-100 px-5 py-5 transition-all duration-300 hover:bg-neutral-50 hover:translate-x-1.5"
    >
      <Avatar
        src={nguoiDung.anhDaiDienUrl}
        name={nguoiDung.hoTen}
        size="h-12 w-12"
      />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-neutral-900">
          {nguoiDung.hoTen}
        </p>

        <p className="mt-0.5 truncate text-xs text-neutral-400">
          @{nguoiDung.tenDangNhap}
        </p>

        {nguoiDung.tieuSu && (
          <p className="mt-2 line-clamp-2 text-xs leading-5 text-neutral-500">
            {nguoiDung.tieuSu}
          </p>
        )}
      </div>

      <Link
        to={`/ho-so/${encodeURIComponent(nguoiDung.tenDangNhap)}`}
        className="flex shrink-0 items-center gap-2 rounded-xl border border-neutral-200 px-3 py-2.5 text-xs font-semibold text-neutral-700 transition-all duration-200 hover:border-black hover:bg-black hover:text-white hover:-translate-y-0.5 active:scale-95"
      >
        Xem hồ sơ
        <ArrowUpRight size={15} />
      </Link>
    </article>
  );
}

export default NguoiDungCard;
