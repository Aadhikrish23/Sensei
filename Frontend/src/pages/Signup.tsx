import React, { useEffect, useState } from "react";
import auth from "../api/auth.api";
import { Link, useNavigate } from "react-router-dom";
import AuthShell, { PasswordField } from "../components/AuthShell";
import { field, link, primaryButton, text } from "../components/ui/styles";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

function Signup() {
  const [email, setEmail] = useState<string>("");
  const [password, setPassword] = useState<string>("");
  const [confirmpassword, setConfirmPassword] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const {accessToken} = useAuth();
  const navigate = useNavigate();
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
      if (!confirmpassword.trim()) {
        throw new Error("Confirm password is required");
      }
      if (password !== confirmpassword) {
        throw new Error("Passwords do not match");
      }

      await auth.userSignup(email, password);
       toast.success("Verification email sent. Check your inbox (and spam folder) for verification email");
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

  return (
    <AuthShell title="Create your account">
      <form onSubmit={submithandler} className="space-y-4">
        <label className={`block space-y-1 text-sm ${text}`}>
          <span className="block">Email</span>
          <input
            type="email"
            id="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={`${field} w-full`}
          />
        </label>

        <PasswordField
          label="Password"
          autoComplete="new-password"
          value={password}
          onChange={setPassword}
        />
        <PasswordField
          label="Confirm password"
          autoComplete="new-password"
          value={confirmpassword}
          onChange={setConfirmPassword}
        />

        <button type="submit" disabled={loading} className={`${primaryButton} w-full`}>
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>
      <p className={`text-sm ${text}`}>
        Already have an account?{" "}
        <Link to="/login" className={link}>
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}

export default Signup;
