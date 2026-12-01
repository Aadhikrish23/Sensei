import { Link } from "react-router-dom";
import PageHeader, { pageBody } from "../components/PageHeader";
import { card, primaryLink, text } from "../components/ui/styles";

export default function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" />
      <div className={pageBody}>
        <div className={`max-w-xl space-y-3 ${card}`}>
          <p className={text}>There is nothing at this address.</p>
          <Link to="/dashboard" className={primaryLink}>
            Go to dashboard
          </Link>
        </div>
      </div>
    </>
  );
}
