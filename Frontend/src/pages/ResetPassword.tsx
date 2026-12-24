import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import auth from "../api/auth.api";
import AuthShell from "../components/AuthShell";
import NewPasswordForm from "../components/NewPasswordForm";
import { link, muted, primaryLink, text } from "../components/ui/styles";
import { useAuth } from "../context/AuthContext";

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [saved, setSaved] = useState(false);
  const { clearSession } = useAuth();

  if (saved) {
    return (
      <AuthShell title="Password changed">
        <p role="status" className={text}>
          Your new password is saved, and every device was signed out.
        </p>
        <Link to="/login" className={`${primaryLink} w-full`}>
          Sign in
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Choose a new password">
      {token ? (
        <NewPasswordForm
          label="Save password"
          onSave={async (password) => {
            await auth.resetPassword(token, password);
            clearSession();
            setSaved(true);
          }}
        />
      ) : (
        <p className={text}>This link is incomplete. Open it from the email again.</p>
      )}
      <p className={`text-sm ${muted}`}>
        Link expired?{" "}
        <Link to="/forgot-password" className={link}>
          Get a new one
        </Link>
      </p>
    </AuthShell>
  );
}
