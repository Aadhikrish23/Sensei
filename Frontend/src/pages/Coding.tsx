import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import problemApi, { isDue, type ProblemSummary } from "../api/problem.api";
import frontendApi, { type TaskSummary } from "../api/frontendRound.api";
import { pageBody } from "../components/PageHeader";
import LoadError from "../components/ui/LoadError";
import Skeleton from "../components/ui/Skeleton";
import Table, { Cell, Row } from "../components/ui/Table";
import { itemLink, muted, text } from "../components/ui/styles";

const status = (problem: ProblemSummary) => {
  if (isDue(problem)) return "Due for revisit";
  if (problem.solved) return "Solved";
  if (problem.attempts) {
    return `${problem.attempts} ${problem.attempts === 1 ? "attempt" : "attempts"}`;
  }
  return "New";
};

// Only something that has happened stands out; "New" is on most rows.
const tone = (label: string) => (label === "New" ? muted : text);

const name = `${itemLink} inline-flex items-center break-words font-medium focus-visible:!-outline-offset-2 max-sm:after:absolute max-sm:after:inset-0 sm:[@media(pointer:coarse)]:min-h-11`;

export default function Coding() {
  const [problems, setProblems] = useState<ProblemSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [tasks, setTasks] = useState<TaskSummary[] | null>(null);
  const [tasksFailed, setTasksFailed] = useState(false);

  const loadProblems = useCallback(() => {
    problemApi
      .list()
      .then(setProblems)
      .catch(() => setFailed(true));
  }, []);

  const loadTasks = useCallback(() => {
    frontendApi
      .list()
      .then(setTasks)
      .catch(() => setTasksFailed(true));
  }, []);

  useEffect(() => {
    loadProblems();
    loadTasks();
  }, [loadProblems, loadTasks]);

  const note = (words: string) => <p className={`py-1 text-sm ${muted}`}>{words}</p>;

  return (
    <div className={pageBody}>
      <Table
        title="Problems"
        // Both tables put Difficulty and Status in the same places.
        columns={[
          { label: "Problem", className: "w-[45%]" },
          { label: "Difficulty", className: "w-[15%]" },
          { label: "Topic", className: "w-[25%]" },
          { label: "Status", className: "w-[15%]" },
        ]}
        footer={note(
          "Solve in JavaScript or Python. Your code runs in a sandbox in this browser.",
        )}
        empty={
          failed ? (
            <div className="py-4">
              <LoadError
                message="We couldn't load the problems."
                retry={() => {
                  setFailed(false);
                  loadProblems();
                }}
              />
            </div>
          ) : !problems ? (
            <div className="py-4">
              <Skeleton label="Loading problems" lines={5} />
            </div>
          ) : !problems.length ? (
            <p className={`py-4 ${muted}`}>There are no problems yet.</p>
          ) : undefined
        }
      >
        {problems?.map((problem) => (
          <Row key={problem.id} pressable>
            <Cell kind="main">
              <Link to={`/coding/${problem.id}`} className={name}>
                {problem.title}
              </Link>
            </Cell>
            <Cell kind="detail" className="capitalize">
              {problem.difficulty}
            </Cell>
            <Cell className="capitalize">{problem.topic.toLowerCase()}</Cell>
            <Cell className={tone(status(problem))}>{status(problem)}</Cell>
          </Row>
        ))}
      </Table>

      {(!tasks || tasks.length > 0) && (
        <Table
          title="React tasks"
          columns={[
            { label: "Task", className: "w-[45%]" },
            { label: "Difficulty", className: "w-[40%]" },
            { label: "Status", className: "w-[15%]" },
          ]}
          footer={note(
            "Build a React component with a live preview, then get an AI review.",
          )}
          empty={
            tasksFailed ? (
              <div className="py-4">
                <LoadError
                  message="We couldn't load the React tasks."
                  retry={() => {
                    setTasksFailed(false);
                    loadTasks();
                  }}
                />
              </div>
            ) : !tasks ? (
              <div className="py-4">
                <Skeleton label="Loading React tasks" />
              </div>
            ) : undefined
          }
        >
          {tasks?.map((task) => {
            const label = task.solved
              ? "Passed"
              : task.attempts
                ? "Tried"
                : "New";
            return (
              <Row key={task.id} pressable>
                <Cell kind="main">
                  <Link to={`/frontend/${task.id}`} className={name}>
                    {task.title}
                  </Link>
                </Cell>
                <Cell kind="detail" className="capitalize">
                  {task.difficulty}
                </Cell>
                <Cell className={tone(label)}>{label}</Cell>
              </Row>
            );
          })}
        </Table>
      )}
    </div>
  );
}
