import type { TranscriptEntry } from "../api/mock.api";

// Per-question feedback inside the report.
export default function Transcript({ entries }: { entries: TranscriptEntry[] }) {
  return (
    <div className="space-y-5">
      <h3 className="font-semibold">Question by question</h3>
      <ol className="space-y-5">
        {entries.map((entry) => (
          <li key={entry.questionNumber} className="space-y-1 text-sm">
            <p className="font-medium">
              {entry.questionNumber}. {entry.question}
            </p>
            <p className="whitespace-pre-wrap break-words text-samurai-muted dark:text-ninja-muted">
              {entry.answer || "Not answered"}
            </p>
            {entry.score !== null && (
              <p className="tabular-nums">Score: {entry.score} / 10</p>
            )}
            {entry.strengths.length > 0 && (
              <p>Went well: {entry.strengths.join(" ")}</p>
            )}
            {entry.weaknesses.length > 0 && (
              <p>Missing: {entry.weaknesses.join(" ")}</p>
            )}
            {entry.improvements.length > 0 && (
              <p>Next time: {entry.improvements.join(" ")}</p>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
