import { useSyncExternalStore } from "react";
import { voiceSettings } from "../lib/tts/voices";
import type { AnswerRecord } from "../types/interview.types";
import { button, divider, muted, text } from "./ui/styles";

const DIMENSIONS = [
  { key: "technical", label: "Technical" },
  { key: "depth", label: "Depth" },
  { key: "communication", label: "Communication" },
  { key: "relevance", label: "Relevance" },
] as const;

const mean = (values: number[]) =>
  values.reduce((sum, value) => sum + value, 0) / values.length;

const answerScore = (record: AnswerRecord) =>
  mean(DIMENSIONS.map(({ key }) => record[key]));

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

function Bar({ label, score }: { label: string; score: number }) {
  return (
    <li className="space-y-1">
      <div className="flex justify-between gap-3 text-sm">
        <span className="break-words">{label}</span>
        <span className="tabular-nums">{score.toFixed(1)} / 10</span>
      </div>
      <div
        aria-hidden="true"
        className={`h-1.5 overflow-hidden rounded-full border ${divider}`}
      >
        <div
          className="h-full bg-samurai-primary dark:bg-ninja-accent"
          style={{ width: `${score * 10}%` }}
        />
      </div>
    </li>
  );
}

// How the answers so far have scored, with advice on the last one.
export default function LiveScores({ records }: { records: AnswerRecord[] }) {
  const { hideScores } = useSyncExternalStore(
    voiceSettings.subscribe,
    voiceSettings.get,
  );
  const last = records.at(-1);
  if (!last) return null;

  const overall = Math.round(mean(records.map(answerScore)) * 10);
  const advice = [
    { title: "Went well", points: last.strengths },
    { title: "Missing", points: last.weaknesses },
    { title: "Try next time", points: last.improvements },
  ].filter(({ points }) => points.length);

  return (
    <section
      aria-label="Your scores so far"
      className={`space-y-5 rounded-xl border bg-white p-6 dark:bg-[#1e1e26] ${divider} ${text}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">
          {hideScores ? (
            "Your scores are hidden"
          ) : (
            <>
              So far: <span className="tabular-nums">{overall} / 100</span>
              <span className={`ml-2 text-sm font-normal ${muted}`}>
                {records.length} {records.length === 1 ? "answer" : "answers"}
              </span>
            </>
          )}
        </h2>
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
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-2">
              <h3 className="font-semibold">Qualities</h3>
              <ul className="space-y-3">
                {DIMENSIONS.map(({ key, label }) => (
                  <Bar
                    key={key}
                    label={label}
                    score={mean(records.map((record) => record[key]))}
                  />
                ))}
              </ul>
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold">Skills asked about</h3>
              <ul className="space-y-3">
                {bySkill(records).map(({ label, score }) => (
                  <Bar key={label} label={label} score={score} />
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-3" aria-live="polite">
            <h3 className="font-semibold">
              Feedback on answer {last.questionNumber}
            </h3>
            {advice.map(({ title, points }) => (
              <div key={title}>
                <p className={`text-sm ${muted}`}>{title}</p>
                <ul className="list-disc pl-5 text-sm">
                  {points.map((point, i) => (
                    <li key={i}>{point}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <p className={`text-sm ${muted}`}>
            An AI scores each answer. The final report may weigh them
            differently.
          </p>
        </>
      )}
    </section>
  );
}
