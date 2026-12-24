import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import auth from "../api/auth.api";
import { useAuth } from "../context/AuthContext";
import NewPasswordForm from "../components/NewPasswordForm";
import ConfirmButton from "../components/ui/ConfirmButton";
import { pageBody } from "../components/PageHeader";
import { card, field, muted, sectionTitle, text } from "../components/ui/styles";
import { clearSaved } from "../utils/saved";

export default function Account() {
  const { clearSession, changePassword } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      // Sign-in trims the password, so this must too.
      await auth.deleteAccount(password.trim());
      clearSaved();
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
    <div className={pageBody}>
      <section className={`space-y-4 ${card}`}>
        <h2 className={sectionTitle}>Change password</h2>
        <p className={muted}>Your other devices are signed out.</p>
        <div className="max-w-xl">
          <NewPasswordForm
            askCurrent
            label="Change password"
            onSave={async (next, current) => {
              await changePassword(current, next);
              toast.success("Your password was changed");
            }}
          />
        </div>
      </section>

      <section className={`space-y-4 ${card} [&>*:not(button)]:max-w-xl`}>
        <h2 className={sectionTitle}>Delete account</h2>
        <p className={muted}>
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
