import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

const VARIANT_STYLES = {
  error: {
    container: "border-danger-border bg-danger-bg text-danger-text",
    Icon: AlertCircle,
    role: "alert",
  },
  success: {
    container: "border-success-border bg-success-bg text-success-text",
    Icon: CheckCircle2,
    role: "status",
  },
  info: {
    container: "border-border-subtle bg-surface-subtle text-ink-secondary",
    Icon: Info,
    role: "status",
  },
};

function AlertBanner({
  variant = "error",
  title,
  message,
  onRetry,
  retryLabel = "Thử tải lại",
  onDismiss,
  className = "",
}) {
  if (!message && !title) {
    return null;
  }

  const config = VARIANT_STYLES[variant] || VARIANT_STYLES.error;
  const { Icon } = config;

  return (
    <div
      role={config.role}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${config.container} ${className}`}
    >
      <Icon size={18} className="mt-0.5 shrink-0" aria-hidden="true" />

      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {message && (
          <p className={title ? "mt-1 leading-6 opacity-95" : "leading-6"}>
            {message}
          </p>
        )}
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 inline-flex min-h-8 items-center font-semibold underline underline-offset-4 transition hover:opacity-80"
          >
            {retryLabel}
          </button>
        )}
      </div>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Đóng thông báo"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition hover:bg-black/10"
        >
          <X size={15} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export default AlertBanner;
