import type { ReactNode } from "react";
import { Link } from "react-router-dom";

// The width and side margins of every screen.
export const screenWidth = "mx-auto max-w-[1180px] px-4 md:px-7";
// What goes under the header bar.
export const pageBody = `flex flex-col gap-6 py-4 md:py-7 ${screenWidth}`;

// The bar across the top of a screen: its name, and what matters about it now.
// The line spans the window; the words line up with the content below.
export default function PageHeader({
  title,
  back,
  tabs,
  children,
}: {
  title: ReactNode;
  // The list this screen was opened from.
  back?: { to: string; label: string };
  // Views of one section; the chosen one's underline sits on the bar's line.
  tabs?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="border-b">
      <div
        className={`flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 ${
          tabs ? "" : "py-1.5"
        } ${screenWidth}`}
      >
        <div
          className={`flex min-w-0 flex-wrap items-center gap-x-8 ${tabs ? "self-stretch" : ""}`}
        >
          <div
            className={`flex min-w-0 flex-wrap items-center gap-x-2 ${
              tabs ? "min-h-11 self-stretch" : ""
            }`}
          >
            {back && (
              <>
                <Link
                  to={back.to}
                  className="inline-flex min-w-0 items-center text-muted [overflow-wrap:anywhere] underline-offset-4 hover:text-fg hover:underline [@media(pointer:coarse)]:min-h-11"
                >
                  {back.label}
                </Link>
                <span aria-hidden="true" className="text-muted">
                  /
                </span>
              </>
            )}
            <h1 className="min-w-0 [overflow-wrap:anywhere] text-[15px] font-semibold">
              {title}
            </h1>
          </div>
          {/* As tall as the bar, so the words sit level with the title and the
              underline on the bar's line. */}
          {tabs && (
            <div className="-mb-px flex max-w-full self-stretch [&_a]:py-0 [&_button]:py-0">
              {tabs}
            </div>
          )}
        </div>
        {children}
      </div>
    </header>
  );
}
