import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { button, divider, text } from "./styles";

type ModalProps = {
  label: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
};

// The browser's own dialog: it holds focus and closes on Escape.
export default function Modal({ label, open, onClose, children }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    if (!open && element.open) element.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-label={label}
      onClose={onClose}
      // A click on the dialog itself is a click on the backdrop.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={`max-h-[90vh] w-[95vw] max-w-3xl overflow-y-auto rounded-xl border bg-samurai-card p-0 backdrop:bg-black/60 dark:bg-ninja-card ${divider} ${text}`}
    >
      {open && (
        <div className="relative p-5 sm:p-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`${button} absolute right-3 top-3 !px-2`}
          >
            <X size={18} aria-hidden="true" />
          </button>
          {children}
        </div>
      )}
    </dialog>
  );
}
