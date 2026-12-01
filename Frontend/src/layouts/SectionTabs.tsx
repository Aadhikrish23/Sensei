import { NavLink, Outlet } from "react-router-dom";
import PageHeader from "../components/PageHeader";
import { headerTabs, tab as tabStyle } from "../components/ui/styles";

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
    <>
      <PageHeader
        title={label}
        tabs={
          <nav aria-label={label} className={headerTabs}>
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
        }
      />

      <Outlet />
    </>
  );
}
