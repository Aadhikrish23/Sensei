import { useId, useState, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import { field, panel, pageTitle, text } from "./ui/styles";

// The frame around signing in and signing up.
export default function AuthShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-samurai-bg p-4 dark:bg-ninja-bg">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <main className="w-full max-w-sm space-y-6">
        <p className={`text-lg font-bold ${text}`}>Sensei</p>
        <div className={`space-y-5 ${panel}`}>
          <h1 className={pageTitle}>{title}</h1>
          {children}
        </div>
      </main>
    </div>
  );
}

export function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
}) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const toggle = shown ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`;

  return (
    <div className="space-y-1">
      <label htmlFor={id} className={`block text-sm ${text}`}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={shown ? "text" : "password"}
          autoComplete={autoComplete}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className={`${field} w-full pr-12`}
        />
        <button
          type="button"
          onClick={() => setShown(!shown)}
          aria-label={toggle}
          title={toggle}
          className={`absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg ${text}`}
        >
          {shown ? (
            <EyeOff size={18} aria-hidden="true" />
          ) : (
            <Eye size={18} aria-hidden="true" />
          )}
        </button>
      </div>
    </div>
  );
}
