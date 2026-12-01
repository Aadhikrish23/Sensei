import type { ReactNode } from "react";

// The width and side margins of a screen that has a header bar.
export const screenWidth = "mx-auto max-w-[1180px] px-4 md:px-7";

// The bar across the top of a screen: its name, and what matters about it now.
// The line spans the window; the words line up with the content below.
export default function PageHeader({
  title,
  children,
}: {
  title: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="border-b">
      <div
        className={`flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-1.5 ${screenWidth}`}
      >
        <h1 className="min-w-0 break-words text-[15px] font-semibold">
          {title}
        </h1>
        {children}
      </div>
    </header>
  );
}
