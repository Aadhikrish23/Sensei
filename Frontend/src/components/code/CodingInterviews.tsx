import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import problemApi, { type CodingInterview } from "../../api/problem.api";
import { formatDateTime } from "../../utils/date";
import LoadError from "../ui/LoadError";
import Skeleton from "../ui/Skeleton";
import Table, { Cell, Row } from "../ui/Table";
import { buttonLink, muted, quietButton } from "../ui/styles";

const followUps = ({ kind, followUps, answered }: CodingInterview) =>
  kind === "react"
    ? "AI review"
    : followUps
      ? `${answered} of ${followUps} follow-ups answered`
      : "Follow-ups not asked yet";

// Timed coding and React interviews that were handed in. They have no report:
// each opens with its code, its questions and what was said about them.
export default function CodingInterviews({ shown }: { shown: number }) {
  const [list, setList] = useState<CodingInterview[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [all, setAll] = useState(false);

  const load = useCallback(() => {
    problemApi
      .interviews()
      .then(setList)
      .catch(() => setFailed(true));
  }, []);

  useEffect(load, [load]);

  return (
    <Table
      title="Coding interviews"
      columns={[
        { label: "Problem", className: "w-[34%]" },
        "Handed in",
        "Result",
        { label: "Actions", hidden: true },
      ]}
      empty={
        failed ? (
          <div className="py-4">
            <LoadError
              message="Your coding interviews didn't load."
              retry={() => {
                setFailed(false);
                load();
              }}
            />
          </div>
        ) : !list ? (
          <div className="py-4">
            <Skeleton label="Loading your coding interviews" />
          </div>
        ) : !list.length ? (
          <p className={`py-4 ${muted}`}>
            Timed coding and React interviews are listed here once you submit.
          </p>
        ) : undefined
      }
      footer={
        !!list &&
        list.length > shown && (
          <button
            type="button"
            className={`${quietButton} -mx-3`}
            aria-expanded={all}
            onClick={() => setAll(!all)}
          >
            {all ? "Show fewer" : `Show all ${list.length} coding interviews`}
          </button>
        )
      }
    >
      {list?.slice(0, all ? undefined : shown).map((interview) => (
        <Row key={interview.id}>
          <Cell kind="main" className="break-words font-medium">
            {interview.title}
          </Cell>
          <Cell kind="detail" className="tabular-nums">
            {formatDateTime(interview.createdAt)}
          </Cell>
          <Cell className="tabular-nums">
            {interview.testsPassed}/{interview.testsTotal}{" "}
            {interview.kind === "react" ? "requirements" : "tests"},{" "}
            {followUps(interview)}
          </Cell>
          <Cell kind="actions">
            <Link to={`/attempts/${interview.id}`} className={buttonLink}>
              Open
              <span className="sr-only">
                : {interview.title}, {formatDateTime(interview.createdAt)}
              </span>
            </Link>
          </Cell>
        </Row>
      ))}
    </Table>
  );
}
