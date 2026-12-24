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
import LoadError from "../components/ui/LoadError";
import PageHeader, { pageBody } from "../components/PageHeader";
import Skeleton from "../components/ui/Skeleton";
import {
  button,
  buttonLink,
  field,
  muted,
  quietButton,
  quietLink,
  sectionTitle,
  text,
} from "../components/ui/styles";
import { formatDate } from "../utils/date";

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

  const context = <span className="sr-only">: {entry.question}</span>;
  const courseLink = entry.course && `/courses/${entry.course.id}`;
  // One thing to do with the row, outlined as in the other lists.
  const main = canAnswer ? (
    <button
      type="button"
      className={button}
      aria-expanded={open}
      onClick={() => setOpen(!open)}
    >
      {open ? "Close" : "Answer again"}
      {context}
    </button>
  ) : practiceLink ? (
    <Link to={practiceLink} className={buttonLink}>
      Solve it again
      {context}
    </Link>
  ) : courseLink ? (
    <Link to={courseLink} className={`${buttonLink} break-words`}>
      Open {entry.course?.name}
      {context}
    </Link>
  ) : null;

  return (
    <li className="space-y-3 px-3 py-3 sm:px-[18px]">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="min-w-0 flex-[1_1_360px]">
          <p className={`break-words font-medium ${text}`}>{entry.question}</p>
          <p className={`text-sm ${muted}`}>
            {entry.topic}. {SOURCES[entry.source]}, added{" "}
            {formatDate(entry.createdAt)}
            {entry.status === "CLEARED" && ". Cleared"}
          </p>
        </div>

        {/* On a phone the main action has its own line, the rest one below. */}
        <div className="flex w-full flex-col items-start gap-1 sm:w-auto sm:flex-row sm:items-center sm:gap-2">
          {main}
          {/* Pulled out by the buttons' padding, so their words line up. */}
          <div className="-mx-3 flex flex-wrap items-center sm:ml-0">
            {/* Beside another main action, the course is a lesser one. */}
            {courseLink && (canAnswer || practiceLink) && (
              <Link to={courseLink} className={`${quietLink} break-words`}>
                Open {entry.course?.name}
                {context}
              </Link>
            )}
            <button
              type="button"
              className={quietButton}
              disabled={busy}
              onClick={() =>
                setStatus(entry.status === "OPEN" ? "CLEARED" : "OPEN")
              }
            >
              {entry.status === "OPEN" ? "Mark cleared" : "Reopen"}
              {context}
            </button>
            <ConfirmButton
              quiet
              context={entry.question}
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
        </div>
      </div>

      {open && canAnswer && (
        <form onSubmit={retry} className="max-w-3xl space-y-3">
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
            className={button}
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

  const loadCourses = useCallback(() => {
    courseApi.list().then(setCourses).catch(console.error);
  }, []);

  useEffect(loadCourses, [loadCourses]);

  const retry = () => {
    setFailed(false);
    setData(null);
    load();
    loadCourses();
  };

  // An empty value means "no filter".
  const set = (key: keyof BacklogFilter, value: string) =>
    setFilter((current) => ({ ...current, [key]: value || undefined }));

  const filtered = filter.courseId || filter.topic || filter.status !== "OPEN";

  const count = data?.entries.length ?? 0;

  return (
    <>
      <PageHeader title="Backlog" />

      <div className={pageBody}>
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

        <section aria-labelledby="entries" className="rounded-xl border">
          <div className="border-b px-3 py-2.5 sm:px-[18px]">
            <h2 id="entries" className={sectionTitle}>
              {data && !failed && count
                ? `${count} ${count === 1 ? "entry" : "entries"}`
                : "Entries"}
            </h2>
            <p className={`text-sm ${muted}`}>
              Questions you answered poorly, problems you missed or solved with
              help, and items you flagged.
            </p>
          </div>

          {failed ? (
            <div className="px-3 py-4 sm:px-[18px]">
              <LoadError message="We couldn't load your backlog." retry={retry} />
            </div>
          ) : !data ? (
            <div className="px-3 py-4 sm:px-[18px]">
              <Skeleton label="Loading your backlog" lines={5} />
            </div>
          ) : !count ? (
            <div className="px-3 sm:px-[18px]">
              <EmptyState
                icon={ListTodo}
                title={filtered ? "Nothing matches" : "Nothing to revisit"}
                description={
                  filtered
                    ? "Change the filters to see other entries."
                    : "Missed mock questions, problems you needed help with and flagged course items collect here."
                }
              />
            </div>
          ) : (
            <ul className="divide-y">
              {data.entries.map((entry) => (
                <Entry key={entry.id} entry={entry} onChange={load} />
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
