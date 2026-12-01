import { useState } from "react";
import { button } from "./styles";

// Deleting takes two presses, without a blocking browser dialog.
export default function ConfirmButton({
  label,
  confirmLabel,
  onConfirm,
  disabled,
}: {
  label: string;
  confirmLabel: string;
  onConfirm: () => void;
  disabled?: boolean;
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
      className={`${button} ${armed ? "!border-danger !bg-danger font-semibold !text-page" : ""}`}
    >
      {armed ? confirmLabel : label}
    </button>
  );
}
