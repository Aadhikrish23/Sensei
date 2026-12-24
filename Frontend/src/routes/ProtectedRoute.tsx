import { type ReactNode } from "react";
import { useAuth } from "../context/AuthContext";
import { Link, Navigate } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import LoadError from "../components/ui/LoadError";
import { buttonLink } from "../components/ui/styles";

export default function ProtectedRoute({children}:{ children: ReactNode }) {
  const { user } = useAuth();
const { hasAttemptedRefresh, unconfirmed, refresh } = useAuth();

if (!hasAttemptedRefresh) {
  return <div>Loading...</div>;
}

if (!user && unconfirmed) {
  return (
    <AuthShell title="Sensei is not answering just now">
      <LoadError
        message="You have not been signed out, and work saved in this browser is kept. Wait a few minutes, then try again."
        retry={refresh}
      >
        <Link to="/login" className={buttonLink}>
          Sign in again
        </Link>
      </LoadError>
    </AuthShell>
  );
}

if (!user) {
  return <Navigate to="/login" replace />;
}

return children; 
}
