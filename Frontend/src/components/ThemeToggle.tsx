import { Moon, Sun } from "lucide-react";
import { useTheme } from "../hooks/useTheme";
import { button } from "./ui/styles";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const label =
    theme === "samurai" ? "Switch to dark mode" : "Switch to light mode";

  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={toggleTheme}
      className={`${button} !px-2`}
    >
      {theme === "samurai" ? (
        <Moon size={18} aria-hidden="true" />
      ) : (
        <Sun size={18} aria-hidden="true" />
      )}
    </button>
  );
}
