import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import auth from "../api/auth.api";
import AuthShell, { FieldError } from "../components/AuthShell";
import { buttonLink, field, link, muted, panel, primaryButton, text } from "../components/ui/styles";
import { useFocusInvalid } from "../hooks/useFocusInvalid";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState("");
  const { form, focusInvalid } = useFocusInvalid();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim()) {
      setError("Enter your email");
      focusInvalid();
      return;
    }
    setBusy(true);
    try {
      await auth.forgotPassword(email);
      setSentTo(email.trim());
    } catch (failure) {
      // The API client shows the message.
      console.error(failure);
    } finally {
      setBusy(false);
    }
  };

  if (sentTo) {
    return (
      <AuthShell title="Check your inbox">
        <div role="status" className={`space-y-3 ${panel}`}>
          <p className={text}>
            If <strong className="break-words font-semibold">{sentTo}</strong> has a Sensei account,
            a link to choose a new password is on its way. It works once, for 30 minutes.
          </p>
          <p className={muted}>
            Nothing after a few minutes? Look in your spam folder, and check the address.
          </p>
          <Link to="/login" className={`${buttonLink} w-full`}>
            Back to sign in
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Forgot your password?">
      <p className={muted}>Enter your email and we will send you a link to choose a new one.</p>
      <form ref={form} onSubmit={submit} className="space-y-4">
        <div className="space-y-1">
          <label htmlFor="email" className={`block text-sm ${text}`}>
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            aria-invalid={!!error}
            aria-describedby={error ? "email-error" : undefined}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
            className={`${field} w-full`}
          />
          <FieldError id="email-error" message={error} />
        </div>
        <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
          {busy ? "Sending..." : "Send the link"}
        </button>
      </form>
      <p className={`text-sm ${muted}`}>
        Remembered it?{" "}
        <Link to="/login" className={link}>
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
