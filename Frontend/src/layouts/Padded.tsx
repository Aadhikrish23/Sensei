import { Outlet } from "react-router-dom";

// The margin around a screen that has no header bar of its own.
export default function Padded() {
  return (
    <div className="mx-auto max-w-7xl p-4 md:p-6 lg:p-7">
      <Outlet />
    </div>
  );
}
