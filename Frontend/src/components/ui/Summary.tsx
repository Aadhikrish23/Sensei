import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { summary } from "./styles";

// The one look for something that opens in place. index.css turns the chevron.
export default function Summary({ children }: { children: ReactNode }) {
  return (
    <summary className={summary}>
      <ChevronRight size={16} aria-hidden="true" className="shrink-0" />
      {children}
    </summary>
  );
}
