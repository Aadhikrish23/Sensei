import { Toaster } from "react-hot-toast";
import { colors } from "../theme/colors";

export default function AppToaster() {
  return (
    <Toaster
      position="top-center"
      // Below a phone's status bar.
      containerStyle={{
        top: "calc(16px + var(--safe-area-inset-top, env(safe-area-inset-top, 0px)))",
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
