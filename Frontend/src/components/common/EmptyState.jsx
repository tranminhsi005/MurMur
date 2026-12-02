function EmptyState({
  icon: Icon,
  title,
  description,
  action = null,
  compact = false,
}) {
  return (
    <div
      className={`flex flex-col items-center px-5 text-center ${
        compact ? "py-10" : "py-16 sm:py-20"
      }`}
    >
      {Icon && (
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-border-subtle bg-surface-subtle text-ink-muted">
          <Icon size={26} strokeWidth={1.75} aria-hidden="true" />
        </div>
      )}

      {title && (
        <h3 className="mt-4 text-base font-bold tracking-tight text-ink-primary">
          {title}
        </h3>
      )}

      {description && (
        <p className="mt-2 max-w-sm text-sm leading-6 text-ink-muted">
          {description}
        </p>
      )}

      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export default EmptyState;
