import { useCallback, useEffect, useRef, useState } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useParams,
  useSearchParams,
} from "react-router-dom";
import frontendApi, {
  type Task,
  type TaskReview,
} from "../api/frontendRound.api";
import type { Mode } from "../api/problem.api";
import AttemptTable from "../components/code/AttemptTable";
import CodeEditor from "../components/code/CodeEditor";
import ReviewCard from "../components/code/ReviewCard";
import {
  PREVIEW_READY,
  PREVIEW_UNAVAILABLE,
  previewDocument,
  PREVIEW_CODE,
  PREVIEW_LOADED,
} from "../lib/sandbox/preview";
import { sandboxFolder } from "../lib/sandbox/place";
import PageHeader, { pageBody } from "../components/PageHeader";
import LoadError from "../components/ui/LoadError";
import Skeleton from "../components/ui/Skeleton";
import {
  button,
  buttonLink,
  card,
  field,
  link,
  muted,
  primaryButton,
  text,
  sectionTitle,
} from "../components/ui/styles";
import { clock } from "../utils/clock";
import { readDraft, readRun, saveDraft, saveRun, type Run } from "../utils/saved";

const BACK = { to: "/mocks/coding", label: "All problems" };

// Redraw the preview once typing pauses.
const PREVIEW_DELAY_MS = 700;
// The libraries it needs come from another site, which may never answer.
const PREVIEW_LOAD_LIMIT_MS = 15000;

function Preview({ code }: { code: string }) {
  const [shown, setShown] = useState(code);
  const [tries, setTries] = useState(0);
  const [failed, setFailed] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setShown(code), PREVIEW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [code]);

  useEffect(() => {
    const timer = setTimeout(() => setFailed(true), PREVIEW_LOAD_LIMIT_MS);
    const hear = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      if (event.data === PREVIEW_LOADED) {
        frame.current?.contentWindow?.postMessage({ type: PREVIEW_CODE, code: shown }, "*");
        return;
      }
      if (event.data !== PREVIEW_READY && event.data !== PREVIEW_UNAVAILABLE) return;
      clearTimeout(timer);
      setFailed(event.data === PREVIEW_UNAVAILABLE);
    };
    window.addEventListener("message", hear);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("message", hear);
    };
  }, [shown, tries]);

  return (
    <>
      {failed && (
        <div role="alert" className={`space-y-3 border-t p-3 ${text}`}>
          <p>
            The preview's libraries could not be downloaded, so your component
            can't be shown here. That is not a fault in your code, and you can
            still submit it for review.
          </p>
          <button
            type="button"
            className={button}
            onClick={() => {
              setFailed(false);
              setTries((n) => n + 1);
            }}
          >
            Try the preview again
          </button>
        </div>
      )}
      <iframe
        ref={frame}
        hidden={failed}
        // A new frame each time, so no state or timers carry over.
        key={`${tries}:${shown}`}
        title="Live preview"
        // No "allow-same-origin": the preview cannot touch the app.
        sandbox="allow-scripts allow-forms"
        {...(sandboxFolder()
          ? { src: `${sandboxFolder()}preview.html` }
          : { srcDoc: previewDocument(shown) })}
        // The preview is the person's own page: white, like a browser's.
        className="block h-72 w-full rounded-b-[9px] border-t bg-white [color-scheme:light]"
      />
    </>
  );
}

