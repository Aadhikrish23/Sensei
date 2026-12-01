import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { useEffect, useRef, useState } from "react";
import { Menu } from "lucide-react";
import Logo from "../components/Logo";
import { divider, iconButton } from "../components/ui/styles";

// Tailwind's "lg": from here the sidebar is always shown.
const DESKTOP = "(min-width: 1024px)";

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [desktop, setDesktop] = useState(() => matchMedia(DESKTOP).matches);
  // Below that width the sidebar is a drawer over the page.
  const drawerOpen = sidebarOpen && !desktop;
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    const query = matchMedia(DESKTOP);
    const change = () => {
      setDesktop(query.matches);
      setSidebarOpen(false);
    };
    query.addEventListener("change", change);
    return () => query.removeEventListener("change", change);
  }, []);

  // Focus follows the drawer in and back out, and Escape closes it.
  useEffect(() => {
    if (!drawerOpen) {
      if (wasOpen.current) menuButton.current?.focus();
      wasOpen.current = false;
      return;
    }
    wasOpen.current = true;
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  return (
    <div className="flex min-h-screen bg-page">
      {/* A closed drawer is invisible, so it can't be tabbed to. Visibility
          waits for the slide only on the way out. */}
      <div
        className={`fixed inset-y-0 left-0 z-40 transform duration-200 lg:translate-x-0 ${
          sidebarOpen
            ? "translate-x-0 transition-transform"
            : "-translate-x-full transition-[transform,visibility] max-lg:invisible"
        }`}
      >
        <Sidebar
          drawer={!desktop}
          closeRef={closeButton}
          collapsed={collapsed}
          toggleCollapse={() => setCollapsed(!collapsed)}
          closeSidebar={() => setSidebarOpen(false)}
        />
      </div>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/70 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* min-w-0 lets wide content scroll inside itself, not the page. */}
      <div
        inert={drawerOpen}
        className={`min-w-0 flex-1 transition-[margin] duration-200 ${
          collapsed ? "lg:ml-[72px]" : "lg:ml-[216px]"
        }`}
      >
        {/* Reaches under a phone's status bar, so nothing shows through there
            once the page has scrolled. */}
        <header
          className={`sticky top-0 z-20 mt-[calc(-1*var(--safe-area-inset-top,env(safe-area-inset-top,0px)))] flex items-center gap-3 border-b bg-page px-4 pb-2 pt-[calc(0.5rem+var(--safe-area-inset-top,env(safe-area-inset-top,0px)))] lg:hidden ${divider}`}
        >
          <button
            ref={menuButton}
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            aria-expanded={drawerOpen}
            className={`${iconButton} -ml-2`}
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <Logo size={24} />
        </header>

        {/* Screens set their own margins, so a header bar can reach the edges. */}
        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
