// Hina's sidebar lists apps, not the pages inside one, so Sensei brings its own.
import { NavLink, Outlet } from "react-router-dom";
import { headerTabs, tab } from "../components/ui/styles";

export default function HinaLayout({ nav }: { nav: { label: string; path: string }[] }) {
  return (
    <>
      <nav aria-label="Sensei" className={`${headerTabs} flex-wrap px-4 pt-2`}>
        {nav.map(({ label, path }) => (
          <NavLink key={path} to={path} className={({ isActive }) => tab(isActive)}>
            {label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </>
  );
}
