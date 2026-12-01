import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import problemApi, { isDue, type ProblemSummary } from "../api/problem.api";
import frontendApi, { type TaskSummary } from "../api/frontendRound.api";
import {
  divider,
  muted,
  text,
  pageTitle,
  itemLink,
  sectionTitle,
} from "../components/ui/styles";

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
  const [tasks, setTasks] = useState<TaskSummary[]>([]);

  useEffect(() => {
    // The API client reports a failure; the problem list still shows.
    frontendApi.list().then(setTasks).catch(console.error);
    problemApi
      .list()
      .then(setProblems)
      .catch(() => setFailed(true));
  }, []);

  return (
    <div className="max-w-3xl space-y-6">
      <div className="space-y-2">
        <h1 className={pageTitle}>Coding practice</h1>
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
                  className={`${itemLink} break-words font-medium`}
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

      {tasks.length > 0 && (
        <section>
          <h2 className={sectionTitle}>React tasks</h2>
          <p className={`text-sm ${muted}`}>
            Build a component with a live preview, then get an AI review.
          </p>
          <ul className={`divide-y ${divider}`}>
            {tasks.map((task) => (
              <li
                key={task.id}
                className={`flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 ${divider}`}
              >
                <div className="min-w-0">
                  <Link
                    to={`/frontend/${task.id}`}
                    className={`${itemLink} break-words font-medium`}
                  >
                    {task.title}
                  </Link>
                  <p className={`text-sm capitalize ${muted}`}>
                    {task.difficulty}
                  </p>
                </div>
                <span className={`text-sm ${muted}`}>
                  {task.solved ? "Passed" : task.attempts ? "Tried" : "New"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
