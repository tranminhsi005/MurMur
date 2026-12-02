import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";

import Avatar from "../common/Avatar";

function NguoiDungCard({ nguoiDung }) {
  const hoSoUrl = `/ho-so/${encodeURIComponent(nguoiDung.tenDangNhap)}`;

  return (
    <article className="flex items-center gap-3.5 border-b border-border-subtle px-4 py-4 transition-colors hover:bg-surface-subtle/60 sm:px-5 sm:py-5">
      <Link to={hoSoUrl} className="shrink-0 rounded-full">
        <Avatar
          src={nguoiDung.anhDaiDienUrl}
          name={nguoiDung.hoTen}
          size="h-12 w-12"
        />
      </Link>

      <div className="min-w-0 flex-1">
        <Link
          to={hoSoUrl}
          className="block truncate text-sm font-bold text-ink-primary underline-offset-4 hover:underline"
        >
          {nguoiDung.hoTen}
        </Link>

        <p className="mt-0.5 truncate text-xs text-ink-subtle">
          @{nguoiDung.tenDangNhap}
        </p>

        {nguoiDung.tieuSu && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-ink-muted">
            {nguoiDung.tieuSu}
          </p>
        )}
      </div>

      <Link
        to={hoSoUrl}
        className="flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-border-control bg-surface-card px-3.5 py-2 text-xs font-semibold text-ink-primary transition hover:border-accent-solid hover:bg-accent-solid hover:text-on-accent"
      >
        <span>Xem hồ sơ</span>
        <ArrowUpRight size={15} aria-hidden="true" />
      </Link>
    </article>
  );
}

export default NguoiDungCard;
