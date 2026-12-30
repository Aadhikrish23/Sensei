import { useCallback, useEffect, useRef, useState } from "react";
import {
  Link,
  Navigate,
  useLocation,
  useParams,
  useSearchParams,
} from "react-router-dom";
import problemApi, {
  type Mode,
  type Problem,
  type Submission,
} from "../api/problem.api";
import {
  RuntimeUnavailable,
  runCode,
  sameValue,
  type Language,
  type RunOutput,
} from "../lib/sandbox/runCode";
import AttemptTable from "../components/code/AttemptTable";
import CodeEditor from "../components/code/CodeEditor";
import FollowUps from "../components/code/FollowUps";
import ComplexityPanel from "../components/code/ComplexityPanel";
import ConfirmButton from "../components/ui/ConfirmButton";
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
import {
  readDraft,
  readLanguage,
  readRun,
  saveDraft,
  saveLanguage,
  saveRun,
  type Run,
} from "../utils/saved";

// What the node classes look like, for a problem that uses them.
const NODES = {
  list: "A node is ListNode(val, next).",
  tree: "A node is TreeNode(val, left, right).",
};

// The methods the sample calls use, each with a name for what it is given.
const methodsOf = (problem: Problem) => {
  const found = new Map<string, string>();
  for (const { args } of problem.samples) {
    const [calls, given] = args as [string[], unknown[][]];
    calls.slice(1).forEach((name, i) => {
      const count = given[i + 1].length;
      found.set(name, Array.from({ length: count }, (_, j) => (count === 1 ? "value" : `value${j + 1}`)).join(", "));
    });
  }
  return [...found];
};

const starter = (problem: Problem, language: Language) => {
  const name = problem.entry[language];
  const params = problem.params.join(", ");
  const python = language === "python";
  if (problem.shape?.kind === "class") {
    return python
      ? `class ${name}:\n    def __init__(self):\n        pass\n${methodsOf(problem).map(([m, params]) => `\n    def ${m}(${["self", params].filter(Boolean).join(", ")}):\n        pass\n`).join("")}`
      : `class ${name} {\n  constructor() {}\n${methodsOf(problem).map(([m, params]) => `  ${m}(${params}) {}\n`).join("")}}\n`;
  }
  const kind = problem.shape?.args?.find((k) => k === "list" || k === "tree") as keyof typeof NODES | undefined;
  const note = kind ? `${python ? "#" : "//"} ${NODES[kind]}\n` : "";
  return note + (python
    ? `def ${name}(${params}):\n    pass\n`
    : `function ${name}(${params}) {\n  \n}\n`);
};

// One value of JSON per line, a line for each argument.
const parseInput = (text: string, count: number): unknown[] | null => {
  const lines = text.split("\n").filter((line) => line.trim());
  if (lines.length !== count) return null;
  try {
    return lines.map((line) => JSON.parse(line) as unknown);
  } catch {
    return null;
  }
};

const show = (value: unknown) => JSON.stringify(value);

const BACK = { to: "/mocks/coding", label: "All problems" };
const LANGUAGES: Record<Language, string> = {
  javascript: "JavaScript",
  python: "Python",
};
const codeBlock = "overflow-x-auto rounded-lg border bg-surface p-3 text-sm";

