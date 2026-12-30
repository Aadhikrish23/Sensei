import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import interviewApi from "../api/interview.api";
import reviewApi, {
  type JobPath,
  type Overview,
  type PlanStep,
} from "../api/review.api";
import PageHeader, { screenWidth } from "../components/PageHeader";
import ProgressBar from "../components/ui/ProgressBar";
import ScoreRow, { WeakMark } from "../components/ui/ScoreRow";
import Skeleton from "../components/ui/Skeleton";
import {
  button,
  buttonLink,
  itemLink,
  link,
  muted,
  primaryLink,
  sectionTitle,
  text,
} from "../components/ui/styles";
import type { AnswerRecord, InterviewSession } from "../types/interview.types";
import { interviewName } from "../utils/interviewName";
import { runningInterviews } from "../utils/saved";
import { soFar } from "../utils/score";

const MAX_TOPICS = 6;
// A link on its own, tall enough for a finger.
const standalone = `${link} inline-flex items-center [@media(pointer:coarse)]:min-h-11`;

const plural = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`;

const TYPES: Record<PlanStep["kind"], string> = {
  cards: "Cards",
  revisit: "Coding",
  revise: "Revision",
  backlog: "Backlog",
  course: "Course",
  mock: "Mock",
};

const REASONS: Record<PlanStep["reason"], string> = {
  cards_due: "Due now",
  revisit_due: "Due for revisit",
  practice_missed: "Missed or needed help",
  mock_low_score: "Low score in a mock",
  revise_due: "Due for revision",
  course_next: "Next in course",
  weak_topic: "Weakest topic",
};

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex-[1_1_300px] space-y-3 rounded-xl border p-[18px]">
      <h2 className={sectionTitle}>{title}</h2>
      {children}
    </section>
  );
}

// How the revision went. Above the row's link, which covers it on a phone.
function Revised({ itemId, title, done }: { itemId: string; title: string; done: () => void }) {
  const [sending, setSending] = useState(false);
  const mark = (result: "got" | "again") => {
    setSending(true);
    reviewApi
      .revised(itemId, result)
      .then(done)
      .catch(() => setSending(false));
  };

  return (
    <div className="relative z-10 flex gap-2 pb-3 max-sm:pt-2 max-sm:pb-0">
      {(["got", "again"] as const).map((result) => (
        <button key={result} type="button" className={button} disabled={sending} onClick={() => mark(result)}>
          {result === "got" ? "Got it" : "Again"}
          <span className="sr-only">: {title}</span>
        </button>
      ))}
    </div>
  );
}

// What stands in for a block that has nothing to show yet, or could not load.
function Pending({ failed, label }: { failed: boolean; label: string }) {
  return failed ? (
    <p role="alert" className={muted}>
      Your {label} didn't load.
    </p>
  ) : (
    <Skeleton label={`Loading your ${label}`} />
  );
}

// A timed coding interview runs in this browser: its clock and code are here.
function RunningCoding({ run }: { run: ReturnType<typeof runningInterviews>[number] }) {
  const [openedAt] = useState(Date.now);
  const left = run.minutes
    ? Math.ceil((run.startedAt + run.minutes * 60000 - openedAt) / 60000)
    : null;
  const timeUp = left !== null && left <= 0;

  return (
    <section className="flex flex-wrap items-center justify-between gap-5 rounded-xl border bg-surface px-5 py-5 sm:px-6">
      <div className="min-w-0">
        <h2 className="break-words text-[22px] font-semibold leading-tight tracking-tight">
          {run.title ?? (run.kind === "react" ? "React interview" : "Coding interview")},{" "}
          {timeUp ? "time is up" : "in progress"}
        </h2>
        <p className={`mt-1 ${muted}`}>
          Timed {run.kind === "react" ? "React" : "coding"} interview.{" "}
          {timeUp
            ? "Opening it hands in the code you have."
            : left !== null &&
              `${plural(left, "minute")} left of ${run.minutes}.`}
        </p>
      </div>
      <Link
        to={`/${run.kind === "react" ? "frontend" : "coding"}/${run.id}`}
        className={primaryLink}
      >
        {timeUp ? "Finish interview" : "Resume"}
      </Link>
    </section>
  );
}

// The suggested order, and how far along it is.
function Path({ path }: { path: JobPath }) {
  const next = path.steps.find((s) => !s.finished)?.step;
  const weekly = (count: number) =>
    count ? `${count} in the last 7 days` : "None in the last 7 days";
  const row = "flex flex-wrap items-center justify-between gap-x-5 gap-y-2 py-3";

  return (
    <section
      aria-labelledby="job-path"
      className="rounded-xl border p-[18px]"
    >
      <h2 id="job-path" className={sectionTitle}>
        Preparing for a job
      </h2>
      <p className={muted}>
        One step at a time, with a timed coding problem and a mock interview
        every week or so. Add SQL, React or System design when the job asks for it.
      </p>
      <ol className="mt-2 divide-y">
        {path.steps.map(({ step, course, done, total, finished }, i) => {
          const name =
            step === "language" ? "Learn Python or JavaScript" : "DSA for coding rounds";
          return (
            <li key={step} className={row}>
              <div className="min-w-0 flex-[1_1_260px]">
                <p className="font-medium">
                  {i + 1}. {name}
                  {step === next && (
                    <span className="ml-2 text-sm text-accent">Next</span>
                  )}
                </p>
                {course ? (
                  <div className="mt-1 max-w-sm space-y-1.5">
                    <p className={`text-sm tabular-nums ${muted}`}>
                      {finished ? "Done" : `${done} of ${total} problems done`} in {course.name}
                    </p>
                    <ProgressBar
                      label={`Progress in ${course.name}`}
                      value={done}
                      max={total || 1}
                    />
                  </div>
                ) : (
                  <p className={`text-sm ${muted}`}>Not started</p>
                )}
              </div>
              <Link
                to={course ? `/courses/${course.id}` : "/courses"}
                className={buttonLink}
              >
                {course ? "Open course" : "Find the course"}
                <span className="sr-only">: {name}</span>
              </Link>
            </li>
          );
        })}
        <li className={row}>
          <div className="min-w-0 flex-[1_1_260px]">
            <p className="font-medium">Every week or so: a timed interview</p>
            <p className={`text-sm tabular-nums ${muted}`}>
              Coding: {weekly(path.codingWeek).toLowerCase()}. Mock interviews:{" "}
              {weekly(path.mocksWeek).toLowerCase()}.
            </p>
          </div>
          <Link to="/mocks" className={buttonLink}>
            Start an interview
          </Link>
        </li>
      </ol>
    </section>
  );
}

// The interview to go back to, or the way into a new one.
function Resume({
  sessions,
  failed,
  fresh,
  retry,
}: {
  sessions: InterviewSession[] | null;
  failed: boolean;
  // Nothing has ever been done with this account.
  fresh: boolean;
  retry: () => void;
}) {
  const unfinished = sessions
    ?.filter((s) => !s.completed)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  const id = unfinished?.id;
  const [scored, setScored] = useState<{
    id: string;
    records: AnswerRecord[];
  } | null>(null);
  // Read once: whether the time had run out when the screen opened.
  const [openedAt] = useState(Date.now);

  useEffect(() => {
    if (!id) return;
    interviewApi
      .getSessionById(id, { silent: true })
      .then(({ evaluations }) => setScored({ id, records: evaluations ?? [] }))
      // The panel simply goes without the score.
      .catch(console.error);
  }, [id]);

  const panel = (title: string, detail: ReactNode, actions: ReactNode) => (
    <section className="flex flex-wrap items-center justify-between gap-5 rounded-xl border bg-surface px-5 py-5 sm:px-6">
      <div className="min-w-0">
        <h2 className="break-words text-[22px] font-semibold leading-tight tracking-tight">
          {title}
        </h2>
        <p className={`mt-1 ${muted}`}>{detail}</p>
      </div>
      <div className="flex flex-wrap gap-2.5">{actions}</div>
    </section>
  );

  if (failed) {
    return panel(
      "Interview status didn't load",
      <span role="alert">
        We couldn't check for an interview in progress.
      </span>,
      <>
        <button type="button" className={button} onClick={retry}>
          Try again
        </button>
        <Link to="/mocks" className={primaryLink}>
          New interview
        </Link>
      </>,
    );
  }

  if (!sessions) {
    return (
      <section className="rounded-xl border bg-surface px-5 py-5 sm:px-6">
        <Skeleton label="Checking for an interview in progress" />
      </section>
    );
  }

  if (!unfinished) {
    return fresh
      ? panel(
          "Start with one thing",
          "Start a course, or see where you stand with a mock interview. A mock needs no resume.",
          <>
            <Link to="/courses" className={buttonLink}>
              Browse courses
            </Link>
            <Link to="/mocks" className={primaryLink}>
              Start an interview
            </Link>
          </>,
        )
      : panel(
          "No interview in progress",
          "Take a mock interview when you are ready.",
          <Link to="/mocks" className={primaryLink}>
            New interview
          </Link>,
        );
  }

  const records = scored?.id === unfinished.id ? scored.records : null;
  const { durationMinutes, createdAt } = unfinished;
  const left = durationMinutes
    ? Math.min(
        durationMinutes,
        Math.ceil(
          (new Date(createdAt).getTime() +
            durationMinutes * 60000 -
            openedAt) /
            60000,
        ),
      )
    : null;
  const timeUp = left !== null && left <= 0;

  return panel(
    `${interviewName(unfinished.roleCategory)}, ${timeUp ? "time is up" : "in progress"}`,
    <>
      {left !== null &&
        !timeUp &&
        `${left} ${left === 1 ? "minute" : "minutes"} left of ${durationMinutes}. `}
      {records &&
        (records.length
          ? `${plural(records.length, "question")} answered, ${soFar(records)} of 100 so far.`
          : "Nothing answered yet.")}
    </>,
    <>
      <Link to="/mocks" className={buttonLink}>
        New interview
      </Link>
      <Link to={`/interview/${unfinished.id}`} className={primaryLink}>
        {timeUp ? "Finish interview" : "Resume"}
      </Link>
    </>,
  );
}

function Tasks({
  overview,
  failed,
  retry,
  refresh,
}: {
  overview: Overview | null;
  failed: boolean;
  // Absent when another block on the screen already offers it.
  retry?: () => void;
  refresh: () => void;
}) {
  const frame =
    "min-w-0 flex-[3_1_460px] overflow-x-auto rounded-xl border";

  if (!overview || !overview.plan.length) {
    return (
      <section className={`${frame} space-y-3 p-[18px]`}>
        <h2 className={sectionTitle}>Today's tasks</h2>
        {failed ? (
          <>
            <p role="alert" className={muted}>
              Your tasks didn't load.
            </p>
            {retry && (
              <button type="button" className={button} onClick={retry}>
                Try again
              </button>
            )}
          </>
        ) : !overview ? (
          <Skeleton label="Loading your tasks" lines={5} />
        ) : (
          <>
            <p className={muted}>
              {overview.total
                ? "Nothing is waiting today."
                : "Your tasks appear here once you start a course, solve a problem or take a mock interview."}
            </p>
            <p className="flex flex-wrap gap-x-6 gap-y-2">
              <Link to="/courses" className={standalone}>
                Pick a course
              </Link>
              <Link to="/mocks/coding" className={standalone}>
                Solve a problem
              </Link>
            </p>
          </>
        )}
      </section>
    );
  }

  const cell = "px-3 sm:px-[18px]";

  // On a phone each row stacks: the task, then "Type · Why" under it, and the
  // task's link covers the row. The roles keep it a table once it stops being
  // laid out as one.
  return (
    <section className={frame}>
      <table
        role="table"
        className="w-full border-collapse text-left max-sm:block"
      >
        <caption
          className={`border-b py-3.5 text-left max-sm:block ${cell}`}
        >
          <h2 className={sectionTitle}>
            Today, {plural(overview.plan.length, "task")}
          </h2>
        </caption>
        <thead role="rowgroup" className="max-sm:sr-only">
          <tr role="row" className={muted}>
            {["Task", "Type", "Why"].map((heading) => (
              <th
                key={heading}
                role="columnheader"
                scope="col"
                className={`py-2.5 font-normal ${cell}`}
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="max-sm:block">
          {overview.plan.map((step, i) => (
            <tr
              key={i}
              role="row"
              className="border-t first:max-sm:border-t-0 max-sm:relative max-sm:block max-sm:px-3 max-sm:py-3 max-sm:hover:bg-raised"
            >
              <td role="cell" className={`max-sm:block max-sm:px-0 ${cell}`}>
                {/* The padding is on the link, so the whole height can be pressed. */}
                <Link
                  to={step.to}
                  className={`block break-words py-3.5 [word-break:keep-all] focus-visible:!-outline-offset-2 max-sm:py-0 max-sm:after:absolute max-sm:after:inset-0 ${itemLink}`}
                >
                  {step.text}
                </Link>
                {step.itemId && <Revised key={step.itemId} itemId={step.itemId} title={step.text} done={refresh} />}
              </td>
              <td
                role="cell"
                className={`py-3.5 max-sm:inline max-sm:p-0 max-sm:text-muted ${cell}`}
              >
                {TYPES[step.kind]}
              </td>
              <td
                role="cell"
                // Empty when the server is older than the app.
                className={`py-3.5 max-sm:inline max-sm:p-0 max-sm:empty:hidden ${muted} ${cell}`}
              >
                {REASONS[step.reason] && (
                  <>
                    <span aria-hidden="true" className="mx-1.5 sm:hidden">
                      ·
                    </span>
                    {REASONS[step.reason]}
                  </>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

// This week's mock scores, oldest first, on the full 0 to 100 scale.
function Trend({ scores }: { scores: number[] }) {
  const points = scores.map((score, i) => ({
    x: scores.length > 1 ? 4 + (i * 292) / (scores.length - 1) : 296,
    y: 76 - (score / 100) * 72,
  }));
  const last = points[points.length - 1];

  return (
    <svg
      role="img"
      aria-label={`Mock scores out of 100, oldest first: ${scores.join(", ")}`}
      viewBox="0 0 300 80"
      className="h-auto w-full"
    >
      <polyline
        points={points.map(({ x, y }) => `${x},${y}`).join(" ")}
        fill="none"
        strokeWidth="2"
        className="stroke-accent"
      />
      <circle cx={last.x} cy={last.y} r="4" className="fill-accent" />
    </svg>
  );
}

function MockScore({
  overview,
  failed,
}: {
  overview: Overview | null;
  failed: boolean;
}) {
  const scores = overview?.week.mockScores.map((m) => m.score) ?? [];
  const latest = scores[scores.length - 1];
  const change =
    scores.length > 1 ? latest - scores[scores.length - 2] : undefined;

  return (
    <Card title="Mock score this week">
      {!overview ? (
        <Pending failed={failed} label="mock scores" />
      ) : !scores.length ? (
        <p className={muted}>
          No scored mock in the last 7 days. Finish one to see your trend here.
        </p>
      ) : (
        <>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-4xl font-semibold tabular-nums tracking-tight">
              {latest}
            </span>
            <span className={muted}>of 100</span>
            {change !== undefined && (
              <span
                className={
                  change > 0 ? "text-accent" : change < 0 ? text : muted
                }
              >
                {change > 0
                  ? `up ${change} from your previous mock`
                  : change < 0
                    ? `down ${-change} from your previous mock`
                    : "same as your previous mock"}
              </span>
            )}
          </p>
          {scores.length > 1 && (
            <>
              <Trend scores={scores} />
              <p className={muted}>
                {scores.length} mocks this week, oldest to newest, 0 to 100
              </p>
            </>
          )}
        </>
      )}
    </Card>
  );
}

function Topics({
  overview,
  failed,
}: {
  overview: Overview | null;
  failed: boolean;
}) {
  // The server puts weak topics first.
  const topics = overview?.topics.slice(0, MAX_TOPICS) ?? [];

  return (
    <Card title="Topics, mock average out of 10">
      {!overview ? (
        <Pending failed={failed} label="topics" />
      ) : !topics.length ? (
        <p className={muted}>
          Topics appear after you answer a mock question or add something to
          your backlog.
        </p>
      ) : (
        <>
          <ul className="space-y-3">
            {topics.map(({ topic, average, open, weak }) =>
              average !== null ? (
                <ScoreRow
                  key={topic}
                  label={topic}
                  score={average}
                  weak={weak}
                  markColumn
                />
              ) : (
                // Known only from the backlog, so there is no score to draw.
                <li key={topic} className="flex items-center gap-3">
                  <span className="w-[116px] shrink-0 break-words">
                    {topic}
                  </span>
                  <span className={`flex-1 ${muted}`}>
                    {open ? `${open} open in backlog` : "Backlog cleared"}
                  </span>
                  <WeakMark weak={weak} />
                </li>
              ),
            )}
          </ul>
          <p className={muted}>
            Your communication score is not part of these averages.
          </p>
          {overview.topics.length > MAX_TOPICS && (
            <p>
              <Link to="/reviews" className={standalone}>
                All {overview.topics.length} topics in Reviews
              </Link>
            </p>
          )}
        </>
      )}
    </Card>
  );
}

export default function Dashboard() {
  const [sessions, setSessions] = useState<InterviewSession[] | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [failed, setFailed] = useState({ sessions: false, overview: false });
  const [attempt, setAttempt] = useState(0);

  // Each part shows as soon as it can, whatever happens to the other.
  useEffect(() => {
    interviewApi
      .getSessions()
      .then(setSessions)
      .catch(() => setFailed((f) => ({ ...f, sessions: true })));
    reviewApi
      .overview()
      .then(setOverview)
      .catch(() => setFailed((f) => ({ ...f, overview: true })));
  }, [attempt]);

  const retry = () => {
    setFailed({ sessions: false, overview: false });
    setAttempt((n) => n + 1);
  };

  const week = overview?.week;
  // Read once: they start and end on their own pages.
  const [running] = useState(() => runningInterviews());

  return (
    <>
      <PageHeader title="Dashboard">
        {overview && week && (
          <p className={muted}>
            {overview.total === 0
              ? "No streak yet. One finished item starts it."
              : `${overview.streak > 0 ? `${overview.streak}-day streak.` : "No streak right now."} This week: ${plural(week.itemsCompleted, "item")}, ${plural(week.problemsSolved, "problem")}, ${plural(week.mocksTaken, "mock")}.`}
          </p>
        )}
      </PageHeader>

      <div className={`flex flex-col gap-6 py-4 md:py-7 ${screenWidth}`}>
        {running.map((run) => (
          <RunningCoding key={`${run.kind}:${run.id}`} run={run} />
        ))}
        {/* With a coding interview running, "none in progress" would be wrong. */}
        {(!running.length ||
          failed.sessions ||
          sessions?.some((s) => !s.completed)) && (
          <Resume
            sessions={sessions}
            failed={failed.sessions}
            fresh={overview?.total === 0 && sessions?.length === 0}
            retry={retry}
          />
        )}

        {/* First for someone new, under today's tasks after that. */}
        {overview?.path && overview.total === 0 && <Path path={overview.path} />}

        <div className="flex flex-wrap items-start gap-6">
          <Tasks
            overview={overview}
            failed={failed.overview}
            // One button is enough when both requests failed.
            retry={failed.sessions ? undefined : retry}
            refresh={() => setAttempt((n) => n + 1)}
          />
          {/* One above the other beside the tasks; side by side under them. */}
          <div className="flex min-w-0 flex-[2_1_300px] flex-wrap items-start gap-6">
            <MockScore overview={overview} failed={failed.overview} />
            <Topics overview={overview} failed={failed.overview} />
          </div>
        </div>

        {overview?.path && overview.total > 0 && <Path path={overview.path} />}
      </div>
    </>
  );
}
