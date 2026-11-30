import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import problemApi, {
  type Mode,
  type Problem,
  type Submission,
} from "../api/problem.api";
import {
  runCode,
  sameValue,
  type Language,
  type RunOutput,
} from "../lib/sandbox/runCode";
import CodeEditor from "../components/code/CodeEditor";
import FollowUps from "../components/code/FollowUps";
import ComplexityPanel from "../components/code/ComplexityPanel";
import ConfirmButton from "../components/ui/ConfirmButton";
import {
  button,
  divider,
  field,
  link,
  muted,
  primaryButton,
  text,
} from "../components/ui/styles";

const starter = (problem: Problem, language: Language) => {
  const name = problem.entry[language];
  const params = problem.params.join(", ");
  return language === "python"
    ? `def ${name}(${params}):\n    pass\n`
    : `function ${name}(${params}) {\n  \n}\n`;
};

// Drafts are a convenience, so a blocked or full storage is ignored.
const draftKey = (id: string, language: Language) =>
  `sensei-code:${id}:${language}`;

const readDraft = (id: string, language: Language) => {
  try {
    return localStorage.getItem(draftKey(id, language));
  } catch {
    return null;
  }
};

const saveDraft = (id: string, language: Language, code: string) => {
  try {
    localStorage.setItem(draftKey(id, language), code);
  } catch {
    // Nothing to do.
  }
};

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

const show = (value: unknown) => JSON.stringify(value);

