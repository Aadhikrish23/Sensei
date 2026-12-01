import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { divider, text, iconButton } from "./styles";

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
      className={`max-h-[90vh] w-[95vw] max-w-3xl overflow-y-auto rounded-xl border bg-surface p-0 backdrop:bg-black/70 ${divider} ${text}`}
    >
      {open && (
        // The top padding puts the title's middle level with the close button's.
        <div className="relative px-5 pb-5 pt-[26px] sm:px-6 sm:pb-6">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className={`${iconButton} absolute right-4 top-4`}
          >
            <X size={18} aria-hidden="true" />
          </button>
          {children}
        </div>
      )}
    </dialog>
  );
}
