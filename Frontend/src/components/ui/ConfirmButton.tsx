import { useState } from "react";
import { button, quietButton } from "./styles";

// Deleting takes two presses, without a blocking browser dialog.
export default function ConfirmButton({
  label,
  confirmLabel,
  onConfirm,
  disabled,
  quiet,
  context,
  className = "",
}: {
  label: string;
  confirmLabel: string;
  onConfirm: () => void;
  disabled?: boolean;
  // Without a box, for a row of a list.
  quiet?: boolean;
  // Which row this is, for someone who cannot see it.
  context?: string;
  className?: string;
}) {
  const [armed, setArmed] = useState(false);

  return (
    <button
      type="button"
      disabled={disabled}
      onBlur={() => setArmed(false)}
      onClick={() => {
        if (armed) onConfirm();
        setArmed(!armed);
      }}
      className={`${quiet ? quietButton : button} ${className} ${armed ? "!border-danger !bg-danger font-semibold !text-page" : ""}`}
    >
      {armed ? confirmLabel : label}
      {context && <span className="sr-only">: {context}</span>}
    </button>
  );
}
