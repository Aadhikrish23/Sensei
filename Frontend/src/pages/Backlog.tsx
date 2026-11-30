import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ListTodo } from "lucide-react";
import backlogApi, {
  type BacklogEntry,
  type BacklogFilter,
  type BacklogStatus,
  type RetryResult,
} from "../api/backlog.api";
import courseApi, { type CourseSummary } from "../api/course.api";
import ConfirmButton from "../components/ui/ConfirmButton";
import ReadAloud from "../components/ReadAloud";
import SpeakAnswer from "../components/SpeakAnswer";
import { addPhrase } from "../lib/addPhrase";
import EmptyState from "../components/ui/EmptyState";
import {
  button,
  divider,
  field,
  link,
  muted,
  primaryButton,
  text,
} from "../components/ui/styles";

const SOURCES = { MOCK: "Mock interview", PRACTICE: "Practice", COURSE: "Course" };

type Data = Awaited<ReturnType<typeof backlogApi.list>>;

function Entry({
  entry,
  onChange,
}: {
  entry: BacklogEntry;
  onChange: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState("");
  const [result, setResult] = useState<RetryResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const hearAnswer = useCallback(
    (phrase: string) =>
      setAnswer((current) => addPhrase(current, phrase, 20000)),
    [],
  );

  const run = async (change: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await change();
    } catch (error) {
      // The API client shows the message.
      console.error(error);
    } finally {
      setBusy(false);
    }
  };

  const retry = (event: FormEvent) => {
    event.preventDefault();
    run(async () => setResult(await backlogApi.retry(entry.id, answer)));
  };

  const setStatus = (status: BacklogStatus) =>
    run(async () => {
      await backlogApi.setStatus(entry.id, status);
      onChange();
    });

  // Interview questions are answered here; the others are revisited at source.
  const canAnswer = entry.source === "MOCK" && entry.status === "OPEN";
  // "problem:<id>" or "react:<id>"
  const [kind, taskId] =
    entry.source === "PRACTICE" ? (entry.sourceRef?.split(":") ?? []) : [];
  // Flashcard misses ("card:<id>") link to their course instead.
  const practiceLink =
    taskId && kind !== "card"
      ? `/${kind === "react" ? "frontend" : "coding"}/${taskId}`
      : undefined;

  return (
    <li className="space-y-3 py-4">
      <div>
        <p className={`break-words ${text}`}>{entry.question}</p>
        <p className={`text-sm ${muted}`}>
          {entry.topic}. {SOURCES[entry.source]}, added{" "}
          {new Date(entry.createdAt).toLocaleDateString()}
          {entry.status === "CLEARED" && ". Cleared"}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {canAnswer && (
          <button
            className={button}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? "Close" : "Try again"}
          </button>
        )}
        {practiceLink && (
          <Link to={practiceLink} className={`text-sm ${link}`}>
            Solve it again
          </Link>
        )}
        {entry.course && (
          <Link to={`/courses/${entry.course.id}`} className={`text-sm ${link}`}>
            Open {entry.course.name}
          </Link>
        )}
        <button
          className={button}
          disabled={busy}
          onClick={() =>
            setStatus(entry.status === "OPEN" ? "CLEARED" : "OPEN")
          }
        >
          {entry.status === "OPEN" ? "Mark cleared" : "Reopen"}
        </button>
        <ConfirmButton
          label="Delete"
          confirmLabel="Press again to delete"
          disabled={busy}
          onConfirm={() =>
            run(async () => {
              await backlogApi.remove(entry.id);
              onChange();
            })
          }
        />
      </div>

      {open && canAnswer && (
        <form onSubmit={retry} className="space-y-3">
          <ReadAloud value={entry.question} />
          <textarea
            required
            rows={5}
            maxLength={20000}
            aria-label="Your answer"
            placeholder="Answer in your own words"
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            className={`${field} w-full`}
          />
          <SpeakAnswer
            onPhrase={hearAnswer}
            onRecording={setRecording}
            disabled={busy}
          />
          <button
            type="submit"
            disabled={busy || recording || !answer.trim()}
            className={primaryButton}
          >
            {busy ? "Scoring..." : "Score my answer"}
          </button>
        </form>
      )}

      {result && (
        <div role="status" className={`space-y-2 ${text}`}>
          <p className="font-semibold">
            {result.cleared
              ? "Good answer. This entry is cleared."
              : "Not there yet. It stays in your backlog."}
          </p>
          {result.feedback.weaknesses.length > 0 && (
            <ul className="list-disc pl-5 text-sm">
              {result.feedback.weaknesses.map((weakness, i) => (
                <li key={i}>{weakness}</li>
              ))}
            </ul>
          )}
          {result.cleared && (
            <button className={button} onClick={onChange}>
              Done
            </button>
          )}
        </div>
      )}
    </li>
  );
}

export default function Backlog() {
  const [filter, setFilter] = useState<BacklogFilter>({ status: "OPEN" });
  const [data, setData] = useState<Data | null>(null);
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [failed, setFailed] = useState(false);

  // Only the newest request may update the list.
  const latest = useRef(0);

  const load = useCallback(() => {
    const request = ++latest.current;

    backlogApi
      .list(filter)
      .then((loaded) => {
        if (request !== latest.current) return;
        setData(loaded);
        setFailed(false);
      })
      .catch(() => {
        if (request === latest.current) setFailed(true);
      });
  }, [filter]);

  useEffect(load, [load]);

  useEffect(() => {
    courseApi.list().then(setCourses).catch(console.error);
  }, []);

  // An empty value means "no filter".
  const set = (key: keyof BacklogFilter, value: string) =>
    setFilter((current) => ({ ...current, [key]: value || undefined }));

  const filtered = filter.courseId || filter.topic || filter.status !== "OPEN";

  return (
    <div className="max-w-3xl space-y-8">
      <div className="space-y-2">
        <h1 className={`text-3xl font-bold ${text}`}>Backlog</h1>
        <p className={muted}>
          Questions you answered poorly and items you flagged.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Status"
          value={filter.status ?? ""}
          onChange={(e) => set("status", e.target.value)}
          className={field}
        >
          <option value="OPEN">Open</option>
          <option value="CLEARED">Cleared</option>
          <option value="">All statuses</option>
        </select>
        <select
          aria-label="Course"
          value={filter.courseId ?? ""}
          onChange={(e) => set("courseId", e.target.value)}
          className={`${field} max-w-full`}
        >
          <option value="">All courses</option>
          {courses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.name}
            </option>
          ))}
        </select>
        <select
          aria-label="Topic"
          value={filter.topic ?? ""}
          onChange={(e) => set("topic", e.target.value)}
          className={`${field} max-w-full`}
        >
          <option value="">All topics</option>
          {data?.topics.map(({ topic, open }) => (
            <option key={topic} value={topic}>
              {topic} ({open} open)
            </option>
          ))}
        </select>
      </div>

      {failed ? (
        <p role="alert" className={text}>
          We couldn't load your backlog.{" "}
          <button className={link} onClick={load}>
            Try again
          </button>
        </p>
      ) : !data ? (
        <p role="status" className={muted}>
          Loading...
        </p>
      ) : !data.entries.length ? (
        <EmptyState
          icon={ListTodo}
          title={filtered ? "Nothing matches" : "Nothing to revisit"}
          description={
            filtered
              ? "Change the filters to see other entries."
              : "Missed mock questions and flagged course items collect here."
          }
        />
      ) : (
        <ul className={`divide-y ${divider}`}>
          {data.entries.map((entry) => (
            <Entry key={entry.id} entry={entry} onChange={load} />
          ))}
        </ul>
      )}
    </div>
  );
}
