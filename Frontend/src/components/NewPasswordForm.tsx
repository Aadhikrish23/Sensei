import { useState, type FormEvent } from "react";
import { PasswordField } from "./AuthShell";
import { muted, primaryButton } from "./ui/styles";
import { useFocusInvalid } from "../hooks/useFocusInvalid";
import { PASSWORD_RULE, passwordProblem } from "../utils/password";

// Choosing a new password, with the current one when the person is signed in.
export default function NewPasswordForm({
  askCurrent,
  label,
  onSave,
}: {
  askCurrent?: boolean;
  label: string;
  // Rejects when the server refused; the API client shows why.
  onSave: (password: string, current: string) => Promise<void>;
}) {
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [errors, setErrors] = useState({ current: "", password: "", again: "" });
  const [busy, setBusy] = useState(false);
  const { form, focusInvalid } = useFocusInvalid();

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    // Signing in trims the password, so this must too.
    const next = password.trim();
    const found = {
      current: askCurrent && !current.trim() ? "Enter your current password" : "",
      password: passwordProblem(next),
      again: again.trim() === next ? "" : "Passwords do not match",
    };
    setErrors(found);
    if (found.current || found.password || found.again) {
      focusInvalid();
      return;
    }

    setBusy(true);
    try {
      await onSave(next, current.trim());
      setCurrent("");
      setPassword("");
      setAgain("");
    } catch (error) {
      console.error(error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form ref={form} onSubmit={submit} className="space-y-4">
      {askCurrent && (
        <PasswordField
          label="Current password"
          autoComplete="current-password"
          value={current}
          error={errors.current}
          onChange={(value) => {
            setCurrent(value);
            setErrors((e) => ({ ...e, current: "" }));
          }}
        />
      )}
      <PasswordField
        label="New password"
        autoComplete="new-password"
        value={password}
        error={errors.password}
        onChange={(value) => {
          setPassword(value);
          setErrors((e) => ({ ...e, password: "" }));
        }}
      />
      <p className={`text-sm ${muted}`}>{PASSWORD_RULE}</p>
      <PasswordField
        label="Confirm new password"
        autoComplete="new-password"
        value={again}
        error={errors.again}
        onChange={(value) => {
          setAgain(value);
          setErrors((e) => ({ ...e, again: "" }));
        }}
      />
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy ? "Saving..." : label}
      </button>
    </form>
  );
}
