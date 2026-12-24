import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import problemApi, { type SavedAttempt } from "../api/problem.api";
import FollowUps from "../components/code/FollowUps";
import ReviewCard from "../components/code/ReviewCard";
import PageHeader, { pageBody } from "../components/PageHeader";
import LoadError from "../components/ui/LoadError";
import Skeleton from "../components/ui/Skeleton";
import {
  buttonLink,
  card,
  muted,
  sectionTitle,
  text,
} from "../components/ui/styles";
import { clock } from "../utils/clock";
import { formatDateTime } from "../utils/date";

const REPORTS = { to: "/mocks/reports", label: "Reports" };

function Saved({ attempt }: { attempt: SavedAttempt }) {
  const react = attempt.kind === "react";
  const interview = attempt.mode === "INTERVIEW";
  const problem = `/${react ? "frontend" : "coding"}/${attempt.problemId}`;

  return (
    <>
      <PageHeader
        title={attempt.title}
        back={interview ? REPORTS : { to: problem, label: attempt.title }}
      >
        <p className={muted}>
          {interview ? "Interview" : "Practice"},{" "}
          {formatDateTime(attempt.createdAt)}
        </p>
      </PageHeader>

      <div className={pageBody}>
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <div className="min-w-0 space-y-6">
            <section className={`space-y-2 ${card} ${text}`}>
              <h2 className="text-lg font-semibold">
                {attempt.solved ? "Solved. " : "Not solved. "}
                <span className="tabular-nums">
                  {attempt.testsPassed} of {attempt.testsTotal}{" "}
                  {react ? "requirements met" : "hidden tests passed"}
                </span>
              </h2>
              <p className={`text-sm ${muted}`}>
                Time taken {clock(attempt.timeTakenSeconds)}
                {react ? "" : `, hints used ${attempt.hintsUsed}`}.
              </p>
              {!!attempt.results?.length && (
                <ul className="divide-y border-t text-sm">
                  {attempt.results.map((result, i) => (
                    <li key={i} className="break-words py-1.5">
                      Test {i + 1}:{" "}
                      {result.passed ? "passed" : `failed, ${result.error}`}
                    </li>
                  ))}
                </ul>
              )}
              {attempt.statement && (
                <p className="border-t pt-3 leading-relaxed">
                  {attempt.statement}
                </p>
              )}
              <Link to={problem} className={buttonLink}>
                Work on it again
              </Link>
            </section>

            <section className={`space-y-3 ${card}`}>
              <h2 className={sectionTitle}>Your code</h2>
              <pre
                // Long lines scroll, so a keyboard must be able to reach it.
                tabIndex={0}
                aria-label="Your code"
                className={`max-h-[560px] overflow-auto rounded-lg border bg-surface p-3 text-sm ${text}`}
              >
                {attempt.code}
              </pre>
            </section>
          </div>

          <div className="min-w-0 space-y-6">
            {attempt.review && (
              <ReviewCard solved={attempt.solved} review={attempt.review} />
            )}
            {!react && interview && (
              <FollowUps attemptId={attempt.id} saved={attempt.followUps} />
            )}
          </div>
        </div>
      </div>
    </>
  );
}

// Something handed in earlier: the code, and the questions or review after it.
export default function Attempt() {
  const { attemptId = "" } = useParams();
  const [attempt, setAttempt] = useState<SavedAttempt | null>(null);
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    problemApi
      .attempt(attemptId)
      .then(setAttempt)
      .catch(() => setFailed(true));
  }, [attemptId, tries]);

  if (!failed && attempt?.id === attemptId) {
    return <Saved key={attempt.id} attempt={attempt} />;
  }

  return (
    <>
      <PageHeader title="Attempt" back={REPORTS} />
      <div className={pageBody}>
        <div className="rounded-xl border p-5">
          {failed ? (
            <LoadError
              message="We couldn't load this attempt."
              retry={() => {
                setFailed(false);
                setTries((n) => n + 1);
              }}
            />
          ) : (
            <Skeleton label="Loading your attempt" lines={5} />
          )}
        </div>
      </div>
    </>
  );
}
