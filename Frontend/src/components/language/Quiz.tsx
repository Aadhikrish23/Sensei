import { useState, type FormEvent } from "react";
import languageApi, {
  type QuizQuestion,
  type QuizResult,
} from "../../api/language.api";
import { button, muted, primaryButton, text } from "../ui/styles";

export default function Quiz({
  courseId,
  locale,
}: {
  courseId: string;
  locale: string;
}) {
  const [questions, setQuestions] = useState<QuizQuestion[] | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuizResult | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (work: () => Promise<void>) => {
    setBusy(true);
    try {
      await work();
    } catch (error) {
      console.error(error);
    } finally {
      setBusy(false);
    }
  };

  const start = () =>
    run(async () => {
      const data = await languageApi.quiz(courseId);
      setQuestions(data.questions);
      setAnswers({});
      setResult(null);
    });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    run(async () =>
      setResult(
        await languageApi.gradeQuiz(
          courseId,
          Object.entries(answers).map(([cardId, choice]) => ({
            cardId,
            choice,
          })),
        ),
      ),
    );
  };

  if (result) {
    return (
      <div role="status" className={`space-y-3 ${text}`}>
        <p className="text-xl font-semibold tabular-nums">
          {result.score} / 100
        </p>
        <ul className="divide-y border-y [&>li]:py-2">
          {result.results.map((r) => (
            <li key={r.cardId}>
              <span className="font-semibold">
                {r.correct ? "Right" : "Wrong"}:{" "}
              </span>
              <span lang={locale}>{r.front}</span> means {r.answer}
            </li>
          ))}
        </ul>
        <p className={`text-sm ${muted}`}>
          Missed cards come back soon and are added to your backlog.
        </p>
        <button className={button} disabled={busy} onClick={start}>
          New quiz
        </button>
      </div>
    );
  }

  if (!questions) {
    return (
      <div className="space-y-3">
        <p className={text}>
          A multiple-choice test on the cards you have studied.
        </p>
        <button className={primaryButton} disabled={busy} onClick={start}>
          Start quiz
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="max-w-2xl space-y-5">
      {questions.map((question, i) => (
        <fieldset key={question.cardId} className="space-y-2">
          <legend className={`text-base font-medium ${text}`}>
            {i + 1}. <span lang={locale}>{question.front}</span>
          </legend>
          {question.choices.map((choice) => (
            <label key={choice} className={`flex gap-2 ${text}`}>
              <input
                type="radio"
                required
                name={question.cardId}
                checked={answers[question.cardId] === choice}
                onChange={() =>
                  setAnswers((a) => ({ ...a, [question.cardId]: choice }))
                }
              />
              {choice}
            </label>
          ))}
        </fieldset>
      ))}
      <button type="submit" disabled={busy} className={primaryButton}>
        Check answers
      </button>
    </form>
  );
}
