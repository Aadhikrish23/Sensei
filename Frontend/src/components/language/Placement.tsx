import { useState, type FormEvent } from "react";
import languageApi, { type PlacementQuestion } from "../../api/language.api";
import { muted, primaryButton, text } from "../ui/styles";

export default function Placement({
  courseId,
  onLevel,
}: {
  courseId: string;
  onLevel: () => void;
}) {
  const [questions, setQuestions] = useState<PlacementQuestion[] | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<string | null>(null);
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
      const data = await languageApi.startPlacement(courseId);
      setQuestions(data.questions);
      setAnswers({});
      setResult(null);
    });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    run(async () => {
      const outcome = await languageApi.finishPlacement(
        courseId,
        questions!.map((_, i) => answers[i] ?? -1),
      );
      setResult(
        `${outcome.correct} of ${outcome.total} correct. Your level is set to ${outcome.level}.`,
      );
      setQuestions(null);
      onLevel();
    });
  };

  return (
    <div className="max-w-2xl space-y-4">
      {result && (
        <p role="status" className={text}>
          {result}
        </p>
      )}

      {!questions ? (
        <>
          <p className={text}>
            A short multiple-choice check that estimates your starting level.
          </p>
          <button className={primaryButton} disabled={busy} onClick={start}>
            {busy ? "Preparing..." : "Start placement check"}
          </button>
        </>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <p className={muted}>Guessing is fine; leave blank if unsure.</p>
          {questions.map((question, i) => (
            <fieldset key={i} className="space-y-1">
              <legend className={`${text} break-words`}>
                {i + 1}. {question.question}
              </legend>
              {question.choices.map((choice, c) => (
                <label key={c} className={`flex gap-2 ${text}`}>
                  <input
                    type="radio"
                    name={`placement-${i}`}
                    checked={answers[i] === c}
                    onChange={() => setAnswers((a) => ({ ...a, [i]: c }))}
                  />
                  {choice}
                </label>
              ))}
            </fieldset>
          ))}
          <button type="submit" disabled={busy} className={primaryButton}>
            Finish check
          </button>
        </form>
      )}
    </div>
  );
}
