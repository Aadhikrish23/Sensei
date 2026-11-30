import { Link } from "react-router-dom";
import { link, muted, pageTitle } from "../components/ui/styles";

export default function NotFound() {
  return (
    <div className="space-y-3">
      <h1 className={pageTitle}>Page not found</h1>
      <p className={muted}>There is nothing at this address.</p>
      <Link to="/dashboard" className={link}>
        Go to the dashboard
      </Link>
    </div>
  );
}
