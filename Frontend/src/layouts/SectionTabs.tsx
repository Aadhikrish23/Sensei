import { NavLink, Outlet } from "react-router-dom";

type Tab = { to: string; label: string; end?: boolean };

// A section of the sidebar that holds more than one page.
export default function SectionTabs({
  label,
  tabs,
}: {
  label: string;
  tabs: Tab[];
}) {
  return (
    <div className="space-y-8">
      <nav
        aria-label={label}
        className="flex gap-6 overflow-x-auto overflow-y-hidden border-b border-samurai-border dark:border-ninja-border"
      >
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              `-mb-px whitespace-nowrap border-b-2 px-1 pb-3 font-medium transition ${
                isActive
                  ? "border-samurai-primary text-samurai-text dark:border-ninja-accent dark:text-ninja-text"
                  : "border-transparent text-samurai-muted hover:text-samurai-text dark:text-ninja-muted dark:hover:text-ninja-text"
              }`
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>

      <Outlet />
    </div>
  );
}
