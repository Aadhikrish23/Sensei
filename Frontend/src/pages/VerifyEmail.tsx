import { isAxiosError } from "axios";
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import { primaryLink, text } from "../components/ui/styles";
import { useAuth } from "../context/AuthContext";

const MESSAGES = {
  checking: "Checking your link...",
  verified: "Your email is verified.",
  // Signing in to an unverified account sends a new link.
  failed:
    "This link is invalid or has expired. Sign in to get a new one.",
  unreachable: "We couldn't reach the server. Open the link again.",
  limited:
    "Too many requests just now. Wait a few minutes, then open the link again.",
};

// Being turned away for now, no answer, or the server itself failing say
// nothing about the link.
const failure = (error: unknown) => {
  if (!isAxiosError(error)) return "failed";
  const code = error.response?.status;
  if (code === 429) return "limited";
  return !code || code >= 500 ? "unreachable" : "failed";
};

export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [status, setStatus] = useState<keyof typeof MESSAGES>(
    token ? "checking" : "failed",
  );
  const { verify, accessToken } = useAuth();
  const navigate = useNavigate();
  const asked = useRef(false);

  // A verification link is used once.
  useEffect(() => {
    if (!token || asked.current) return;
    asked.current = true;
    verify(token)
      .then(() => setStatus("verified"))
      .catch((error) => setStatus(failure(error)));
  }, [token, verify]);

  // Someone already signed in has no use for a link that did not work.
  useEffect(() => {
    if (accessToken && status !== "checking" && status !== "verified") {
      navigate("/dashboard", { replace: true });
    }
  }, [accessToken, status, navigate]);

  return (
    <AuthShell title="Verify your email">
      <p className={text} aria-live="polite">
        {MESSAGES[status]}
      </p>
      {status !== "checking" && (
        // Verifying signs the person in, so there is no signing in left to do.
        <Link
          to={status === "verified" ? "/dashboard" : "/login"}
          className={`${primaryLink} mt-2 w-full`}
        >
          {status === "verified" ? "Go to dashboard" : "Go to sign in"}
        </Link>
      )}
    </AuthShell>
  );
}
