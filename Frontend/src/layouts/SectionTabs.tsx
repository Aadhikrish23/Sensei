import { NavLink, Outlet } from "react-router-dom";
import { tab as tabStyle, tabList } from "../components/ui/styles";

type Tab = { to: string; label: string; end?: boolean };

// A section of the sidebar that holds more than one page.
export default function SectionTabs({
  label,
  tabs,
}: {
  label: string;
  tabs: Tab[];
}) {
  // As wide as the pages under it.
  return (
    <div className="max-w-3xl space-y-6">
      <nav aria-label={label} className={tabList}>
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) => tabStyle(isActive)}
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>

      <Outlet />
    </div>
  );
}