function Workspace({
  problem,
  initialMode: askedMode,
  resumed,
}: {
  problem: Problem;
  initialMode: Mode;
  // An interview that was under way when the page was left or refreshed.
  resumed: Run | null;
}) {
  const initialMode: Mode = resumed ? "INTERVIEW" : askedMode;
  const [mode, setMode] = useState<Mode>(initialMode);
  const [language, setLanguage] = useState<Language>(() =>
    resumed ? (resumed.language === "python" ? "python" : "javascript") : readLanguage(),
  );
  const [code, setCode] = useState(
    () =>
      (resumed
        ? resumed.code[language]
        : initialMode === "PRACTICE" && readDraft(`code:${problem.id}:${language}`)) ||
      starter(problem, language),
  );
  const [startedAt, setStartedAt] = useState<number | null>(() =>
    resumed ? resumed.startedAt : initialMode === "INTERVIEW" ? null : Date.now(),
  );
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState<"run" | "submit" | null>(null);
  // Nothing can be handed in before it can be written.
  const [writable, setWritable] = useState(false);
  const markWritable = useCallback(() => setWritable(true), []);
  const [sampleRun, setSampleRun] = useState<RunOutput[] | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
  // A test of the person's own: the text typed, and what running it gave.
  const [custom, setCustom] = useState(() =>
    problem.samples[0].args.map((a) => show(a)).join("\n"),
  );
  const [customRun, setCustomRun] = useState<RunOutput | "invalid" | null>(null);
  // What was pressed when the language itself could not be loaded.
  const [unavailable, setUnavailable] = useState<"run" | "submit" | null>(null);
  // Names the finished interview in the address, so a refresh opens it again.
  const [, setParams] = useSearchParams();
  const [hints, setHints] = useState(problem.hints);
  // Frozen at submission, while the practice clock keeps running.
  const [taken, setTaken] = useState({ seconds: 0, hints: 0 });
  const [solution, setSolution] = useState<{
    solution: Record<Language, string>;
    // Absent when the server is older than the app.
    idea?: string[];
  } | null>(null);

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
  const timeRanOut = finished && taken.seconds >= problem.minutes * 60;
  const elapsed = startedAt ? Math.floor((now - startedAt) / 1000) : 0;
  const remaining = Math.max(0, problem.minutes * 60 - elapsed);

  useEffect(() => {
    if (finished) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [finished]);

  // Interview code is kept apart from the practice drafts, with its clock, so
  // a refresh does not end the interview.
  const interviewCode = useRef<Record<string, string>>(resumed?.code ?? {});
  const keepRun = (startedAt: number | null, language: Language) =>
    startedAt !== null &&
    saveRun("coding", problem.id, {
      startedAt,
      language,
      code: interviewCode.current,
      title: problem.title,
      minutes: problem.minutes,
    });

  // An interview starts from a blank function.
  const initialCode = (nextMode: Mode, nextLanguage: Language) =>
    (nextMode === "PRACTICE"
      ? readDraft(`code:${problem.id}:${nextLanguage}`)
      : interviewCode.current[nextLanguage]) ||
    starter(problem, nextLanguage);

  const edit = (next: string) => {
    setCode(next);
    if (interview) {
      interviewCode.current = { ...interviewCode.current, [language]: next };
      keepRun(startedAt, language);
    } else saveDraft(`code:${problem.id}:${language}`, next);
  };

  const switchLanguage = (next: Language) => {
    setLanguage(next);
    saveLanguage(next);
    if (interview) keepRun(startedAt, next);
    setCode(initialCode(mode, next));
    setSampleRun(null);
    setCustomRun(null);
    setUnavailable(null);
  };

  const restart = (nextMode: Mode) => {
    interviewCode.current = {};
    saveRun("coding", problem.id, null);
    setParams({}, { replace: true });
    setUnavailable(null);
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
    setUnavailable(null);
    try {
      setSampleRun(
        await runCode(
          language,
          code,
          problem.entry[language],
          problem.samples.map((s) => s.args),
          problem.shape,
        ),
      );
    } catch (error) {
      console.error(error);
      setSampleRun(null);
      if (error instanceof RuntimeUnavailable) setUnavailable("run");
    } finally {
      setBusy(null);
    }
  };

  const runCustom = async () => {
    const input = parseInput(custom, problem.params.length);
    if (!input) return setCustomRun("invalid");
    setBusy("run");
    setUnavailable(null);
    try {
      const [output] = await runCode(language, code, problem.entry[language], [input], problem.shape);
      setCustomRun(output);
    } catch (error) {
      console.error(error);
      setCustomRun(null);
      if (error instanceof RuntimeUnavailable) setUnavailable("run");
    } finally {
      setBusy(null);
    }
  };

  const here = useRef(true);
  useEffect(() => {
    here.current = true;
    return () => {
      here.current = false;
    };
  }, []);

  const submit = useCallback(async () => {
    setBusy("submit");
    setSampleRun(null);
    setUnavailable(null);
    try {
      // An interview's clock stops at its limit, also when the page was closed.
      const timeTakenSeconds = Math.min(
        startedAt ? Math.floor((Date.now() - startedAt) / 1000) : 0,
        mode === "INTERVIEW" ? problem.minutes * 60 : 86400,
      );
      const { inputs } = await problemApi.hiddenInputs(problem.id);
      const outputs = await runCode(
        language,
        code,
        problem.entry[language],
        inputs,
        problem.shape,
      );
      setTaken({ seconds: timeTakenSeconds, hints: hints.length });
      const graded = await problemApi.submit(problem.id, {
        mode,
        language,
        code,
        timeTakenSeconds,
        outputs,
      });
      setSubmission(graded);
      if (mode === "INTERVIEW") {
        saveRun("coding", problem.id, null);
        // Not when the page was left meanwhile: this would come back to it.
        if (here.current) {
          setParams({ attempt: graded.attemptId }, { replace: true });
        }
      }
    } catch (error) {
      console.error(error);
      if (error instanceof RuntimeUnavailable) setUnavailable("submit");
    } finally {
      setBusy(null);
    }
  }, [problem, mode, language, code, startedAt, hints.length, setParams]);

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
      setSolution(await problemApi.solution(problem.id));
    } catch (error) {
      console.error(error);
    }
  };

  const hintLimit = interview ? 1 : problem.hintCount;
  // The complexity answer sits under the run results, away from its button.
  const [complexitySlot, setComplexitySlot] = useState<HTMLElement | null>(
    null,
  );

  return (
    <>
      <PageHeader title={problem.title} back={BACK}>
        <p className={`capitalize ${muted}`}>
          {problem.difficulty}, {problem.topic.toLowerCase()}
        </p>
      </PageHeader>

      <div className={pageBody}>
        <div
          // Side by side, the editor takes both rows and the earlier attempts
          // sit under the problem; stacked, they come after the editor.
          className={
            waiting
              ? "max-w-2xl"
              : "grid items-start gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] xl:grid-rows-[auto_1fr]"
          }
        >
          {!waiting && (
            <div className="min-w-0 space-y-6">
              <section className={`space-y-4 ${card}`}>
                <p className={`leading-relaxed ${text}`}>{problem.statement}</p>

                <div className="space-y-2">
                  <h2 className={sectionTitle}>Examples</h2>
                  {problem.samples.map((sample, i) => (
                    <pre key={i} className={`${codeBlock} ${text}`}>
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
                      {hints.length >= hintLimit
                        ? "No more hints"
                        : "Show a hint"}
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
                    <div className="space-y-3">
                      <pre className={`${codeBlock} ${text}`}>
                        {solution.solution[language]}
                      </pre>
                      {solution.idea && (
                        <>
                          <h2 className={sectionTitle}>Why this works</h2>
                          {solution.idea.map((paragraph) => (
                            <p key={paragraph} className={`leading-relaxed ${text}`}>
                              {paragraph}
                            </p>
                          ))}
                        </>
                      )}
                    </div>
                  )}
                </div>
              </section>

            </div>
          )}

          <div
            className={`min-w-0 space-y-4 ${
              waiting ? "" : "xl:col-start-2 xl:row-span-2 xl:row-start-1"
            }`}
          >
            <section aria-label="Editor" className="rounded-xl border">
              <div className="flex flex-wrap items-center gap-2 p-3">
                <select
                  aria-label="Mode"
                  value={mode}
                  disabled={
                    busy !== null || (interview && !waiting && !finished)
                  }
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
                    You have {problem.minutes} minutes, one hint and one
                    submission. The problem appears when you start. Follow-up
                    questions come after you submit.
                  </p>
                  <button
                    className={primaryButton}
                    onClick={() => {
                      autoSubmitted.current = false;
                      const start = Date.now();
                      setStartedAt(start);
                      setNow(start);
                      keepRun(start, language);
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
                    onReady={markWritable}
                    readOnly={finished}
                  />
                  <div className="flex flex-wrap items-center gap-2 p-3">
                    <button
                      className={button}
                      disabled={busy !== null || finished || !writable}
                      onClick={run}
                    >
                      {busy === "run" ? "Running..." : "Run examples"}
                    </button>
                    <button
                      className={primaryButton}
                      disabled={busy !== null || finished || !writable}
                      onClick={submit}
                    >
                      {busy === "submit" ? "Testing..." : "Submit"}
                    </button>
                    {finished && (
                      <button
                        className={button}
                        onClick={() => restart("INTERVIEW")}
                      >
                        New interview
                      </button>
                    )}
                    {busy && language === "python" && (
                      <span className={`text-sm ${muted}`}>
                        The first Python run downloads the runtime.
                      </span>
                    )}
                    {(!interview ||
                      (finished && answeredAttempt === attemptId)) && (
                      <ComplexityPanel
                        problemId={problem.id}
                        language={language}
                        code={code}
                        slot={complexitySlot}
                      />
                    )}
                  </div>
                </>
              )}
            </section>

            {!waiting && !finished && (
              <details className="rounded-xl border p-3 text-sm">
                <summary className={`cursor-pointer ${text}`}>Your own test</summary>
                <div className="mt-3 space-y-2">
                  <label className={`block ${muted}`} htmlFor="custom-input">
                    One line of JSON for each of: {problem.params.join(", ")}
                  </label>
                  <textarea
                    id="custom-input"
                    value={custom}
                    onChange={(e) => {
                      setCustom(e.target.value);
                      setCustomRun(null);
                    }}
                    rows={problem.params.length + 1}
                    spellCheck={false}
                    className={`w-full font-mono ${field}`}
                  />
                  <button className={button} disabled={busy !== null || !writable} onClick={runCustom}>
                    Run this test
                  </button>
                  <div aria-live="polite">
                    {customRun === "invalid" ? (
                      <p className={text}>
                        Write {problem.params.length === 1 ? "one line" : `${problem.params.length} lines`}, each a JSON value such as [1, 2] or "text".
                      </p>
                    ) : (
                      customRun && (
                        <div className={text}>
                          <p className="break-words font-mono">
                            {customRun.error ?? `returned ${show(customRun.value)}`}
                          </p>
                          {customRun.logs && <pre className={`overflow-x-auto ${muted}`}>{customRun.logs}</pre>}
                        </div>
                      )
                    )}
                  </div>
                </div>
              </details>
            )}

            <div aria-live="polite" className="space-y-3 empty:-mt-4">
              {unavailable && (
                <div role="alert" className={`space-y-1 ${card} ${text}`}>
                  <p className="font-semibold">
                    {LANGUAGES[language]} could not be loaded, so your code did not run
                  </p>
                  <p>
                    Nothing was recorded and your code is kept. Check your
                    connection, then press{" "}
                    {unavailable === "run" ? "Run examples" : "Submit"} again.
                    {interview && " You can still submit after the time is up."}
                  </p>
                </div>
              )}

              {sampleRun?.map((output, i) => {
                const passed =
                  !output.error &&
                  sameValue(output.value, problem.samples[i].expected);
                return (
                  <div key={i} className={`rounded-xl border p-3 text-sm ${text}`}>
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
                <div className={`space-y-2 ${card} ${text}`}>
                  <p className="text-lg font-semibold">
                    {submission.solved ? "Solved. " : "Not solved yet. "}
                    <span className="tabular-nums">
                      {submission.testsPassed} of {submission.testsTotal} hidden
                      tests passed
                    </span>
                  </p>
                  {timeRanOut && (
                    <p>The time ran out, so your code was handed in as it was.</p>
                  )}
                  <p className={`text-sm ${muted}`}>
                    Time taken {clock(taken.seconds)}, hints used {taken.hints}.
                    {submission.solved
                      ? " It will come back for a revisit in four days."
                      : ""}
                    {submission.solved &&
                      submission.inBacklog &&
                      " You used help, so it is in your backlog too, until you solve it without."}
                  </p>
                  {submission.solved && (
                    <p className={`text-sm ${muted}`}>
                      The tests check the answers, not how fast the code would
                      be on large inputs.
                    </p>
                  )}
                  {interview && (
                    <p className="text-sm">
                      This interview is saved.{" "}
                      <Link to={`/attempts/${submission.attemptId}`} className={link}>
                        Open the saved copy
                      </Link>{" "}
                      or find it later under Reports.
                    </p>
                  )}
                  <ul className="divide-y border-t text-sm">
                    {submission.results.map((result, i) => (
                      <li key={i} className="break-words py-1.5">
                        Test {i + 1}:{" "}
                        {result.passed ? "passed" : `failed, ${result.error}`}
                        <span className={`ml-2 ${muted}`}>{result.ms} ms</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div ref={setComplexitySlot} className="!mt-0 [&>div:not(:empty)]:mt-4" />

            {finished && (
              <FollowUps
                key={submission.attemptId}
                attemptId={submission.attemptId}
                onAllAnswered={markAnswered}
              />
            )}
          </div>

          {problem.attempts.length > 0 && !interview && (
            <div className="min-w-0 xl:col-start-1 xl:row-start-2">
              <AttemptTable attempts={problem.attempts} />
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default function CodingProblem() {
  const { problemId = "" } = useParams();
  const location = useLocation();
  const initialMode: Mode =
    location.state?.mode === "INTERVIEW" ? "INTERVIEW" : "PRACTICE";
  // Read once, on arrival: a finished interview to show instead of a new start.
  const [params] = useSearchParams();
  const [finished] = useState(() => params.get("attempt"));
  const [problem, setProblem] = useState<Problem | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    problemApi
      .get(problemId)
      .then(setProblem)
      .catch(() => setFailed(true));
  }, [problemId, attempt]);

  if (finished) {
    return <Navigate to={`/attempts/${encodeURIComponent(finished)}`} replace />;
  }

  // The key resets the editor when the address changes to another problem.
  if (!failed && problem && problem.id === problemId) {
    return (
      <Workspace
        key={problem.id}
        problem={problem}
        initialMode={initialMode}
        resumed={readRun("coding", problem.id)}
      />
    );
  }

  return (
    <>
      <PageHeader title="Coding problem" back={BACK} />
      <div className={pageBody}>
        {failed ? (
          <div className="rounded-xl border p-5">
            <LoadError
              message="We couldn't load this problem."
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
            <Skeleton label="Loading problem" lines={5} />
          </div>
        )}
      </div>
    </>
  );
}
