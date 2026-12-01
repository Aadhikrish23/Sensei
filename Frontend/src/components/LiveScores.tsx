import { useSyncExternalStore } from "react";
import { voiceSettings } from "../lib/tts/voices";
import type { AnswerRecord } from "../types/interview.types";
import { answerScore, DIMENSIONS, mean, soFar } from "../utils/score";
import ScoreRow from "./ui/ScoreRow";
import Skeleton from "./ui/Skeleton";
import { button, muted, sectionTitle } from "./ui/styles";

// Average score for each skill the questions have covered.
const bySkill = (records: AnswerRecord[]) => {
  const scores = new Map<string, number[]>();
  for (const record of records) {
    for (const skill of record.skillTags) {
      scores.set(skill, [...(scores.get(skill) ?? []), answerScore(record)]);
    }
  }
  return [...scores].map(([label, values]) => ({
    label,
    score: mean(values),
  }));
};

const column = "min-w-0 flex-[2_1_300px] self-start rounded-xl border";

// How the answers so far have scored, with advice on the last one.
export default function LiveScores({
  records,
  failed,
  onRetry,
}: {
  // Null until they have been fetched.
  records: AnswerRecord[] | null;
  failed: boolean;
  onRetry: () => void;
}) {
  const { hideScores } = useSyncExternalStore(
    voiceSettings.subscribe,
    voiceSettings.get,
  );
  const last = records?.at(-1);

  if (!records) {
    return (
      <aside aria-label="Your scores so far" className={`${column} p-[18px]`}>
        {failed ? (
          <div role="alert" className="space-y-3">
            <p>Your scores didn't load.</p>
            <button type="button" className={button} onClick={onRetry}>
              Try again
            </button>
          </div>
        ) : (
          <Skeleton label="Loading your scores" lines={4} />
        )}
      </aside>
    );
  }

  if (!last) {
    return (
      <aside aria-label="Your scores so far" className={`${column} p-[18px]`}>
        <h2 className={sectionTitle}>No scores yet</h2>
        <p className={`mt-2 ${muted}`}>
          Scores and advice appear here after your first answer. An AI scores
          each answer.
        </p>
      </aside>
    );
  }

  const advice = [
    { title: "Went well", points: last.strengths },
    { title: "Missing", points: last.weaknesses },
    { title: "Try next time", points: last.improvements },
  ].filter(({ points }) => points.length);

  return (
    <aside aria-label="Your scores so far" className={column}>
      <div
        className={`flex flex-wrap items-start justify-between gap-3 p-[18px] ${hideScores ? "" : "border-b"}`}
      >
        <div>
          <h2 className={sectionTitle}>
            {hideScores
              ? "Your scores are hidden"
              : `So far, ${records.length} ${records.length === 1 ? "answer" : "answers"}`}
          </h2>
          {!hideScores && (
            <p className="mt-1">
              <span className="text-4xl font-semibold tabular-nums tracking-tight">
                {soFar(records)}
              </span>{" "}
              <span className={`ml-1 ${muted}`}>of 100</span>
            </p>
          )}
        </div>
        <button
          type="button"
          className={button}
          onClick={() => voiceSettings.set({ hideScores: !hideScores })}
        >
          {hideScores ? "Show scores" : "Hide scores"}
        </button>
      </div>

      {!hideScores && (
        <>
          <div className="space-y-2.5 border-b p-[18px]">
            <h3 className="font-semibold">How you answered (out of 10)</h3>
            <ul className="space-y-2.5">
              {DIMENSIONS.map(({ key, label }) => (
                <ScoreRow
                  key={key}
                  label={label}
                  score={mean(records.map((record) => record[key]))}
                />
              ))}
            </ul>
            <div className="pt-2.5">
              <h3 className="font-semibold">By question topic (out of 10)</h3>
              <p className={muted}>
                Overall score of the answers on each topic.
              </p>
            </div>
            <ul className="space-y-2.5">
              {bySkill(records).map(({ label, score }) => (
                <ScoreRow key={label} label={label} score={score} />
              ))}
            </ul>
          </div>

          <div className="space-y-2 p-[18px]">
            <div className="space-y-2">
              <h3
                id="answer-feedback"
                tabIndex={-1}
                className="scroll-mt-20 font-semibold"
              >
                Feedback on answer {last.questionNumber}
              </h3>
              {advice.map(({ title, points }) => (
                <div key={title}>
                  <p className={muted}>{title}:</p>
                  <ul className="list-disc pl-5">
                    {points.map((point, i) => (
                      <li key={i}>{point}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <p className={`pt-2 ${muted}`}>
              An AI scores each answer. The final report may weigh them
              differently.
            </p>
          </div>
        </>
      )}
    </aside>
  );
}
