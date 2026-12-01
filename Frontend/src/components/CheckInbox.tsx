import { useEffect, useRef, type ReactNode } from "react";
import { muted, panel, text } from "./ui/styles";

// Stands in for the form once a verification email is on its way.
export default function CheckInbox({
  email,
  children,
}: {
  email: string;
  // The way back to signing in.
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);

  // The form that had focus is gone.
  useEffect(() => {
    box.current?.focus();
  }, []);

  return (
    <div ref={box} tabIndex={-1} className={`space-y-3 ${panel}`}>
      <p className={text}>
        We sent a verification email to{" "}
        <strong className="break-words font-semibold">{email}</strong>.
      </p>
      <p className={muted}>Check your inbox and spam folder.</p>
      {children}
    </div>
  );
}
