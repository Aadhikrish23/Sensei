import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import ThemeToggle from "./ThemeToggle";

import {
  LayoutDashboard,
  GraduationCap,
  Mic,
  ListTodo,
  CalendarCheck,
  UserRound,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

// Courses are listed inside the Courses page, so this list never grows with them.
const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/courses", label: "Courses", icon: GraduationCap },
  { to: "/mocks", label: "Mock Interviews", icon: Mic },
  { to: "/backlog", label: "Backlog", icon: ListTodo },
  { to: "/reviews", label: "Reviews", icon: CalendarCheck },
  { to: "/profile", label: "Profile", icon: UserRound },
];

type SidebarProps = {
  collapsed: boolean;
  toggleCollapse: () => void;
  closeSidebar?: () => void;
};

export default function Sidebar({
  collapsed,
  toggleCollapse,
  closeSidebar,
}: SidebarProps) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const itemBase =
    "flex items-center gap-3 px-3 py-2 rounded-md transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-samurai-primary dark:focus-visible:outline-ninja-accent";
  const itemInactive =
    "text-samurai-text dark:text-ninja-text hover:bg-samurai-border/60 dark:hover:bg-ninja-border";
  const itemActive = "bg-samurai-primary text-white dark:bg-ninja-primary";

  return (
    <div
      className={`h-screen ${
        collapsed ? "w-[72px]" : "w-[240px]"
      } bg-samurai-card dark:bg-ninja-card border-r border-samurai-border dark:border-ninja-border p-3 flex flex-col transition-all duration-300 overflow-y-auto`}
    >
      <div className="flex items-center justify-between mb-6 min-h-9">
        {!collapsed && (
          <div className="flex items-center gap-2 px-2">
            <span className="text-xl font-bold text-samurai-text dark:text-ninja-text">
              Sensei
            </span>
            <ThemeToggle />
          </div>
        )}

        <button
          onClick={toggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="p-2 mx-auto mr-0 rounded hover:bg-samurai-border dark:hover:bg-ninja-border text-samurai-text dark:text-ninja-text"
        >
          {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      <nav aria-label="Main" className="flex flex-col gap-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={closeSidebar}
            title={collapsed ? label : undefined}
            aria-label={label}
            className={({ isActive }) =>
              `${itemBase} ${isActive ? itemActive : itemInactive}`
            }
          >
            <Icon size={18} className="shrink-0" />
            {!collapsed && label}
          </NavLink>
        ))}
      </nav>

      <button
        onClick={handleLogout}
        aria-label="Log out"
        title={collapsed ? "Log out" : undefined}
        className={`mt-auto ${itemBase} ${itemInactive}`}
      >
        <LogOut size={18} className="shrink-0" />
        {!collapsed && "Log out"}
      </button>
    </div>
  );
}
