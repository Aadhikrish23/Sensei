import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import { useState } from "react";
import { Menu } from "lucide-react";
import { button, divider, text } from "../components/ui/styles";

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex min-h-screen bg-samurai-bg dark:bg-ninja-bg">
      <div
        className={`fixed inset-y-0 left-0 z-40 transform ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        } transition-transform duration-200 lg:translate-x-0`}
      >
        <Sidebar
          collapsed={collapsed}
          toggleCollapse={() => setCollapsed(!collapsed)}
          closeSidebar={() => setSidebarOpen(false)}
        />
      </div>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* min-w-0 lets wide content scroll inside itself, not the page. */}
      <div
        className={`min-w-0 flex-1 transition-[margin] duration-200 ${
          collapsed ? "lg:ml-[72px]" : "lg:ml-[240px]"
        }`}
      >
        <header
          className={`sticky top-0 z-20 flex items-center gap-3 border-b bg-samurai-bg px-4 py-2 lg:hidden dark:bg-ninja-bg ${divider}`}
        >
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            aria-expanded={sidebarOpen}
            className={`${button} !px-2`}
          >
            <Menu size={20} aria-hidden="true" />
          </button>
          <span className={`text-lg font-bold ${text}`}>Sensei</span>
        </header>

        <main className="mx-auto max-w-7xl p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
