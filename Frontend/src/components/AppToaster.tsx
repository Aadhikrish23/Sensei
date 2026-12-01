import { useSyncExternalStore } from "react";
import { Toaster } from "react-hot-toast";
import { colors } from "../theme/colors";

// At the top of a desktop window a message would cover tabs and header actions,
// so there it sits in the bottom corner. A phone keeps it at the top, clear of
// the keyboard.
const wide = () => matchMedia("(min-width: 768px)");
const subscribe = (change: () => void) => {
  const query = wide();
  query.addEventListener("change", change);
  return () => query.removeEventListener("change", change);
};

export default function AppToaster() {
  const desktop = useSyncExternalStore(subscribe, () => wide().matches);

  return (
    <Toaster
      position={desktop ? "bottom-right" : "top-center"}
      // Clear of the status bar and, in the corner, the navigation bar.
      containerStyle={{
        top: "calc(16px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))",
        bottom:
          "calc(16px + var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px)))",
        right:
          "calc(16px + var(--safe-area-inset-right, env(safe-area-inset-right, 0px)))",
      }}
      toastOptions={{
        style: {
          background: colors.raised,
          color: colors.fg,
          border: `1px solid ${colors.control}`,
          borderRadius: 10,
          boxShadow: "none",
        },
        success: {
          iconTheme: {
            primary: colors.accent.DEFAULT,
            secondary: colors["on-accent"],
          },
        },
        error: {
          iconTheme: { primary: colors.danger, secondary: colors.page },
        },
        loading: {
          iconTheme: {
            primary: colors.accent.DEFAULT,
            secondary: colors.control,
          },
        },
      }}
    />
  );
}
