import { useCallback, useEffect, useState } from "react";
import { CalendarCheck } from "lucide-react";
import { Link } from "react-router-dom";
import activityApi, { type Activity } from "../api/activity.api";
import reviewApi, { type Overview } from "../api/review.api";
import ActivityList from "../components/ActivityList";
import PageHeader, { pageBody } from "../components/PageHeader";
import EmptyState from "../components/ui/EmptyState";
import LoadError from "../components/ui/LoadError";
import Skeleton from "../components/ui/Skeleton";
import Table, { Cell, Row } from "../components/ui/Table";
import { WeakMark } from "../components/ui/ScoreRow";
import {
  buttonLink,
  card,
  headerTabs,
  muted,
  quietButton,
  sectionTitle,
  tab,
  text,
} from "../components/ui/styles";
import { formatDay } from "../utils/date";
import { interviewName } from "../utils/interviewName";

const PAGE = 50;
const VIEWS = ["Today", "This week", "Overall"] as const;
type View = (typeof VIEWS)[number];

const weekday = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString([], {
    weekday: "short",
    day: "numeric",
  });

const plural = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;

function Today({ data }: { data: Overview }) {
  if (!data.today.length) {
    return (
      <div className="rounded-xl border px-[18px]">
        <EmptyState
          icon={CalendarCheck}
          title="Nothing recorded today yet"
          description="Finish a course item, a coding problem or a mock interview and it shows here."
          action={
            <Link to="/dashboard" className={buttonLink}>
              See today's tasks
            </Link>
          }
        />
      </div>
    );
  }
  return (
    <>
      {data.today.map((group) => (
        <ActivityList
          key={group.name}
          title={group.name}
          items={group.entries}
        />
      ))}
    </>
  );
}

// Scores of mocks or quizzes, one per row.
function Scores({
  title,
  of,
  rows,
}: {
  title: string;
  // What each row is, as the first column's heading.
  of: string;
  rows: { day: string; title: string; score: number }[];
}) {
  return (
    <Table
      title={title}
      columns={[{ label: of, className: "w-[55%]" }, "Date", "Score"]}
    >
      {rows.map((entry, i) => (
        <Row key={i}>
          <Cell kind="main" className="break-words">
            {entry.title}
          </Cell>
          <Cell kind="detail" className="tabular-nums">
            {formatDay(entry.day)}
          </Cell>
          <Cell className="tabular-nums">{entry.score} / 100</Cell>
        </Row>
      ))}
    </Table>
  );
}

