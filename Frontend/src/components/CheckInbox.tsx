import { useEffect, useRef, useState, type ReactNode } from "react";
import toast from "react-hot-toast";
import auth from "../api/auth.api";
import { button, muted, panel, text } from "./ui/styles";

// The server sends one email a minute per address.
const WAIT_SECONDS = 60;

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

  const [wait, setWait] = useState(WAIT_SECONDS);
  const waiting = wait > 0;
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(() => setWait((s) => s - 1), 1000);
    return () => clearInterval(timer);
  }, [waiting]);

  const resend = async () => {
    setWait(WAIT_SECONDS);
    try {
      await auth.resendVerification(email);
      toast.success("Email sent again");
    } catch (error) {
      // The API client shows the message.
      console.error(error);
      setWait(0);
    }
  };

  return (
    <div ref={box} tabIndex={-1} className={`space-y-3 ${panel}`}>
      <p className={text}>
        We sent a verification email to{" "}
        <strong className="break-words font-semibold">{email}</strong>.
      </p>
      <p className={muted}>
        Check your inbox and spam folder. The link works for 15 minutes and asks
        for your password.
      </p>
      <button
        type="button"
        className={`${button} w-full tabular-nums`}
        disabled={waiting}
        onClick={resend}
      >
        {waiting ? `Send it again in ${wait}s` : "Send the email again"}
      </button>
      {children}
    </div>
  );
}
