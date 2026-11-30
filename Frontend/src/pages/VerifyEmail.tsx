import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Link, useNavigate } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import { link, text } from "../components/ui/styles";
import { useAuth } from "../context/AuthContext";

export default function VerifyEmail() {
  const [searchpaams] = useSearchParams();
  const token = searchpaams.get("token");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const { verify,accessToken } = useAuth();
  const navigate = useNavigate();
  const hasVerified = useRef(false);
  useEffect(() => {
    const verifyEmail = async () => {
      try {
        setLoading(true);
        setError(null);
        if (!token) {
          throw new Error("Invalid verification link ");
        }
        if (hasVerified.current) return;

        hasVerified.current = true;
        await verify(token);
        setSuccess("Verified successfully");
      } catch (error) {
        const errormsg =
          error instanceof Error ? error.message : String(error);
        setError(errormsg);
      } finally {
        setLoading(false);
      }
    };
    verifyEmail();
    // A verification link is used once, so only the token triggers this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);
 

  useEffect(() => {
    if (accessToken) {
      navigate("/dashboard");
    }
  }, [accessToken, navigate]);

  return (
    <AuthShell title="Verify your email">
      <div className={`space-y-3 ${text}`} aria-live="polite">
        {loading && <p>Checking your link...</p>}
        {success && <p>{success}</p>}
        {error && (
          <>
            <p role="alert">{error}</p>
            <Link to="/login" className={link}>
              Go to sign in
            </Link>
          </>
        )}
      </div>
    </AuthShell>
  );
}
