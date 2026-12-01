import type { TranscriptEntry } from "../api/mock.api";
import Skeleton from "./ui/Skeleton";
import { button, muted } from "./ui/styles";

// Per-question feedback inside the report.
export default function Transcript({
  entries,
  failed,
  retry,
}: {
  // Absent while they are on their way.
  entries?: TranscriptEntry[];
  failed: boolean;
  retry: () => void;
}) {
  return (
    <div className="space-y-3 border-t pt-4">
      <h3 className="font-semibold">Question by question</h3>
      {entries?.length ? (
        <ol className="divide-y">
          {entries.map((entry) => (
            <li
              key={entry.questionNumber}
              className="space-y-1 py-3 first:pt-0 last:pb-0"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 break-words font-medium">
                  {entry.questionNumber}. {entry.question}
                </p>
                {entry.score !== null && (
                  <p className="shrink-0 tabular-nums">
                    <span className="sr-only">Score: </span>
                    {entry.score} / 10
                  </p>
                )}
              </div>
              <p className={`whitespace-pre-wrap break-words ${muted}`}>
                {entry.answer || "Not answered"}
              </p>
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
      ) : failed ? (
        <div role="alert" className="space-y-3">
          <p>The questions didn't load.</p>
          <button type="button" className={button} onClick={retry}>
            Try again
          </button>
        </div>
      ) : !entries ? (
        <Skeleton label="Loading the questions" />
      ) : (
        <p className={muted}>No questions were recorded for this interview.</p>
      )}
    </div>
  );
}
