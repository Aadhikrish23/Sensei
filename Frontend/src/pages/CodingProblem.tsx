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
import PageHeader, { pageBody } from "../components/PageHeader";
import LoadError from "../components/ui/LoadError";
import Skeleton from "../components/ui/Skeleton";
import Table, { Cell, Row } from "../components/ui/Table";
import {
  button,
  buttonLink,
  card,
  field,
  muted,
  primaryButton,
  quietButton,
  text,
  sectionTitle,
} from "../components/ui/styles";
import { formatDate } from "../utils/date";
import { readLanguage, readRun, saveLanguage, saveRun, type Run } from "../utils/saved";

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

const BACK = { to: "/mocks/coding", label: "All problems" };
const LANGUAGES: Record<Language, string> = {
  javascript: "JavaScript",
  python: "Python",
};
// Earlier attempts shown before "Show all".
const RECENT = 3;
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
        : initialMode === "PRACTICE" && readDraft(problem.id, language)) ||
      starter(problem, language),
  );
  const [startedAt, setStartedAt] = useState<number | null>(() =>
    resumed ? resumed.startedAt : initialMode === "INTERVIEW" ? null : Date.now(),
  );
  const [now, setNow] = useState(Date.now);
  const [busy, setBusy] = useState<"run" | "submit" | null>(null);
  const [sampleRun, setSampleRun] = useState<RunOutput[] | null>(null);
  const [submission, setSubmission] = useState<Submission | null>(null);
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
    saveRun("coding", problem.id, { startedAt, language, code: interviewCode.current });

  // An interview starts from a blank function.
  const initialCode = (nextMode: Mode, nextLanguage: Language) =>
    (nextMode === "PRACTICE"
      ? readDraft(problem.id, nextLanguage)
      : interviewCode.current[nextLanguage]) ||
    starter(problem, nextLanguage);

  const edit = (next: string) => {
    setCode(next);
    if (interview) {
      interviewCode.current = { ...interviewCode.current, [language]: next };
      keepRun(startedAt, language);
    } else saveDraft(problem.id, language, next);
  };

  const switchLanguage = (next: Language) => {
    setLanguage(next);
    saveLanguage(next);
    if (interview) keepRun(startedAt, next);
    setCode(initialCode(mode, next));
    setSampleRun(null);
  };

  const restart = (nextMode: Mode) => {
    interviewCode.current = {};
    saveRun("coding", problem.id, null);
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
      );
      setTaken({ seconds: timeTakenSeconds, hints: hints.length });
      setSubmission(
        await problemApi.submit(problem.id, {
          mode,
          language,
          code,
          timeTakenSeconds,
          outputs,
        }),
      );
      if (mode === "INTERVIEW") saveRun("coding", problem.id, null);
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
      setSolution(await problemApi.solution(problem.id));
    } catch (error) {
      console.error(error);
    }
  };

  const hintLimit = interview ? 1 : problem.hintCount;
  const [allAttempts, setAllAttempts] = useState(false);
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
                    readOnly={finished}
                  />
                  <div className="flex flex-wrap items-center gap-2 p-3">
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

            <div aria-live="polite" className="space-y-3 empty:-mt-4">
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
                  <p className={`text-sm ${muted}`}>
                    Time taken {clock(taken.seconds)}, hints used {taken.hints}.
                    {submission.solved
                      ? " It will come back for a revisit in four days."
                      : ""}
                  </p>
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
              <Table
                title="Earlier attempts"
                columns={["Date", "Tests", "Time", "Details"]}
                footer={
                  problem.attempts.length > RECENT && (
                    <button
                      type="button"
                      className={`${quietButton} -mx-3`}
                      aria-expanded={allAttempts}
                      onClick={() => setAllAttempts(!allAttempts)}
                    >
                      {allAttempts
                        ? "Show fewer"
                        : `Show all ${problem.attempts.length} attempts`}
                    </button>
                  )
                }
              >
                {problem.attempts
                  .slice(0, allAttempts ? undefined : RECENT)
                  .map((a) => (
                    <Row key={a.id}>
                      <Cell kind="main" className="tabular-nums">
                        {formatDate(a.createdAt)}
                      </Cell>
                      <Cell kind="detail" className="tabular-nums">
                        {a.testsPassed}/{a.testsTotal}
                        <span className="sm:hidden"> tests</span>
                      </Cell>
                      <Cell className="tabular-nums">
                        {clock(a.timeTakenSeconds)}
                      </Cell>
                      <Cell>
                        {a.hintsUsed} {a.hintsUsed === 1 ? "hint" : "hints"},{" "}
                        {LANGUAGES[a.language]}
                      </Cell>
                    </Row>
                  ))}
              </Table>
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
  const [problem, setProblem] = useState<Problem | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    problemApi
      .get(problemId)
      .then(setProblem)
      .catch(() => setFailed(true));
  }, [problemId, attempt]);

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
