import type { ReactNode } from "react";
import { button, text } from "./styles";

// Something did not load. The Android app has no reload button, so every one
// of these offers its own.
export default function LoadError({
  message,
  retry,
  children,
}: {
  message: string;
  retry: () => void;
  // Another way out, beside "Try again".
  children?: ReactNode;
}) {
  return (
    <div role="alert" className="space-y-3">
      <p className={text}>{message}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={button} onClick={retry}>
          Try again
        </button>
        {children}
      </div>
    </div>
  );
}
