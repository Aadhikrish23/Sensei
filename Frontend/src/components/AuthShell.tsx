import { useId, useState, type ReactNode } from "react";
import { Eye, EyeOff } from "lucide-react";
import Logo from "./Logo";
import ScoreRow from "./ui/ScoreRow";
import { field, iconButton, muted, text } from "./ui/styles";

// Made up, and said to be: what a scored answer looks like.
const EXAMPLE = [
  { label: "Technical", score: 7.0 },
  { label: "Depth", score: 6.5 },
  { label: "Communication", score: 8.1 },
  { label: "Relevance", score: 7.2 },
];

// The frame around signing in, signing up and verifying an email address: the
// form on one side, what Sensei does on the other (below it on a phone).
export default function AuthShell({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-wrap bg-page">
      <main className="flex flex-[1_1_440px] flex-col justify-between gap-12 px-[clamp(20px,5vw,72px)] py-8">
        <p>
          <Logo size={32} />
        </p>

        <div className="mx-auto flex w-full max-w-[360px] flex-col gap-4">
          <h1 className={`mb-2 text-[28px] font-semibold tracking-tight ${text}`}>
            {title}
          </h1>
          {children}
        </div>

        <p className={muted}>
          Practise interviews, code and languages in one place.
        </p>
      </main>

      <section
        aria-label="What Sensei does"
        className="flex flex-[1_1_520px] flex-col justify-center gap-7 border-t bg-surface/70 px-[clamp(20px,4vw,64px)] py-14 min-[960px]:border-l min-[960px]:border-t-0"
      >
        <h2 className="max-w-[520px] text-[clamp(30px,3.4vw,44px)] font-semibold leading-[1.15] tracking-tight">
          Answer out loud. See where you stand.
        </h2>
        <div className="max-w-[540px] rounded-xl border bg-page">
          <p className="border-b p-5 text-[17px]">
            Tell me about a time you disagreed with a teammate on a technical
            decision.
          </p>
          <div className="space-y-2.5 p-5">
            <ul className="space-y-2.5">
              {EXAMPLE.map((row) => (
                <ScoreRow key={row.label} {...row} />
              ))}
            </ul>
            <p className={`pt-2 ${muted}`}>
              Example scores. An AI scores each answer.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

// What is wrong with the field above, tied to it by id.
export function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} className="text-sm text-danger">
      {message}
    </p>
  ) : null;
}

export function PasswordField({
  label,
  value,
  onChange,
  autoComplete,
  error,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  error?: string;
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
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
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
      <FieldError id={`${id}-error`} message={error} />
    </div>
  );
}
