import { NavLink, useNavigate } from "react-router-dom";
import { useState, type Ref } from "react";
import { useAuth } from "../context/AuthContext";
import { button, iconButton, primaryButton, sectionTitle } from "./ui/styles";
import Modal from "./ui/Modal";
import { hasUnsentWork, runningInterviews } from "../utils/saved";
import Logo, { LogoMark } from "./Logo";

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
  X,
} from "lucide-react";

// Courses are listed inside the Courses page, so this list never grows with them.
// The icons stand in for the names when the sidebar is collapsed.
const NAV_ITEMS = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/courses", label: "Courses", icon: GraduationCap },
  { to: "/mocks", label: "Mock interviews", icon: Mic },
  { to: "/backlog", label: "Backlog", icon: ListTodo },
  { to: "/reviews", label: "Reviews", icon: CalendarCheck },
  { to: "/profile", label: "Profile", icon: UserRound },
];

type SidebarProps = {
  // Shown over the page on a narrow screen, where it never collapses.
  drawer: boolean;
  closeRef: Ref<HTMLButtonElement>;
  collapsed: boolean;
  toggleCollapse: () => void;
  closeSidebar?: () => void;
};

const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent";

export default function Sidebar({
  drawer,
  closeRef,
  collapsed,
  toggleCollapse,
  closeSidebar,
}: SidebarProps) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const rail = collapsed && !drawer;

  const [asking, setAsking] = useState(false);

  const handleLogout = () => {
    // It would be lost without a word.
    if (!asking && hasUnsentWork()) {
      setAsking(true);
      return;
    }
    logout();
    navigate("/login");
  };

  const itemBase = `flex min-h-11 shrink-0 items-center gap-3 rounded-md px-2.5 text-sm ${focus} ${
    rail ? "justify-center" : ""
  }`;
  const itemInactive = "text-muted hover:bg-raised hover:text-fg";
  const itemActive = "bg-raised font-medium text-fg";

  return (
    <div
      className={`flex h-full flex-col gap-0.5 overflow-y-auto border-r border-line bg-page px-2.5 pb-[calc(18px+var(--safe-area-inset-bottom,env(safe-area-inset-bottom,0px)))] pt-[calc(14px+var(--safe-area-inset-top,env(safe-area-inset-top,0px)))] transition-[width] duration-200 ${
        rail ? "w-[72px]" : "w-[216px]"
      }`}
    >
      <div
        className={`mb-3 flex items-center gap-2 ${
          rail ? "flex-col" : "justify-between pl-2.5"
        }`}
      >
        {rail ? <LogoMark /> : <Logo />}

        {drawer ? (
          <button
            ref={closeRef}
            type="button"
            onClick={closeSidebar}
            aria-label="Close menu"
            className={iconButton}
          >
            <X size={18} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={toggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className={iconButton}
          >
            {collapsed ? (
              <ChevronRight size={16} aria-hidden="true" />
            ) : (
              <ChevronLeft size={16} aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      <nav aria-label="Main" className="flex flex-col gap-0.5">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={closeSidebar}
            title={rail ? label : undefined}
            aria-label={label}
            className={({ isActive }) =>
              `${itemBase} ${isActive ? itemActive : itemInactive}`
            }
          >
            {rail ? (
              <Icon size={18} className="shrink-0" aria-hidden="true" />
            ) : (
              label
            )}
          </NavLink>
        ))}
      </nav>

      <button
        type="button"
        onClick={handleLogout}
        aria-label="Log out"
        title={rail ? "Log out" : undefined}
        className={`mt-5 ${itemBase} ${itemInactive}`}
      >
        {rail ? (
          <LogOut size={18} className="shrink-0" aria-hidden="true" />
        ) : (
          "Log out"
        )}
      </button>

      <Modal label="Log out" open={asking} onClose={() => setAsking(false)}>
        <div className="space-y-4">
          <h2 className={`pr-12 ${sectionTitle}`}>Log out?</h2>
          {asking && runningInterviews().length > 0 && (
            <p>You have a coding interview in progress. Logging out ends it.</p>
          )}
          <p>
            Code and answers you have not submitted are kept only in this
            browser, and logging out removes them. Everything you submitted
            stays in your account.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={primaryButton} onClick={handleLogout}>
              Log out and remove them
            </button>
            <button type="button" className={button} onClick={() => setAsking(false)}>
              Stay logged in
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
