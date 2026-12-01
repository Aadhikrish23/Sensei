import { useId, useState, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import Logo from "./Logo";
import { field, panel, pageTitle, text, iconButton } from "./ui/styles";

// The frame around signing in and signing up.
export default function AuthShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-page p-4">
      <main className="w-full max-w-sm space-y-6">
        <p>
          <Logo size={32} />
        </p>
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
          className={`${iconButton} absolute inset-y-0 right-0 focus-visible:!-outline-offset-2`}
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
