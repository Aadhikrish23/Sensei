import { useCallback, useEffect, useState } from "react";
import { CalendarCheck } from "lucide-react";
import activityApi, { type Activity } from "../api/activity.api";
import reviewApi, { type Overview } from "../api/review.api";
import ActivityList from "../components/ActivityList";
import EmptyState from "../components/ui/EmptyState";
import { button, divider, muted, text } from "../components/ui/styles";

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
          <h2 className={`text-lg font-semibold ${text}`}>{group.name}</h2>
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
        <h2 className={`mb-2 text-lg font-semibold ${text}`}>Day by day</h2>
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
          <h2 className={`text-lg font-semibold ${text}`}>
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
          <h2 className={`text-lg font-semibold ${text}`}>Language</h2>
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
        <h2 className={`text-lg font-semibold ${text}`}>Time spent</h2>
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
        <h2 className={`text-lg font-semibold ${text}`}>Strength by topic</h2>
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
                        <span className="font-semibold text-red-700 dark:text-red-400">
                          Weak
                        </span>
                      ) : (
                        "OK"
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
        <h2 className={`text-lg font-semibold ${text}`}>Recent history</h2>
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
        <h1 className={`text-3xl font-bold ${text}`}>Reviews</h1>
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
          <div
            role="group"
            aria-label="Period"
            className={`flex gap-6 border-b ${divider}`}
          >
            {VIEWS.map((name) => (
              <button
                key={name}
                aria-pressed={view === name}
                onClick={() => setView(name)}
                className={`-mb-px border-b-2 pb-2 font-medium ${
                  view === name
                    ? `border-samurai-primary dark:border-ninja-accent ${text}`
                    : `border-transparent ${muted}`
                }`}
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