function Workspace({
  task,
  initialMode: askedMode,
  resumed,
}: {
  task: Task;
  initialMode: Mode;
  // An interview that was under way when the page was left or refreshed.
  resumed: Run | null;
}) {
  const initialMode: Mode = resumed ? "INTERVIEW" : askedMode;
  const initial = (mode: Mode) =>
    (mode === "PRACTICE" && readDraft(`react:${task.id}`)) || task.starter;

  const [mode, setMode] = useState<Mode>(initialMode);
  const [code, setCode] = useState(() => resumed?.code.react || initial(initialMode));
  const [startedAt, setStartedAt] = useState<number | null>(() =>
    resumed ? resumed.startedAt : initialMode === "INTERVIEW" ? null : Date.now(),
  );
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState(false);
  // Nothing can be handed in before it can be written.
  const [writable, setWritable] = useState(false);
  const markWritable = useCallback(() => setWritable(true), []);
  const [result, setResult] = useState<TaskReview | null>(null);
  const [timeRanOut, setTimeRanOut] = useState(false);
  const autoSubmitted = useRef(false);
  // Names the finished interview in the address, so a refresh opens it again.
  const [, setParams] = useSearchParams();

  // A saved draft is not run until asked: the preview stops runaway loops, but
  // other heavy code in it could still freeze the tab on every visit.
  const [previewOn, setPreviewOn] = useState(() => code === task.starter);

  const interview = mode === "INTERVIEW";
  const waiting = interview && startedAt === null;
  const finished = interview && result !== null;
  const remaining = startedAt
    ? Math.max(0, task.minutes * 60 - Math.floor((now - startedAt) / 1000))
    : task.minutes * 60;

  useEffect(() => {
    if (finished) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [finished]);

  // Kept with its clock, so a refresh does not end the interview.
  const keepRun = (startedAt: number | null, code: string) =>
    startedAt !== null &&
    saveRun("react", task.id, {
      startedAt,
      language: "react",
      code: { react: code },
      title: task.title,
      minutes: task.minutes,
    });

  const edit = (next: string) => {
    setCode(next);
    setPreviewOn(true);
    if (!interview) saveDraft(`react:${task.id}`, next);
    else keepRun(startedAt, next);
  };

  const restart = (next: Mode) => {
    saveRun("react", task.id, null);
    setParams({}, { replace: true });
    setMode(next);
    setCode(initial(next));
    setPreviewOn(initial(next) === task.starter);
    setResult(null);
    setStartedAt(next === "INTERVIEW" ? null : Date.now());
    setNow(Date.now());
    autoSubmitted.current = false;
  };

  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);

  const submit = useCallback(async () => {
    setBusy(true);
    setResult(null);
    try {
      const limit = mode === "INTERVIEW" ? task.minutes * 60 : 86400;
      const timeTakenSeconds = Math.min(
        limit,
        startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0,
      );
      setTimeRanOut(timeTakenSeconds === limit);
      const reviewed = await frontendApi.submit(task.id, {
        mode,
        code,
        timeTakenSeconds,
      });
      setResult(reviewed);
      if (mode === "INTERVIEW") {
        saveRun("react", task.id, null);
        // Not when the page was left meanwhile: this would come back to it.
        if (here.current && reviewed.attemptId) {
          setParams({ attempt: reviewed.attemptId }, { replace: true });
        }
      }
    } catch (error) {
      // The API client shows the message.
      console.error(error);
    } finally {
      setBusy(false);
    }
  }, [task.id, task.minutes, mode, code, startedAt, setParams]);

  // Time up submits whatever is there, once.
  useEffect(() => {
    if (!interview || waiting || finished || remaining > 0) return;
    if (autoSubmitted.current || busy) return;
    autoSubmitted.current = true;
    submit();
  }, [interview, waiting, finished, remaining, busy, submit]);

  return (
    <>
      <PageHeader title={task.title} back={BACK}>
        <p className={`capitalize ${muted}`}>{task.difficulty}, React</p>
      </PageHeader>

      <div className={pageBody}>
        <div
          className={
            waiting
              ? "max-w-2xl"
              : "grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
          }
        >
          {!waiting && (
            <div className="min-w-0 space-y-6">
              <section className={`space-y-4 ${card}`}>
                <p className={`leading-relaxed ${text}`}>{task.statement}</p>
                <div className="space-y-1">
                  <h2 className={sectionTitle}>Requirements</h2>
                  <ul className={`list-disc space-y-1 pl-5 ${text}`}>
                    {task.requirements.map((requirement) => (
                      <li key={requirement}>{requirement}</li>
                    ))}
                  </ul>
                </div>
                <p className={`text-sm ${muted}`}>
                  Name your component App. Hooks such as useState are already in
                  scope, so no imports are needed.
                </p>
              </section>
              {!interview && !!task.attempts?.length && (
                <AttemptTable attempts={task.attempts} />
              )}
            </div>
          )}

          <div className="min-w-0 space-y-6">
            <section aria-label="Editor" className="rounded-xl border">
              <div className="flex flex-wrap items-center gap-2 p-3">
                <select
                  aria-label="Mode"
                  value={mode}
                  disabled={busy || (interview && !waiting && !finished)}
                  onChange={(e) => restart(e.target.value as Mode)}
                  className={field}
                >
                  <option value="PRACTICE">Practice, untimed</option>
                  <option value="INTERVIEW">
                    Interview, {task.minutes} minutes
                  </option>
                </select>
                {interview && !waiting && !finished && (
                  <span
                    role="timer"
                    className={`ml-auto text-lg font-semibold tabular-nums ${
                      remaining < 60 ? "text-danger" : text
                    }`}
                  >
                    {clock(remaining)} left
                  </span>
                )}
              </div>

              {waiting ? (
                <div className="space-y-3 border-t p-3 sm:p-[18px]">
                  <p className={text}>
                    You have {task.minutes} minutes and one submission. The task
                    appears when you start.
                  </p>
                  <button
                    className={primaryButton}
                    onClick={() => {
                      const start = Date.now();
                      setStartedAt(start);
                      setNow(start);
                      keepRun(start, code);
                    }}
                  >
                    Start the interview
                  </button>
                </div>
              ) : (
                <>
                  <CodeEditor
                    language="javascript"
                    value={code}
                    onChange={edit}
                    onReady={markWritable}
                    readOnly={finished}
                  />
                  <div className="flex flex-wrap items-center gap-2 p-3">
                    <button
                      className={primaryButton}
                      disabled={busy || finished || !writable || !code.trim()}
                      onClick={submit}
                    >
                      {busy ? "Reviewing..." : "Submit for review"}
                    </button>
                    {finished && (
                      <button
                        className={button}
                        onClick={() => restart("INTERVIEW")}
                      >
                        New interview
                      </button>
                    )}
                  </div>
                </>
              )}
            </section>

            {finished && timeRanOut && (
              <p role="status" className={text}>
                The time ran out, so your code was handed in as it was.
              </p>
            )}
            {result && <ReviewCard solved={result.solved} review={result.review} />}
            {finished && result.attemptId && (
              <p className={`text-sm ${text}`}>
                This interview is saved.{" "}
                <Link to={`/attempts/${result.attemptId}`} className={link}>
                  Open the saved copy
                </Link>{" "}
                or find it later under Reports.
              </p>
            )}

            {!waiting && (
              <section aria-labelledby="preview" className="rounded-xl border">
                <h2 id="preview" className={`px-3 py-3 ${sectionTitle}`}>
                  Live preview
                </h2>
                {previewOn ? (
                  <Preview code={code} />
                ) : (
                  <div className="border-t p-3">
                    <button
                      className={button}
                      onClick={() => setPreviewOn(true)}
                    >
                      Run my saved draft
                    </button>
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export default function FrontendTask() {
  const { taskId = "" } = useParams();
  const location = useLocation();
  const initialMode: Mode =
    location.state?.mode === "INTERVIEW" ? "INTERVIEW" : "PRACTICE";
  // Read once, on arrival: a finished interview to show instead of a new start.
  const [params] = useSearchParams();
  const [finished] = useState(() => params.get("attempt"));
  const [task, setTask] = useState<Task | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    frontendApi
      .get(taskId)
      .then(setTask)
      .catch(() => setFailed(true));
  }, [taskId, attempt]);

  if (finished) {
    return <Navigate to={`/attempts/${encodeURIComponent(finished)}`} replace />;
  }

  if (!failed && task && task.id === taskId) {
    return (
      <Workspace
        key={task.id}
        task={task}
        initialMode={initialMode}
        resumed={readRun("react", task.id)}
      />
    );
  }

  return (
    <>
      <PageHeader title="React task" back={BACK} />
      <div className={pageBody}>
        {failed ? (
          <div className="rounded-xl border p-5">
            <LoadError
              message="We couldn't load this task."
              retry={() => {
                setFailed(false);
                setAttempt((n) => n + 1);
              }}
            >
              <Link to="/mocks/coding" className={buttonLink}>
                All problems
              </Link>
            </LoadError>
          </div>
        ) : (
          <div className="rounded-xl border p-5">
            <Skeleton label="Loading task" lines={5} />
          </div>
        )}
      </div>
    </>
  );
}