// How much was recorded on each of the last seven days, as bars.
function PerDay({ days }: { days: Overview["week"]["days"] }) {
  const most = Math.max(1, ...days.map((d) => d.actions));

  return (
    <ul className="grid grid-cols-7 gap-1 sm:gap-3">
      {days.map(({ day, actions }) => (
        <li key={day} className="flex min-w-0 flex-col items-center gap-1">
          <span className={`tabular-nums ${actions ? text : muted}`}>
            {actions}
            <span className="sr-only"> actions</span>
          </span>
          <span
            aria-hidden="true"
            className="flex h-16 w-full items-end justify-center border-b"
          >
            <span
              className="w-full max-w-10 bg-accent"
              style={{ height: `${(actions / most) * 100}%` }}
            />
          </span>
          <span className={`text-center text-sm ${muted}`}>
            {weekday(day)}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Week({ data: { week, language } }: { data: Overview }) {
  const words =
    language.wordsKnown > 0 ||
    language.kanjiKnown > 0 ||
    language.quizScores.length > 0;

  return (
    <>
      <section className={`space-y-3 ${card}`}>
        <div>
          <h2 className={sectionTitle}>Actions per day</h2>
          <p className={`text-sm ${muted}`}>
            What you finished or practised each day: course items, problems,
            mocks and language work.
          </p>
        </div>
        <PerDay days={week.days} />
        <p className={text}>
          {plural(week.itemsCompleted, "course item")} completed,{" "}
          {plural(week.problemsSolved, "problem")} solved and{" "}
          {plural(week.mocksTaken, "mock interview")} taken in the last seven
          days.
          {words &&
            ` ${plural(language.wordsKnown, "word")}${
              language.kanjiKnown > 0
                ? ` and ${language.kanjiKnown} kanji`
                : ""
            } known so far.`}
        </p>
      </section>

      {week.mockScores.length > 0 && (
        <Scores
          title="Mock scores, oldest first"
          of="Interview"
          rows={week.mockScores.map((mock) => ({
            ...mock,
            title: interviewName(mock.title),
          }))}
        />
      )}

      {language.quizScores.length > 0 && (
        <Scores title="Quiz scores" of="Quiz" rows={language.quizScores} />
      )}

      <Table
        title="Time spent"
        columns={[{ label: "Where", className: "w-[55%]" }, "Minutes"]}
        empty={
          week.minutes.length ? undefined : (
            <p className={`py-4 ${muted}`}>No timed work this week.</p>
          )
        }
        footer={
          <p className={`py-1 text-sm ${muted}`}>
            Counts mock interviews, coding and time using a course page. Time on
            other sites is not counted.
          </p>
        }
      >
        {week.minutes.map((group) => (
          <Row key={group.name}>
            <Cell kind="main">{group.name}</Cell>
            <Cell kind="detail" className="tabular-nums">
              {group.minutes} min
            </Cell>
          </Row>
        ))}
      </Table>
    </>
  );
}

function Overall({ data }: { data: Overview }) {
  const [history, setHistory] = useState<Activity[] | null>(null);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async (before?: string) => {
    setLoading(true);
    setFailed(false);
    try {
      const page = await activityApi.list(PAGE, before);
      setHistory((shown) => (before ? [...(shown ?? []), ...page] : page));
      setMore(page.length === PAGE);
    } catch (error) {
      // The API client shows the message.
      console.error(error);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <>
      <Table
        title="Strength by topic"
        columns={[
          { label: "Topic", className: "w-[45%]" },
          "Mock average",
          "Open",
          "Cleared",
        ]}
        empty={
          data.topics.length ? undefined : (
            <p className={`py-4 ${muted}`}>
              Take a mock interview to see this.
            </p>
          )
        }
      >
        {data.topics.map((topic) => (
          <Row key={topic.topic}>
            <Cell kind="main">
              <span className="flex items-baseline justify-between gap-3 sm:justify-start">
                <span className="break-words">{topic.topic}</span>
                {topic.weak && <WeakMark weak />}
              </span>
            </Cell>
            <Cell kind="detail" className="tabular-nums">
              {topic.average === null ? "No answers" : `${topic.average} / 10`}
            </Cell>
            <Cell className="tabular-nums">
              {topic.open}
              <span className="sm:hidden"> open</span>
            </Cell>
            <Cell className="tabular-nums">
              {topic.cleared}
              <span className="sm:hidden"> cleared</span>
            </Cell>
          </Row>
        ))}
      </Table>

      <ActivityList
        title="Recent history"
        items={history ?? []}
        withDate
        empty={
          history?.length ? undefined : history ? (
            <p className={`py-4 ${muted}`}>Nothing recorded yet.</p>
          ) : failed ? (
            <div className="py-4">
              <LoadError
                message="Your history didn't load."
                retry={() => load()}
              />
            </div>
          ) : (
            <div className="py-4">
              <Skeleton label="Loading your history" />
            </div>
          )
        }
        footer={
          history &&
          more && (
            <button
              type="button"
              className={`${quietButton} -mx-3`}
              disabled={loading}
              onClick={() => load(history[history.length - 1]?.id)}
            >
              {loading ? "Loading..." : "Show older"}
            </button>
          )
        }
      />
    </>
  );
}

export default function Reviews() {
  const [data, setData] = useState<Overview | null>(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<View>("Today");

  const load = useCallback(() => {
    reviewApi
      .overview()
      .then(setData)
      .catch(() => setFailed(true));
  }, []);

  useEffect(load, [load]);

  const empty =
    data && !data.total && !data.topics.length && !data.week.minutes.length;

  return (
    <>
      <PageHeader
        title="Reviews"
        tabs={
          data && !empty ? (
            <div role="group" aria-label="Period" className={headerTabs}>
              {VIEWS.map((name) => (
                <button
                  key={name}
                  aria-pressed={view === name}
                  onClick={() => setView(name)}
                  className={tab(view === name)}
                >
                  {name}
                </button>
              ))}
            </div>
          ) : undefined
        }
      >
        {data && data.streak > 0 && (
          <p className={`py-1.5 ${muted}`}>
            Current streak: {plural(data.streak, "day")}.
          </p>
        )}
      </PageHeader>

      <div className={pageBody}>
        {failed ? (
          <div className="rounded-xl border p-5">
            <LoadError
              message="We couldn't load your reviews."
              retry={() => {
                setFailed(false);
                load();
              }}
            />
          </div>
        ) : !data ? (
          <div className="rounded-xl border p-5">
            <Skeleton label="Loading your reviews" lines={5} />
          </div>
        ) : empty ? (
          <div className="rounded-xl border px-5">
            <EmptyState
              icon={CalendarCheck}
              title="Nothing to review yet"
              description="Finish a course item, a coding problem or a mock interview and it will appear here."
            />
          </div>
        ) : (
          <>
            {view === "Today" && <Today data={data} />}
            {view === "This week" && <Week data={data} />}
            {view === "Overall" && <Overall data={data} />}
          </>
        )}
      </div>
    </>
  );
}
