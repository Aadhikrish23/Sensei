import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AuthShell, { PasswordField } from "../components/AuthShell";
import { field, link, primaryButton, text } from "../components/ui/styles";
import toast from "react-hot-toast";

export default function Login() {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const navigate = useNavigate();
  const { login, accessToken } = useAuth();

  const submithandler = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);

      if (!email.trim()) {
        throw new Error("Invalid email");
      }
      if (!password.trim()) {
        throw new Error("Invalid password");
      }

      const userdata = await login(email, password);
      if (userdata === "Not Verified") {
        toast.success("Verification email sent. Check your inbox (and spam folder) for verification email");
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
  return (
    <AuthShell title="Sign in">
      <form onSubmit={submithandler} className="space-y-4">
        <label className={`block space-y-1 text-sm ${text}`}>
          <span className="block">Email</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`${field} w-full`}
          />
        </label>

        <PasswordField
          label="Password"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
        />

        <button type="submit" disabled={loading} className={`${primaryButton} w-full`}>
          {loading ? "Signing in..." : "Sign in"}
        </button>
      </form>
      <p className={`text-sm ${text}`}>
        New to Sensei?{" "}
        <Link to="/signup" className={link}>
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