function Workspace({
  problem,
  initialMode,
}: {
  problem: Problem;
  initialMode: Mode;
}) {
  const [mode, setMode] = useState<Mode>(initialMode);
  const [language, setLanguage] = useState<Language>("javascript");
  const [code, setCode] = useState(
    () =>
      (initialMode === "PRACTICE" && readDraft(problem.id, "javascript")) ||
      starter(problem, "javascript"),
  );
  const [startedAt, setStartedAt] = useState<number | null>(() =>
    initialMode === "INTERVIEW" ? null : Date.now(),
  );
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState<"run" | "submit" | null>(null);
  const [sampleRun, setSampleRun] = useState<RunOutput[] | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [hints, setHints] = useState(problem.hints);
  // Frozen at submission, while the practice clock keeps running.
  const [taken, setTaken] = useState({ seconds: 0, hints: 0 });
  const [solution, setSolution] = useState<Record<Language, string> | null>(
    null,
  );

  // One of the follow-up questions asks for the complexity, so in an interview
  // the analysis waits until they are answered.
  const [answeredAttempt, setAnsweredAttempt] = useState<string | null>(null);
  const attemptId = submission?.attemptId ?? null;
  const markAnswered = useCallback(
    () => setAnsweredAttempt(attemptId),
    [attemptId],
  );

  const interview = mode === "INTERVIEW";
  // An interview waits for the candidate to start the clock.
  const waiting = interview && startedAt === null;
  // One submission ends an interview.
  const finished = interview && submission !== null;
  const elapsed = startedAt ? Math.floor((now - startedAt) / 1000) : 0;
  const remaining = Math.max(0, problem.minutes * 60 - elapsed);

  useEffect(() => {
    if (finished) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [finished]);

  // Interview code lives only in memory, apart from the practice drafts.
  const interviewCode = useRef<Partial<Record<Language, string>>>({});

  // An interview starts from a blank function.
  const initialCode = (nextMode: Mode, nextLanguage: Language) =>
    (nextMode === "PRACTICE"
      ? readDraft(problem.id, nextLanguage)
      : interviewCode.current[nextLanguage]) ||
    starter(problem, nextLanguage);

  const edit = (next: string) => {
    setCode(next);
    if (interview) interviewCode.current[language] = next;
    else saveDraft(problem.id, language, next);
  };

  const switchLanguage = (next: Language) => {
    setLanguage(next);
    setCode(initialCode(mode, next));
    setSampleRun(null);
  };

  const restart = (nextMode: Mode) => {
    interviewCode.current = {};
    setSolution(null);
    setMode(nextMode);
    setCode(initialCode(nextMode, language));
    setSubmission(null);
    setSampleRun(null);
    setStartedAt(nextMode === "INTERVIEW" ? null : Date.now());
    setNow(Date.now());
  };

  const run = async () => {
    setBusy("run");
    setSubmission(null);
    setSampleRun(
      await runCode(
        language,
        code,
        problem.entry[language],
        problem.samples.map((s) => s.args),
      ),
    );
    setBusy(null);
  };

  const submit = useCallback(async () => {
    setBusy("submit");
    setSampleRun(null);
    try {
      const timeTakenSeconds = startedAt
        ? Math.floor((Date.now() - startedAt) / 1000)
        : 0;
      const { inputs } = await problemApi.hiddenInputs(problem.id);
      const outputs = await runCode(
        language,
        code,
        problem.entry[language],
        inputs,
      );
      setTaken({ seconds: timeTakenSeconds, hints: hints.length });
      setSubmission(
        await problemApi.submit(problem.id, {
          mode,
          language,
          code,
          timeTakenSeconds: Math.min(timeTakenSeconds, 86400),
          outputs,
        }),
      );
    } catch (error) {
      console.error(error);
    } finally {
      setBusy(null);
    }
  }, [problem, mode, language, code, startedAt, hints.length]);

  // Time up submits whatever is there, once.
  const autoSubmitted = useRef(false);
  useEffect(() => {
    if (!interview || waiting || finished || remaining > 0) return;
    if (autoSubmitted.current || busy) return;
    autoSubmitted.current = true;
    submit();
  }, [interview, waiting, finished, remaining, busy, submit]);

  const askHint = async () => {
    try {
      setHints((await problemApi.hint(problem.id, mode)).hints);
    } catch (error) {
      console.error(error);
    }
  };

  const reveal = async () => {
    try {
      setSolution((await problemApi.solution(problem.id)).solution);
    } catch (error) {
      console.error(error);
    }
  };

  const hintLimit = interview ? 1 : problem.hintCount;

  return (
    <div className="grid gap-8 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <div className="min-w-0 space-y-6">
        <div className="space-y-2">
          <Link to="/mocks/coding" className={`text-sm ${link}`}>
            All problems
          </Link>
          <h1 className={`break-words text-3xl font-bold ${text}`}>
            {problem.title}
          </h1>
          <p className={`text-sm capitalize ${muted}`}>
            {problem.difficulty}, {problem.topic.toLowerCase()}
          </p>
        </div>

        {!waiting && (
          <>
            <p className={`leading-relaxed ${text}`}>{problem.statement}</p>

            <div className="space-y-2">
              <h2 className={`font-semibold ${text}`}>Examples</h2>
              {problem.samples.map((sample, i) => (
                <pre
                  key={i}
                  className={`overflow-x-auto rounded-lg border p-3 text-sm ${divider} ${text}`}
                >
                  {problem.params
                    .map((name, j) => `${name} = ${show(sample.args[j])}`)
                    .join("\n")}
                  {`\nexpected: ${show(sample.expected)}`}
                </pre>
              ))}
            </div>

            <div className="space-y-2">
              {hints.slice(0, hintLimit).map((hint, i) => (
                <p key={i} className={text}>
                  <span className="font-semibold">Hint {i + 1}: </span>
                  {hint}
                </p>
              ))}
              <div className="flex flex-wrap gap-2">
                <button
                  className={button}
                  disabled={hints.length >= hintLimit || finished}
                  onClick={askHint}
                >
                  {hints.length >= hintLimit ? "No more hints" : "Show a hint"}
                </button>
                {(!interview || finished) && !solution && (
                  <ConfirmButton
                    label="Show solution"
                    confirmLabel="Press again to see the answer"
                    onConfirm={reveal}
                  />
                )}
              </div>
              {solution && (
                <pre
                  className={`overflow-x-auto rounded-lg border p-3 text-sm ${divider} ${text}`}
                >
                  {solution[language]}
                </pre>
              )}
            </div>
          </>
        )}

        {problem.attempts.length > 0 && !interview && (
          <div className="space-y-1">
            <h2 className={`font-semibold ${text}`}>Earlier attempts</h2>
            {problem.attempts.map((a) => (
              <p key={a.id} className={`text-sm tabular-nums ${muted}`}>
                {new Date(a.createdAt).toLocaleDateString()}: {a.testsPassed}/
                {a.testsTotal} tests, {clock(a.timeTakenSeconds)},{" "}
                {a.hintsUsed} {a.hintsUsed === 1 ? "hint" : "hints"},{" "}
                {a.language}
              </p>
            ))}
          </div>
        )}
      </div>

      <div className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Mode"
            value={mode}
            disabled={busy !== null || (interview && !waiting && !finished)}
            onChange={(e) => restart(e.target.value as Mode)}
            className={field}
          >
            <option value="PRACTICE">Practice, untimed</option>
            <option value="INTERVIEW">
              Interview, {problem.minutes} minutes
            </option>
          </select>
          <select
            aria-label="Language"
            value={language}
            disabled={busy !== null || finished}
            onChange={(e) => switchLanguage(e.target.value as Language)}
            className={field}
          >
            <option value="javascript">JavaScript</option>
            <option value="python">Python</option>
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
              You have {problem.minutes} minutes, one hint and one submission.
              The problem appears when you start. Follow-up questions come after
              you submit.
            </p>
            <button
              className={primaryButton}
              onClick={() => {
                autoSubmitted.current = false;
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
              language={language}
              value={code}
              onChange={edit}
              readOnly={finished}
            />
            <div className="flex flex-wrap gap-2">
              <button
                className={button}
                disabled={busy !== null || finished}
                onClick={run}
              >
                {busy === "run" ? "Running..." : "Run examples"}
              </button>
              <button
                className={primaryButton}
                disabled={busy !== null || finished}
                onClick={submit}
              >
                {busy === "submit" ? "Testing..." : "Submit"}
              </button>
              {finished && (
                <button className={button} onClick={() => restart("INTERVIEW")}>
                  New interview
                </button>
              )}
              {busy && language === "python" && (
                <span className={`text-sm ${muted}`}>
                  The first Python run downloads the runtime.
                </span>
              )}
            </div>
          </>
        )}

        <div aria-live="polite" className="space-y-3">
          {sampleRun?.map((output, i) => {
            const passed =
              !output.error &&
              sameValue(output.value, problem.samples[i].expected);
            return (
              <div
                key={i}
                className={`rounded-lg border p-3 text-sm ${divider} ${text}`}
              >
                <p className="font-semibold">
                  Example {i + 1}: {passed ? "passed" : "failed"}
                  <span className={`ml-2 font-normal ${muted}`}>
                    {output.ms} ms
                  </span>
                </p>
                {!passed && (
                  <p className="break-words font-mono">
                    {output.error ?? `got ${show(output.value)}`}
                  </p>
                )}
                {output.logs && (
                  <pre className={`overflow-x-auto ${muted}`}>
                    {output.logs}
                  </pre>
                )}
              </div>
            );
          })}

          {submission && (
            <div className={`space-y-2 ${text}`}>
              <p className="text-lg font-semibold">
                {submission.solved ? "Solved. " : "Not solved yet. "}
                <span className="tabular-nums">
                  {submission.testsPassed} of {submission.testsTotal} hidden
                  tests passed
                </span>
              </p>
              <p className={`text-sm ${muted}`}>
                Time taken {clock(taken.seconds)}, hints used {taken.hints}.
                {submission.solved
                  ? " It will come back for a revisit in four days."
                  : ""}
              </p>
              <ul className="text-sm">
                {submission.results.map((result, i) => (
                  <li key={i}>
                    Test {i + 1}:{" "}
                    {result.passed ? "passed" : `failed, ${result.error}`}
                    <span className={`ml-2 ${muted}`}>{result.ms} ms</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {!waiting &&
          (!interview || (finished && answeredAttempt === attemptId)) && (
            <ComplexityPanel
              problemId={problem.id}
              language={language}
              code={code}
            />
          )}

        {finished && (
          <FollowUps
            key={submission.attemptId}
            attemptId={submission.attemptId}
            onAllAnswered={markAnswered}
          />
        )}
      </div>
    </div>
  );
}

export default function CodingProblem() {
  const { problemId = "" } = useParams();
  const location = useLocation();
  const initialMode: Mode =
    location.state?.mode === "INTERVIEW" ? "INTERVIEW" : "PRACTICE";
  const [problem, setProblem] = useState<Problem | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    problemApi
      .get(problemId)
      .then(setProblem)
      .catch(() => setFailed(true));
  }, [problemId]);

  if (failed) {
    return (
      <p role="alert" className={text}>
        We couldn't load this problem.{" "}
        <Link to="/mocks/coding" className={link}>
          All problems
        </Link>
      </p>
    );
  }

  // The key resets the editor when the address changes to another problem.
  return problem && problem.id === problemId ? (
    <Workspace
      key={problem.id}
      problem={problem}
      initialMode={initialMode}
    />
  ) : (
    <p role="status" className={muted}>
      Loading...
    </p>
  );
}
