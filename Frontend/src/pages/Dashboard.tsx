import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import interviewApi from "../api/interview.api";
import reviewApi, { type Overview } from "../api/review.api";
import {
  divider,
  link,
  muted,
  primaryButton,
  text,
  pageTitle,
  sectionTitle,
} from "../components/ui/styles";
import type { InterviewSession } from "../types/interview.types";

const SHORTCUTS = [
  { to: "/courses", label: "Courses" },
  { to: "/mocks", label: "Mock interview" },
  { to: "/mocks/coding", label: "Coding practice" },
  { to: "/reviews", label: "Reviews" },
  { to: "/profile", label: "Resume and jobs" },
];

const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

export default function Dashboard() {
  const [sessions, setSessions] = useState<InterviewSession[] | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [failed, setFailed] = useState(false);

  // Each part shows as soon as it can, whatever happens to the other.
  useEffect(() => {
    interviewApi
      .getSessions()
      .then(setSessions)
      .catch(() => setFailed(true));
    reviewApi
      .overview()
      .then(setOverview)
      .catch(() => setFailed(true));
  }, []);

  const unfinished = sessions?.find((s) => !s.completed);
  const week = overview?.week;

  return (
    <div className="max-w-3xl space-y-10">
      <div className="space-y-2">
        <h1 className={pageTitle}>Dashboard</h1>
        {overview && week && (
          <p className={muted}>
            {overview.streak > 0
              ? `${overview.streak}-day streak.`
              : "No streak yet. One finished item starts it."}{" "}
            This week: {plural(week.itemsCompleted, "course item")},{" "}
            {plural(week.problemsSolved, "problem")},{" "}
            {plural(week.mocksTaken, "mock")}.
          </p>
        )}
      </div>

      {failed && (
        <p role="alert" className={text}>
          Some of your dashboard didn't load. Reload the page to try again.
        </p>
      )}

      {!overview && !failed && (
        <p role="status" className={muted}>
          Loading...
        </p>
      )}

      {unfinished && (
        <section className="space-y-3">
          <p className={`text-lg ${text}`}>You have an interview in progress.</p>
          <Link
            to={`/interview/${unfinished.id}`}
            className={`inline-flex items-center hover:border-accent-hover hover:bg-accent-hover ${primaryButton}`}
          >
            Resume interview
          </Link>
        </section>
      )}

      {overview && (
        <section>
          <h2 className={sectionTitle}>Today's plan</h2>
          {overview.plan.length ? (
            <ol className={`divide-y ${divider}`}>
              {overview.plan.map((step, i) => (
                <li key={i} className={`py-3 ${divider}`}>
                  <Link
                    to={step.to}
                    className={`break-words font-medium underline-offset-4 hover:underline ${text}`}
                  >
                    {step.text}
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className={`mt-2 ${text}`}>
              Nothing is waiting. Start a course or take a mock interview.
            </p>
          )}
        </section>
      )}

      <nav aria-label="Shortcuts" className="flex flex-wrap gap-x-6 gap-y-2">
        {SHORTCUTS.map((shortcut) => (
          <Link key={shortcut.to} to={shortcut.to} className={link}>
            {shortcut.label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
