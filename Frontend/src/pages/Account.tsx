import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import auth from "../api/auth.api";
import { useAuth } from "../context/AuthContext";
import ConfirmButton from "../components/ui/ConfirmButton";
import {
  divider,
  field,
  text,
  pageTitle,
  sectionTitle,
} from "../components/ui/styles";

// Code drafts are the only account data kept in the browser.
const clearDrafts = () => {
  try {
    Object.keys(localStorage)
      .filter((key) => /^sensei-(code|react):/.test(key))
      .forEach((key) => localStorage.removeItem(key));
  } catch {
    // Blocked storage holds no drafts.
  }
};

export default function Account() {
  const { clearSession } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      // Sign-in trims the password, so this must too.
      await auth.deleteAccount(password.trim());
      clearDrafts();
      toast.success("Your account was deleted");
      clearSession();
      navigate("/login", { replace: true });
    } catch (error) {
      // The API client shows the message.
      console.error(error);
      setBusy(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-8">
      <h1 className={pageTitle}>Account</h1>

      <section className={`space-y-4 border-t pt-6 ${divider} [&>*:not(button)]:max-w-xl`}>
        <h2 className={sectionTitle}>Delete account</h2>
        <p className={text}>
          This permanently removes your account, resumes and job descriptions,
          interviews and reports, courses, flashcards, coding attempts, backlog
          and review history. It cannot be undone.
        </p>
        <label className={`block text-sm ${text}`}>
          <span className="mb-1 block">Enter your password to confirm</span>
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`${field} w-full`}
          />
        </label>
        <ConfirmButton
          label={busy ? "Deleting..." : "Delete my account"}
          confirmLabel="Press again to delete everything"
          disabled={busy || !password.trim()}
          onConfirm={remove}
        />
      </section>
    </div>
  );
}
