import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthShell, { FieldError, PasswordField } from "../components/AuthShell";
import CheckInbox from "../components/CheckInbox";
import {
  button,
  field,
  link,
  muted,
  primaryButton,
  text,
} from "../components/ui/styles";
import { useFocusInvalid } from "../hooks/useFocusInvalid";
import toast from "react-hot-toast";

export default function Login() {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [errors, setErrors] = useState({ email: "", password: "" });
  // The address a verification email went to, for an unverified account.
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { form, focusInvalid } = useFocusInvalid();
  const navigate = useNavigate();
  const { login, accessToken } = useAuth();

  const submithandler = async (e: React.FormEvent) => {
    e.preventDefault();
    const missing = {
      email: email.trim() ? "" : "Enter your email",
      password: password.trim() ? "" : "Enter your password",
    };
    setErrors(missing);
    if (missing.email || missing.password) {
      focusInvalid();
      return;
    }

    try {
      setLoading(true);

      const userdata = await login(email, password);
      if (userdata === "Not Verified") {
        setSentTo(email.trim());
        setPassword("");
        return;
      }

      if (userdata === "SUCCESS") {
        navigate("/dashboard");
      }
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
  }, [accessToken, navigate]);

  if (sentTo) {
    return (
      <AuthShell title="Check your inbox">
        <CheckInbox email={sentTo}>
          <button
            type="button"
            className={`${button} w-full`}
            onClick={() => setSentTo(null)}
          >
            Back to sign in
          </button>
        </CheckInbox>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Sign in">
      <form ref={form} onSubmit={submithandler} className="space-y-4">
        <div className="space-y-1">
          <label htmlFor="email" className={`block text-sm ${text}`}>
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            aria-invalid={!!errors.email}
            aria-describedby={errors.email ? "email-error" : undefined}
            onChange={(e) => {
              setEmail(e.target.value);
              setErrors((current) => ({ ...current, email: "" }));
            }}
            className={`${field} w-full`}
          />
          <FieldError id="email-error" message={errors.email} />
        </div>

        <PasswordField
          label="Password"
          autoComplete="current-password"
          value={password}
          error={errors.password}
          onChange={(value) => {
            setPassword(value);
            setErrors((current) => ({ ...current, password: "" }));
          }}
        />

        <p className="text-sm">
          <Link
            to="/forgot-password"
            className={`${link} inline-flex items-center [@media(pointer:coarse)]:min-h-11`}
          >
            Forgot your password?
          </Link>
        </p>

        <button type="submit" disabled={loading} className={`${primaryButton} mt-2 w-full`}>
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>
      <p className={`text-sm ${muted}`}>
        New to Sensei?{" "}
        <Link to="/signup" className={link}>
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
