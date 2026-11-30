import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import frontendApi, {
  type Task,
  type TaskReview,
} from "../api/frontendRound.api";
import type { Mode } from "../api/problem.api";
import CodeEditor from "../components/code/CodeEditor";
import { previewDocument } from "../lib/sandbox/preview";
import {
  button,
  divider,
  field,
  link,
  muted,
  primaryButton,
  text,
} from "../components/ui/styles";

// Redraw the preview once typing pauses.
const PREVIEW_DELAY_MS = 700;

// Drafts are a convenience, so blocked storage is ignored.
const draftKey = (id: string) => `sensei-react:${id}`;
const readDraft = (id: string) => {
  try {
    return localStorage.getItem(draftKey(id));
  } catch {
    return null;
  }
};
const saveDraft = (id: string, code: string) => {
  try {
    localStorage.setItem(draftKey(id), code);
  } catch {
    // Nothing to do.
  }
};

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

function Preview({ code }: { code: string }) {
  const [shown, setShown] = useState(code);

  useEffect(() => {
    const timer = setTimeout(() => setShown(code), PREVIEW_DELAY_MS);
    return () => clearTimeout(timer);
  }, [code]);

  return (
    <iframe
      // A new frame each time, so no state or timers carry over.
      key={shown}
      title="Live preview"
      // No "allow-same-origin": the preview cannot touch the app.
      sandbox="allow-scripts allow-forms"
      srcDoc={previewDocument(shown)}
      className={`h-72 w-full rounded-lg border bg-white ${divider}`}
    />
  );
}

function Workspace({ task, initialMode }: { task: Task; initialMode: Mode }) {
  const initial = (mode: Mode) =>
    (mode === "PRACTICE" && readDraft(task.id)) || task.starter;

  const [mode, setMode] = useState<Mode>(initialMode);
  const [code, setCode] = useState(() => initial(initialMode));
  const [startedAt, setStartedAt] = useState<number | null>(() =>
    initialMode === "INTERVIEW" ? null : Date.now(),
  );
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<TaskReview | null>(null);
  const autoSubmitted = useRef(false);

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

  const edit = (next: string) => {
    setCode(next);
    setPreviewOn(true);
    if (!interview) saveDraft(task.id, next);
  };

  const restart = (next: Mode) => {
    setMode(next);
    setCode(initial(next));
    setPreviewOn(initial(next) === task.starter);
    setResult(null);
    setStartedAt(next === "INTERVIEW" ? null : Date.now());
    setNow(Date.now());
    autoSubmitted.current = false;
  };

  const submit = useCallback(async () => {
    setBusy(true);
    setResult(null);
    try {
      setResult(
        await frontendApi.submit(task.id, {
          mode,
          code,
          timeTakenSeconds: Math.min(
            86400,
            startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0,
          ),
        }),
      );
    } catch (error) {
      // The API client shows the message.
      console.error(error);
    } finally {
      setBusy(false);
    }
  }, [task.id, mode, code, startedAt]);

  // Time up submits whatever is there, once.
  useEffect(() => {
    if (!interview || waiting || finished || remaining > 0) return;
    if (autoSubmitted.current || busy) return;
    autoSubmitted.current = true;
    submit();
  }, [interview, waiting, finished, remaining, busy, submit]);

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="min-w-0 space-y-5">
        <div className="space-y-2">
          <Link to="/mocks/coding" className={`text-sm ${link}`}>
            All problems
          </Link>
          <h1 className={`break-words text-3xl font-bold ${text}`}>
            {task.title}
          </h1>
          <p className={`text-sm capitalize ${muted}`}>
            {task.difficulty}, React
          </p>
        </div>

        {!waiting && (
          <>
            <p className={text}>{task.statement}</p>
            <div>
              <h2 className={`font-semibold ${text}`}>Requirements</h2>
              <ul className={`list-disc pl-5 ${text}`}>
                {task.requirements.map((requirement) => (
                  <li key={requirement}>{requirement}</li>
                ))}
              </ul>
            </div>
            <p className={`text-sm ${muted}`}>
              Name your component App. Hooks such as useState are already in
              scope, so no imports are needed.
            </p>
          </>
        )}

        {result && (
          <div role="status" className={`space-y-3 ${text}`}>
            <p className="text-lg font-semibold">
              {result.solved ? "Passed" : "Not passed yet"}
            </p>
            <p className="tabular-nums">
              Correctness {result.review.correctness}/10, structure{" "}
              {result.review.structure}/10, accessibility{" "}
              {result.review.accessibility}/10
            </p>
            <ul className="text-sm">
              {result.review.requirements.map((r) => (
                <li key={r.text}>
                  <span className="font-semibold">
                    {r.met ? "Met" : "Not met"}:{" "}
                  </span>
                  {r.text}
                </li>
              ))}
            </ul>
            {result.review.strengths.length > 0 && (
              <p className="text-sm">
                Went well: {result.review.strengths.join(" ")}
              </p>
            )}
            {result.review.problems.length > 0 && (
              <p className="text-sm">
                To fix: {result.review.problems.join(" ")}
              </p>
            )}
            <p className={`text-sm ${muted}`}>
              This is an AI reading of your code, not an automated test.
            </p>
          </div>
        )}
      </div>

      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Mode"
            value={mode}
            disabled={busy || (interview && !waiting && !finished)}
            onChange={(e) => restart(e.target.value as Mode)}
            className={field}
          >
            <option value="PRACTICE">Practice, untimed</option>
            <option value="INTERVIEW">Interview, {task.minutes} minutes</option>
          </select>
          {interview && !waiting && !finished && (
            <span
              role="timer"
              className={`ml-auto text-lg font-semibold tabular-nums ${
                remaining < 60 ? "text-red-700 dark:text-red-400" : text
              }`}
            >
              {clock(remaining)} left
            </span>
          )}
        </div>

        {waiting ? (
          <div className="space-y-3">
            <p className={text}>
              You have {task.minutes} minutes and one submission. The task
              appears when you start.
            </p>
            <button
              className={primaryButton}
              onClick={() => {
                setStartedAt(Date.now());
                setNow(Date.now());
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
              readOnly={finished}
            />
            <div className="flex flex-wrap gap-2">
              <button
                className={primaryButton}
                disabled={busy || finished || !code.trim()}
                onClick={submit}
              >
                {busy ? "Reviewing..." : "Submit for review"}
              </button>
              {finished && (
                <button className={button} onClick={() => restart("INTERVIEW")}>
                  New interview
                </button>
              )}
            </div>
            <h2 className={`font-semibold ${text}`}>Live preview</h2>
            {previewOn ? (
              <Preview code={code} />
            ) : (
              <button className={button} onClick={() => setPreviewOn(true)}>
                Run my saved draft
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function FrontendTask() {
  const { taskId = "" } = useParams();
  const location = useLocation();
  const initialMode: Mode =
    location.state?.mode === "INTERVIEW" ? "INTERVIEW" : "PRACTICE";
  const [task, setTask] = useState<Task | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    frontendApi
      .get(taskId)
      .then(setTask)
      .catch(() => setFailed(true));
  }, [taskId]);

  if (failed) {
    return (
      <p role="alert" className={text}>
        We couldn't load this task.{" "}
        <Link to="/mocks/coding" className={link}>
          All problems
        </Link>
      </p>
    );
  }

  return task && task.id === taskId ? (
    <Workspace key={task.id} task={task} initialMode={initialMode} />
  ) : (
    <p role="status" className={muted}>
      Loading...
    </p>
  );
}
