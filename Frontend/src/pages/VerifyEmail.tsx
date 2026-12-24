import { useState, type FormEvent } from "react";
import { isAxiosError } from "axios";
import { Link, useSearchParams } from "react-router-dom";
import AuthShell, { PasswordField } from "../components/AuthShell";
import { link, muted, primaryButton, primaryLink, text } from "../components/ui/styles";
import { useAuth } from "../context/AuthContext";
import { useFocusInvalid } from "../hooks/useFocusInvalid";

// The link shows the address is yours; the password shows the account is.
export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(false);
  // The link was used before, so there is nothing left to do but sign in.
  const [already, setAlready] = useState(false);
  const { verify, accessToken } = useAuth();
  const { form, focusInvalid } = useFocusInvalid();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!token) return;
    if (!password.trim()) {
      setError("Enter your password");
      focusInvalid();
      return;
    }
    setBusy(true);
    try {
      await verify(token, password);
      setVerified(true);
    } catch (failure) {
      // The API client shows the message.
      console.error(failure);
      if (
        isAxiosError<{ code?: string }>(failure) &&
        failure.response?.data?.code === "ALREADY_VERIFIED"
      ) {
        setAlready(true);
      }
    } finally {
      setBusy(false);
    }
  };

  if (verified || (!token && accessToken)) {
    return (
      <AuthShell title="Verify your email">
        <p role="status" className={text}>
          Your email is verified.
        </p>
        <Link to="/dashboard" className={`${primaryLink} mt-2 w-full`}>
          Go to dashboard
        </Link>
      </AuthShell>
    );
  }

  if (already) {
    return (
      <AuthShell title="Verify your email">
        <p role="status" className={text}>
          Your email is already verified. You can sign in.
        </p>
        <Link to="/login" className={`${primaryLink} mt-2 w-full`}>
          Go to sign in
        </Link>
      </AuthShell>
    );
  }

  if (!token) {
    return (
      <AuthShell title="Verify your email">
        <p className={text}>
          This link is incomplete. Open it from the email again, or sign in to get a new one.
        </p>
        <Link to="/login" className={`${primaryLink} mt-2 w-full`}>
          Go to sign in
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Verify your email">
      <p className={muted}>Enter the password you chose when you signed up.</p>
      <form ref={form} onSubmit={submit} className="space-y-4">
        <PasswordField
          label="Password"
          autoComplete="current-password"
          value={password}
          error={error}
          onChange={(value) => {
            setPassword(value);
            setError("");
          }}
        />
        <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
          {busy ? "Verifying..." : "Verify and sign in"}
        </button>
      </form>
      <p className={`text-sm ${muted}`}>
        Not sure of it, or did someone else sign up with your address?{" "}
        <Link to="/forgot-password" className={link}>
          Choose a new password
        </Link>
        . Link expired?{" "}
        <Link to="/login" className={link}>
          Sign in to get a new one
        </Link>
        .
      </p>
    </AuthShell>
  );
}
