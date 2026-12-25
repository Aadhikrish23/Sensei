import { useState } from "react";
import { Link } from "react-router-dom";
import type { AttemptSummary } from "../../api/problem.api";
import { formatDate } from "../../utils/date";
import { clock } from "../../utils/clock";
import Table, { Cell, Row } from "../ui/Table";
import { itemLink, quietButton } from "../ui/styles";

const LANGUAGES = { javascript: "JavaScript", python: "Python", jsx: "React" };
// Shown before "Show all".
const RECENT = 3;

// Earlier attempts at one problem or task. Each opens with its code.
export default function AttemptTable({ attempts }: { attempts: AttemptSummary[] }) {
  const [all, setAll] = useState(false);
  const react = attempts[0]?.language === "jsx";

  return (
    <Table
      title="Earlier attempts"
      columns={["Date", react ? "Requirements" : "Tests", "Time", "Details"]}
      footer={
        attempts.length > RECENT && (
          <button
            type="button"
            className={`${quietButton} -mx-3`}
            aria-expanded={all}
            onClick={() => setAll(!all)}
          >
            {all ? "Show fewer" : `Show all ${attempts.length} attempts`}
          </button>
        )
      }
    >
      {attempts.slice(0, all ? undefined : RECENT).map((a) => (
        <Row key={a.id} pressable>
          <Cell kind="main" className="tabular-nums">
            <Link
              to={`/attempts/${a.id}`}
              className={`${itemLink} inline-flex items-center underline focus-visible:!-outline-offset-2 max-sm:after:absolute max-sm:after:inset-0 sm:[@media(pointer:coarse)]:min-h-11`}
            >
              {formatDate(a.createdAt)}
              <span className="sr-only">: open this attempt</span>
            </Link>
          </Cell>
          <Cell kind="detail" className="tabular-nums">
            {a.testsPassed}/{a.testsTotal}
            <span className="sm:hidden"> {react ? "met" : "tests"}</span>
          </Cell>
          <Cell className="tabular-nums">{clock(a.timeTakenSeconds)}</Cell>
          <Cell>
            {a.mode === "INTERVIEW" ? "Interview, " : ""}
            {react
              ? LANGUAGES[a.language]
              : `${a.hintsUsed} ${a.hintsUsed === 1 ? "hint" : "hints"}, ${LANGUAGES[a.language]}`}
          </Cell>
        </Row>
      ))}
    </Table>
  );
}
