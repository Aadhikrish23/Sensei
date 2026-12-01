import { useCallback, useEffect, useState } from "react";
import { CalendarCheck } from "lucide-react";
import activityApi, { type Activity } from "../api/activity.api";
import reviewApi, { type Overview } from "../api/review.api";
import ActivityList from "../components/ActivityList";
import EmptyState from "../components/ui/EmptyState";
import {
  button,
  divider,
  muted,
  text,
  pageTitle,
  tabList,
  tab,
  sectionTitle,
} from "../components/ui/styles";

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
    return <p className={text}>Nothing recorded today yet.</p>;
  }
  return (
    <div className="space-y-6">
      {data.today.map((group) => (
        <section key={group.name}>
          <h2 className={sectionTitle}>{group.name}</h2>
          <ActivityList items={group.entries} />
        </section>
      ))}
    </div>
  );
}

function Week({ data: { week, language } }: { data: Overview }) {
  return (
    <div className="space-y-8">
      <p className={text}>
        {plural(week.itemsCompleted, "course item")} completed,{" "}
        {plural(week.problemsSolved, "problem")} solved and{" "}
        {plural(week.mocksTaken, "mock interview")} taken in the last seven
        days.
      </p>

      <section>
        <h2 className={`mb-2 ${sectionTitle}`}>Day by day</h2>
        <ul className="grid grid-cols-4 gap-2 sm:grid-cols-7">
          {week.days.map(({ day, actions }) => (
            <li key={day} className={`rounded-lg border p-2 ${divider}`}>
              <p className={`text-sm ${muted}`}>{weekday(day)}</p>
              <p className={`text-lg tabular-nums ${text}`}>
                {actions}
                <span className="sr-only"> actions</span>
              </p>
            </li>
          ))}
        </ul>
      </section>

      {week.mockScores.length > 0 && (
        <section>
          <h2 className={sectionTitle}>
            Mock scores, oldest first
          </h2>
          <ul className={`divide-y ${divider}`}>
            {week.mockScores.map((mock, i) => (
              <li
                key={i}
                className={`flex justify-between gap-4 py-2 ${divider} ${text}`}
              >
                <span>
                  {weekday(mock.day)}, {mock.title}
                </span>
                <span className="tabular-nums">{mock.score} / 100</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(language.wordsKnown > 0 ||
        language.kanjiKnown > 0 ||
        language.quizScores.length > 0) && (
        <section>
          <h2 className={sectionTitle}>Language</h2>
          <p className={text}>
            {plural(language.wordsKnown, "word")}
            {language.kanjiKnown > 0 && ` and ${language.kanjiKnown} kanji`}{" "}
            known so far.
          </p>
          <ul className={`divide-y ${divider}`}>
            {language.quizScores.map((quiz, i) => (
              <li
                key={i}
                className={`flex justify-between gap-4 py-2 ${divider} ${text}`}
              >
                <span>
                  {weekday(quiz.day)}, {quiz.title}
                </span>
                <span className="tabular-nums">{quiz.score} / 100</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className={sectionTitle}>Time spent</h2>
        {week.minutes.length ? (
          <ul className={`divide-y ${divider}`}>
            {week.minutes.map((group) => (
              <li
                key={group.name}
                className={`flex justify-between gap-4 py-2 ${divider} ${text}`}
              >
                <span>{group.name}</span>
                <span className="tabular-nums">{group.minutes} min</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className={text}>No timed work this week.</p>
        )}
        <p className={`text-sm ${muted}`}>
          Counts mock interviews, coding and time using a course page. Time on
          other sites is not counted.
        </p>
      </section>
    </div>
  );
}

function Overall({ data }: { data: Overview }) {
  const [history, setHistory] = useState<Activity[] | null>(null);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (before?: string) => {
    setLoading(true);
    try {
      const page = await activityApi.list(PAGE, before);
      setHistory((shown) => (before ? [...(shown ?? []), ...page] : page));
      setMore(page.length === PAGE);
    } catch (error) {
      // The API client shows the message.
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-8">
      <section>
        <h2 className={sectionTitle}>Strength by topic</h2>
        {data.topics.length ? (
          <div className="overflow-x-auto">
            <table className={`w-full text-left ${text}`}>
              <thead>
                <tr className={`border-b text-sm ${divider}`}>
                  <th className="py-2 pr-4">Topic</th>
                  <th className="py-2 pr-4">Mock average</th>
                  <th className="py-2 pr-4">Open</th>
                  <th className="py-2 pr-4">Cleared</th>
                  <th className="py-2">Verdict</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {data.topics.map((topic) => (
                  <tr key={topic.topic} className={`border-b ${divider}`}>
                    <td className="py-2 pr-4">{topic.topic}</td>
                    <td className="py-2 pr-4">
                      {topic.average === null
                        ? "No answers"
                        : `${topic.average} / 10`}
                    </td>
                    <td className="py-2 pr-4">{topic.open}</td>
                    <td className="py-2 pr-4">{topic.cleared}</td>
                    <td className="py-2">
                      {topic.weak ? (
                        // White marks a weak topic.
                        <span className="rounded-md bg-fg px-1.5 py-0.5 text-xs font-semibold text-page">
                          Weak
                        </span>
                      ) : (
                        <span className={muted}>OK</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className={text}>Take a mock interview to see this.</p>
        )}
      </section>

      <section>
        <h2 className={sectionTitle}>Recent history</h2>
        {history && <ActivityList items={history} withDate />}
        {history && more && (
          <button
            className={button}
            disabled={loading}
            onClick={() => load(history[history.length - 1]?.id)}
          >
            {loading ? "Loading..." : "Show older"}
          </button>
        )}
      </section>
    </div>
  );
}

export default function Reviews() {
  const [data, setData] = useState<Overview | null>(null);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<View>("Today");

  useEffect(() => {
    reviewApi
      .overview()
      .then(setData)
      .catch(() => setFailed(true));
  }, []);

  const empty =
    data && !data.total && !data.topics.length && !data.week.minutes.length;

  return (
    <div className="max-w-3xl space-y-8">
      <div className="space-y-2">
        <h1 className={pageTitle}>Reviews</h1>
        <p className={muted}>
          Recorded automatically.
          {data && data.streak > 0 &&
            ` Current streak: ${plural(data.streak, "day")}.`}
        </p>
      </div>

      {failed ? (
        <p role="alert" className={text}>
          We couldn't load your reviews. Reload the page to try again.
        </p>
      ) : !data ? (
        <p role="status" className={muted}>
          Loading...
        </p>
      ) : empty ? (
        <EmptyState
          icon={CalendarCheck}
          title="Nothing to review yet"
          description="Finish a course item, a coding problem or a mock interview and it will appear here."
        />
      ) : (
        <>
          <div role="group" aria-label="Period" className={tabList}>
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

          {view === "Today" && <Today data={data} />}
          {view === "This week" && <Week data={data} />}
          {view === "Overall" && <Overall data={data} />}
        </>
      )}
    </div>
  );
}
