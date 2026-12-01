import { useId, type ReactNode } from "react";
import { sectionTitle } from "./styles";

// A list in a bordered box. On a phone each row stacks: the name on its own
// line, the details under it, then the actions. The roles keep it a table once
// it stops being laid out as one.

const base = "px-3 py-3 sm:px-[18px] max-sm:p-0";
const detail = `${base} max-sm:text-muted`;
const KINDS = {
  // The row's name.
  main: `${base} max-sm:w-full`,
  // The first detail under it.
  detail,
  // A later one, after a dot.
  next: detail,
  // Something that needs a line to itself.
  line: `${base} max-sm:w-full max-sm:text-muted`,
  actions: `${base} max-sm:mt-2 max-sm:w-full`,
};

export function Cell({
  kind = "next",
  className = "",
  children,
}: {
  kind?: keyof typeof KINDS;
  className?: string;
  children?: ReactNode;
}) {
  const blank =
    children === undefined ||
    children === null ||
    children === false ||
    children === "";

  return (
    <td
      role="cell"
      className={`${KINDS[kind]} ${blank && kind === "next" ? "max-sm:hidden" : ""} ${className}`}
    >
      {kind === "next" && !blank && (
        <span aria-hidden="true" className="mr-2 sm:hidden">
          ·
        </span>
      )}
      {kind === "actions" ? (
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          {children}
        </div>
      ) : (
        children
      )}
    </td>
  );
}

export function Row({
  pressable,
  children,
}: {
  // On a phone the whole row is the name's link.
  pressable?: boolean;
  children: ReactNode;
}) {
  return (
    <tr
      role="row"
      className={`border-t first:max-sm:border-t-0 max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:gap-x-2 max-sm:px-3 max-sm:py-3 ${
        pressable ? "max-sm:relative max-sm:hover:bg-raised" : ""
      }`}
    >
      {children}
    </tr>
  );
}

type Column = string | { label: string; className?: string; hidden?: boolean };

export default function Table({
  title,
  action,
  columns,
  empty,
  footer,
  children,
}: {
  title: ReactNode;
  action?: ReactNode;
  columns: Column[];
  // Shown instead of the table when there is nothing to list.
  empty?: ReactNode;
  footer?: ReactNode;
  children?: ReactNode;
}) {
  const id = useId();

  return (
    <section
      aria-labelledby={id}
      className="min-w-0 overflow-x-auto rounded-xl border"
    >
      <div className="flex min-h-[52px] flex-wrap items-center justify-between gap-3 border-b px-3 py-2.5 sm:px-[18px]">
        <h2 id={id} className={sectionTitle}>
          {title}
        </h2>
        {action}
      </div>

      {empty ? (
        <div className="px-3 sm:px-[18px]">{empty}</div>
      ) : (
        <table
          role="table"
          aria-labelledby={id}
          className="w-full border-collapse text-left max-sm:block"
        >
          <thead role="rowgroup" className="max-sm:sr-only">
            <tr role="row" className="text-muted">
              {columns.map((column) => {
                const { label, className, hidden } =
                  typeof column === "string"
                    ? { label: column, className: "", hidden: false }
                    : column;
                return (
                  <th
                    key={label}
                    role="columnheader"
                    scope="col"
                    className={`px-3 py-2.5 font-normal sm:px-[18px] ${className ?? ""}`}
                  >
                    {hidden ? <span className="sr-only">{label}</span> : label}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody role="rowgroup" className="max-sm:block">
            {children}
          </tbody>
        </table>
      )}

      {footer && <div className="border-t px-3 py-2 sm:px-[18px]">{footer}</div>}
    </section>
  );
}
