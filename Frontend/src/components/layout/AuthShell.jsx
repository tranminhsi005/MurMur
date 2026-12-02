import { MessageCircle, Moon, Sun } from "lucide-react";

import { useTheme } from "../../utils/theme";

function AuthShell({ eyebrow, headline, description, children }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="grid min-h-screen bg-surface-card text-ink-primary lg:grid-cols-2">
      {/* Khung giới thiệu Editorial bên trái */}
      <div className="relative hidden overflow-hidden border-r border-border-subtle bg-neutral-950 p-12 text-neutral-50 lg:flex lg:flex-col lg:justify-between">
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 animate-wobble items-center justify-center rounded-2xl bg-neutral-50 text-neutral-950">
            <MessageCircle size={22} aria-hidden="true" />
          </div>

          <span className="text-xl font-black tracking-tight">MURMUR</span>
        </div>

        <div className="relative z-10 max-w-xl">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.24em] text-neutral-400">
            {eyebrow}
          </p>

          <h1 className="text-balance text-5xl font-extrabold leading-[1.12] tracking-tight text-white">
            {headline}
          </h1>

          <p className="mt-6 max-w-md text-base leading-7 text-neutral-300">
            {description}
          </p>
        </div>

        <p className="relative z-10 text-xs font-medium tracking-wide text-neutral-400">
          © 2026 MurMur. Share your thoughts.
        </p>

        {/* Đường nét hình học tối giản */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-44 -right-44 h-[28rem] w-[28rem] rounded-full border border-neutral-800"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full border border-neutral-800/80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-12 top-12 h-24 w-24 rounded-full border border-neutral-800/60"
        />
      </div>

      {/* Khu vực biểu mẫu */}
      <div className="relative flex flex-col justify-center px-5 py-10 sm:px-8 lg:px-12">
        <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              isDark ? "Chuyển sang chế độ sáng" : "Chuyển sang chế độ tối"
            }
            title={isDark ? "Chế độ sáng" : "Chế độ tối"}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-border-subtle bg-surface-subtle text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary"
          >
            {isDark ? (
              <Sun size={18} aria-hidden="true" />
            ) : (
              <Moon size={18} aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 text-center lg:hidden">
            <div className="mx-auto mb-3 flex h-13 w-13 animate-wobble items-center justify-center rounded-2xl bg-accent-solid text-on-accent">
              <MessageCircle size={25} aria-hidden="true" />
            </div>

            <span className="text-xl font-black tracking-tight text-ink-primary">
              MURMUR
            </span>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}

export default AuthShell;
