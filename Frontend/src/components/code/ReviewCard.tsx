import type { Review } from "../../api/frontendRound.api";
import { card, muted, text } from "../ui/styles";

// The AI's review of a React task.
export default function ReviewCard({
  solved,
  review,
}: {
  solved: boolean;
  review: Review;
}) {
  return (
    <div role="status" className={`space-y-3 ${card} ${text}`}>
      <p className="text-lg font-semibold">
        {solved ? "Passed" : "Not passed yet"}
      </p>
      <p className="tabular-nums">
        Correctness {review.correctness}/10, structure{" "}
        {review.structure}/10, accessibility{" "}
        {review.accessibility}/10
      </p>
      <ul className="divide-y border-y text-sm">
        {review.requirements.map((r) => (
          <li key={r.text} className="py-1.5">
            <span className="font-semibold">
              {r.met ? "Met" : "Not met"}:{" "}
            </span>
            {r.text}
          </li>
        ))}
      </ul>
      {review.strengths.length > 0 && (
        <p className="text-sm">
          Went well: {review.strengths.join(" ")}
        </p>
      )}
      {review.problems.length > 0 && (
        <p className="text-sm">
          To fix: {review.problems.join(" ")}
        </p>
      )}
      <p className={`text-sm ${muted}`}>
        This is an AI reading of your code, not an automated test.
      </p>
    </div>
  );
}
