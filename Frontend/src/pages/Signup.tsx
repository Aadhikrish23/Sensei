import React, { useEffect, useState } from "react";
import auth from "../api/auth.api";
import { Link, useNavigate } from "react-router-dom";
import AuthShell, { FieldError, PasswordField } from "../components/AuthShell";
import CheckInbox from "../components/CheckInbox";
import {
  buttonLink,
  field,
  link,
  muted,
  primaryButton,
  text,
} from "../components/ui/styles";
import { useAuth } from "../context/AuthContext";
import { useFocusInvalid } from "../hooks/useFocusInvalid";
import { PASSWORD_RULE, passwordProblem } from "../utils/password";
import toast from "react-hot-toast";

function Signup() {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmpassword, setConfirmPassword] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [errors, setErrors] = useState({ email: "", password: "", confirm: "" });
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { form, focusInvalid } = useFocusInvalid();
  const {accessToken} = useAuth();
  const navigate = useNavigate();
  const submithandler = async (e: React.FormEvent) => {
    e.preventDefault();
    const found = {
      email: email.trim() ? "" : "Enter your email",
      password: passwordProblem(password.trim()),
      confirm: !confirmpassword.trim()
        ? "Enter your password again"
        : password !== confirmpassword
          ? "Passwords do not match"
          : "",
    };
    setErrors(found);
    if (found.email || found.password || found.confirm) {
      focusInvalid();
      return;
    }

    try {
      setLoading(true);
      await auth.userSignup(email, password);
      setSentTo(email.trim());
    } catch (error) {
      if (error instanceof Error && !("isAxiosError" in error)) {
        toast.error(error.message);
      }
    } finally {
      setLoading(false);
    }
  };
    useEffect(() => {
      if (accessToken) {
        navigate("/dashboard");
      }
    }, [accessToken,navigate]);

  if (sentTo) {
    return (
      <AuthShell title="Check your inbox">
        <CheckInbox email={sentTo}>
          <Link to="/login" className={`${buttonLink} w-full`}>
            Back to sign in
          </Link>
        </CheckInbox>
      </AuthShell>
    );
  }

  const changed = (name: keyof typeof errors) =>
    setErrors((current) => ({ ...current, [name]: "" }));

  return (
    <AuthShell title="Create your account">
      <form ref={form} onSubmit={submithandler} className="space-y-4">
        <div className="space-y-1">
          <label htmlFor="email" className={`block text-sm ${text}`}>
            Email
          </label>
          <input
            type="email"
            id="email"
            autoComplete="email"
            value={email}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            onChange={(e) => {
              setEmail(e.target.value);
              changed("email");
            }}
            className={`${field} w-full`}
          />
          <FieldError id="email-error" message={errors.email} />
        </div>

        <PasswordField
          label="Password"
          autoComplete="new-password"
          value={password}
          error={errors.password}
          onChange={(value) => {
            setPassword(value);
            changed("password");
          }}
        />
        <p className={`text-sm ${muted}`}>{PASSWORD_RULE}</p>
        <PasswordField
          label="Confirm password"
          autoComplete="new-password"
          value={confirmpassword}
          error={errors.confirm}
          onChange={(value) => {
            setConfirmPassword(value);
            changed("confirm");
          }}
        />

        <button type="submit" disabled={loading} className={`${primaryButton} mt-2 w-full`}>
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>
      <p className={`text-sm ${muted}`}>
        Already have an account?{" "}
        <Link to="/login" className={link}>
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export default Signup;
