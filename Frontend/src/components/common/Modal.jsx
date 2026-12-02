import { Dialog } from "radix-ui";
import { X } from "lucide-react";

const SIZE_CLASSES = {
  sm: "max-w-md",
  md: "max-w-lg",
  lg: "max-w-xl",
};

/**
 * Hộp thoại modal dùng chung dựa trên Radix Dialog:
 * hỗ trợ trap focus, khôi phục focus, Escape, click ngoài và khóa đóng khi đang xử lý.
 */
function Modal({
  open = true,
  onClose,
  title,
  subtitle,
  size = "md",
  locked = false,
  footer = null,
  children,
}) {
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !locked) {
          onClose();
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[120] bg-black/55 backdrop-blur-sm animate-modal-backdrop" />
        <Dialog.Content
          {...(!subtitle ? { "aria-describedby": undefined } : {})}
          onPointerDownOutside={(event) => {
            if (locked) {
              event.preventDefault();
            }
          }}
          onEscapeKeyDown={(event) => {
            if (locked) {
              event.preventDefault();
            }
          }}
          className={`fixed left-1/2 top-1/2 z-[121] flex max-h-[90dvh] w-[calc(100%-1.5rem)] ${sizeClass} -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl border border-border-subtle bg-surface-card text-ink-primary shadow-2xl animate-modal-spring focus:outline-none`}
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border-subtle px-5 py-4">
            <div className="min-w-0">
              <Dialog.Title className="text-base font-bold tracking-tight text-ink-primary">
                {title}
              </Dialog.Title>
              {subtitle && (
                <Dialog.Description className="mt-0.5 text-xs text-ink-subtle">
                  {subtitle}
                </Dialog.Description>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={locked}
              aria-label="Đóng hộp thoại"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink-muted transition hover:bg-surface-hover hover:text-ink-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <X size={19} aria-hidden="true" />
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {children}
          </div>

          {footer && (
            <div className="shrink-0 border-t border-border-subtle bg-surface-card p-4 sm:p-5">
              {footer}
            </div>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export default Modal;
