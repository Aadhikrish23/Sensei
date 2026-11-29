import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import problemApi, { isDue, type ProblemSummary } from "../api/problem.api";
import { divider, link, muted, text } from "../components/ui/styles";

const status = (problem: ProblemSummary) => {
  if (isDue(problem)) return "Due for revisit";
  if (problem.solved) return "Solved";
  if (problem.attempts) {
    return `${problem.attempts} ${problem.attempts === 1 ? "attempt" : "attempts"}`;
  }
  return "New";
};

export default function Coding() {
  const [problems, setProblems] = useState<ProblemSummary[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    problemApi
      .list()
      .then(setProblems)
      .catch(() => setFailed(true));
  }, []);

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-2">
        <h1 className={`text-3xl font-bold ${text}`}>Coding practice</h1>
        <p className={muted}>
          Solve in JavaScript or Python. Your code runs in a sandbox in this
          browser.
        </p>
      </div>

      {failed ? (
        <p role="alert" className={text}>
          We couldn't load the problems. Reload the page to try again.
        </p>
      ) : !problems ? (
        <p role="status" className={muted}>
          Loading...
        </p>
      ) : (
        <ul className={`divide-y ${divider}`}>
          {problems.map((problem) => (
            <li
              key={problem.id}
              className={`flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 ${divider}`}
            >
              <div className="min-w-0">
                <Link
                  to={`/coding/${problem.id}`}
                  className={`${link} break-words font-medium`}
                >
                  {problem.title}
                </Link>
                <p className={`text-sm capitalize ${muted}`}>
                  {problem.difficulty}, {problem.topic.toLowerCase()}
                </p>
              </div>
              <span className={`text-sm ${isDue(problem) ? text : muted}`}>
                {status(problem)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
