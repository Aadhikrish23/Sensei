import { useEffect, useState } from "react";
import courseApi, { type Item, type Lesson, type QuizResult } from "../../api/course.api";
import LoadError from "../ui/LoadError";
import Skeleton from "../ui/Skeleton";
import { button, muted, primaryButton } from "../ui/styles";

// Handing in is the only time the answers are seen; the server marks it.
export default function QuizView({
  itemId,
  item,
  onGraded,
  onNext,
}: {
  itemId: string;
  item: Item;
  // The course has changed (the quiz may now be done).
  onGraded: () => void;
  onNext: () => void;
}) {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>([]);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let current = true;
    courseApi
      .lesson(itemId)
      .then((loaded) => {
        if (!current) return;
        setLesson(loaded);
        setAnswers(loaded.quiz.map(() => null));
      })
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [itemId, attempt]);

  if (failed) {
    return (
      <LoadError
        message="We couldn't load this quiz."
        retry={() => {
          setFailed(false);
          setAttempt((n) => n + 1);
        }}
      />
    );
  }
  if (!lesson) return <Skeleton label="Loading quiz" lines={6} />;

  const complete = answers.every((a) => a !== null);
  const best = item.data?.score;

  const submit = async () => {
    setBusy(true);
    try {
      setResult(await courseApi.quiz(item.id, answers as number[]));
      onGraded();
    } catch (error) {
      // The API client shows the message.
      console.error(error);
    } finally {
      setBusy(false);
    }
  };

  const retry = () => {
    setAnswers(lesson.quiz.map(() => null));
    setResult(null);
  };

  return (
    <section className="flex flex-col gap-6" aria-labelledby="quiz-title">
      <header className="space-y-2">
        <p className={muted}>Quiz, {lesson.quiz.length} questions</p>
        <h2 id="quiz-title" className="text-[32px] font-semibold leading-tight tracking-tight">
          {lesson.title}: check yourself
        </h2>
        <p className="text-[17px] leading-relaxed">
          Get at least three quarters right to finish this step. You can try again as often as you like.
          {typeof best === "number" && item.data?.total ? (
            <span className={muted}>
              {" "}
              Your best so far: {best} of {item.data.total}.
            </span>
          ) : null}
        </p>
      </header>

      {result && (
        <p
          role="status"
          className={`rounded-xl border px-5 py-4 text-[15px] ${
            result.passed ? "border-accent" : ""
          }`}
        >
          <span className="font-semibold">
            {result.score} of {result.total} right.
          </span>{" "}
          {result.passed
            ? "Passed. This step is done."
            : "Not quite. Read the explanations, then try again."}
        </p>
      )}

      <ol className="flex flex-col gap-5">
        {lesson.quiz.map((question, qi) => {
          const graded = result?.results[qi];
          return (
            <li key={qi}>
              <fieldset className="min-w-0 space-y-3 rounded-xl border p-4 sm:p-5" disabled={!!result || busy}>
                <legend className="px-1 font-medium leading-relaxed">
                  {qi + 1}. {question.q}
                </legend>
                <div className="space-y-1.5">
                  {question.options.map((option, oi) => {
                    const chosen = answers[qi] === oi;
                    const right = graded && oi === graded.answer;
                    const wrong = graded && chosen && !graded.correct;
                    return (
                      <label
                        key={oi}
                        className={`flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border px-3 py-2.5 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent ${
                          right
                            ? "border-accent"
                            : wrong
                              ? "border-danger"
                              : chosen
                                ? "border-fg bg-raised"
                                : "border-line hover:bg-raised"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`q${qi}`}
                          checked={chosen}
                          onChange={() =>
                            setAnswers(answers.map((a, i) => (i === qi ? oi : a)))
                          }
                          className="mt-1 accent-[#c8f542]"
                        />
                        <span className="min-w-0 [overflow-wrap:anywhere]">
                          {option}
                          {right && <span className="sr-only"> (correct answer)</span>}
                          {wrong && <span className="sr-only"> (your answer, wrong)</span>}
                        </span>
                      </label>
                    );
                  })}
                </div>
                {graded && <p className={`text-[15px] leading-relaxed ${muted}`}>{graded.why}</p>}
              </fieldset>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-wrap items-center gap-3 border-t pt-5">
        {!result ? (
          <button
            type="button"
            className={primaryButton}
            disabled={!complete || busy}
            onClick={submit}
          >
            {busy ? "Checking..." : "Check my answers"}
          </button>
        ) : (
          <>
            {result.passed ? (
              <button type="button" className={primaryButton} onClick={onNext}>
                Next: practice
              </button>
            ) : (
              <button type="button" className={primaryButton} onClick={retry}>
                Try again
              </button>
            )}
            {!result.passed && (
              <button type="button" className={button} onClick={onNext}>
                Skip to practice
              </button>
            )}
          </>
        )}
        {!result && !complete && (
          <span className={`text-sm ${muted}`}>Answer every question to check.</span>
        )}
      </div>
    </section>
  );
}
