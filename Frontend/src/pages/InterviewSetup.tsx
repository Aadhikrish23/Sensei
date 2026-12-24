import { useCallback, useEffect, useState } from "react";
import resumeApi from "../api/resume.api";
import jdApi from "../api/jd.api";
import interviewApi from "../api/interview.api";

import { type Resume } from "../types/resumes.types";
import { type JobDescription } from "../types/jd.types";
import {
  type MatchResult,
  type InterviewSession,
  type StartInterviewRequest,
} from "../types/interview.types";

import { Link, useNavigate } from "react-router-dom";

import {
  button,
  buttonLink,
  field,
  muted,
  panel,
  quietButton,
  sectionTitle,
  text,
} from "../components/ui/styles";
import { interviewName } from "../utils/interviewName";
import { formatDateTime } from "../utils/date";
import CodingInterviews from "../components/code/CodingInterviews";
import MockStarter from "../components/MockStarter";
import { pageBody } from "../components/PageHeader";
import EmptyState from "../components/ui/EmptyState";
import LoadError from "../components/ui/LoadError";
import Skeleton from "../components/ui/Skeleton";
import Table, { Cell, Row } from "../components/ui/Table";

import { Brain } from "lucide-react";
import toast from "react-hot-toast";

// Older interviews wait behind a button, so the list stays short.
const SHOWN = 6;

function History() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<InterviewSession[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [all, setAll] = useState(false);

  const load = useCallback(() => {
    interviewApi
      .getSessions()
      .then(setSessions)
      .catch(() => setFailed(true));
  }, []);

  useEffect(load, [load]);

  const retry = () => {
    setFailed(false);
    load();
  };

  // Newest first, with the two latest unfinished ones kept at the top.
  const newest = [...(sessions ?? [])].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
  const pinned = newest.filter((s) => !s.completed).slice(0, 2);
  const ordered = [...pinned, ...newest.filter((s) => !pinned.includes(s))];

  return (
    <Table
      title="Your interviews"
      columns={[
        "Interview",
        "Started",
        "Result",
        { label: "Actions", hidden: true },
      ]}
      empty={
        failed ? (
          <div className="py-4">
            <LoadError message="Your interviews didn't load." retry={retry} />
          </div>
        ) : !sessions ? (
          <div className="py-4">
            <Skeleton label="Loading your interviews" />
          </div>
        ) : !sessions.length ? (
          <EmptyState
            icon={Brain}
            title="No interviews yet"
            description="Start one above and it will be listed here."
          />
        ) : undefined
      }
      footer={
        ordered.length > SHOWN && (
          <button
            type="button"
            className={`${quietButton} -mx-3`}
            aria-expanded={all}
            onClick={() => setAll(!all)}
          >
            {all ? "Show fewer" : `Show all ${ordered.length} interviews`}
          </button>
        )
      }
    >
      {ordered.slice(0, all ? undefined : SHOWN).map((session) => {
        const name = interviewName(session.roleCategory);
        const started = formatDateTime(session.createdAt);
        // Rows can share a name, so the buttons say when as well.
        const context = (
          <span className="sr-only">
            : {name}, {started}
          </span>
        );

        return (
          <Row key={session.id}>
            <Cell kind="main" className="break-words font-medium">
              {name}
            </Cell>
            <Cell kind="detail" className="tabular-nums">
              {started}
            </Cell>
            <Cell className="tabular-nums">
              {!session.completed
                ? "Not finished"
                : session.sessionSummary
                  ? `${Math.round(session.sessionSummary.overallScore)} / 100`
                  : session.hasReport === false
                    ? "Nothing answered"
                    : "Finished"}
            </Cell>
            <Cell kind="actions">
              {(!session.completed || session.hasReport !== false) && (
                <button
                  type="button"
                  onClick={() =>
                    session.completed
                      ? // The reports page opens it.
                        navigate("/mocks/reports", {
                          state: { report: session.id },
                        })
                      : navigate(`/interview/${session.id}`)
                  }
                  className={button}
                >
                  {session.completed ? "View report" : "Resume"}
                  {context}
                </button>
              )}
            </Cell>
          </Row>
        );
      })}
    </Table>
  );
}

function JobInterview() {
  const navigate = useNavigate();

  const [resumes, setResumes] = useState<Resume[] | null>(null);
  const [jds, setJDs] = useState<JobDescription[] | null>(null);
  const [failed, setFailed] = useState(false);

  const [selectedResume, setSelectedResume] = useState("");
  const [selectedJD, setSelectedJD] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [busy, setBusy] = useState<"compare" | "start" | null>(null);

  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);

  const load = useCallback(() => {
    Promise.all([resumeApi.getAllResumes(), jdApi.getAllJDs()])
      .then(([resumeRes, jdRes]) => {
        setResumes(resumeRes.data);
        setJDs(jdRes.data);
      })
      // The API client reports why.
      .catch(() => setFailed(true));
  }, []);

  useEffect(load, [load]);

  const chosen = Boolean(selectedResume && selectedJD);

  const handleMatch = async () => {
    if (!chosen) return;

    setBusy("compare");
    const toastId = toast.loading("Analyzing...");

    try {
      const result = await interviewApi.matchResumeJD(
        selectedResume,
        selectedJD,
      );
      toast.success("Analysis completed", { id: toastId });
      setMatchResult(result);
    } catch (error) {
      // The API client shows the message.
      toast.dismiss(toastId);
      console.error(error);
    } finally {
      setBusy(null);
    }
  };

  const handleStartInterview = async () => {
    setBusy("start");
    try {
      const session = await interviewApi.startInterview({
        resumeId: selectedResume,
        jdId: selectedJD,
        difficulty: difficulty as StartInterviewRequest["difficulty"],
      });

      navigate(`/interview/${session.sessionId}`, {
        state: session,
      });
    } catch (error) {
      console.error(error);
    } finally {
      setBusy(null);
    }
  };

  // A list to choose from, or the way to put something in it.
  const choice = (
    label: string,
    prompt: string,
    value: string,
    choose: (id: string) => void,
    list: { id: string; title: string }[],
    add: { to: string; words: string },
  ) =>
    list.length ? (
      <label className={`block space-y-1 text-sm ${text}`}>
        <span className="block">{label}</span>
        <select
          value={value}
          disabled={busy !== null}
          onChange={(e) => {
            choose(e.target.value);
            setMatchResult(null);
          }}
          className={`${field} w-full`}
        >
          <option value="">{prompt}</option>
          {list.map((entry) => (
            <option key={entry.id} value={entry.id}>
              {entry.title}
            </option>
          ))}
        </select>
      </label>
    ) : (
      <div className="space-y-1 text-sm">
        <p className={text}>{label}</p>
        <Link to={add.to} className={buttonLink}>
          {add.words}
        </Link>
      </div>
    );

  const skills = (title: string, list: string[], none: string) => (
    <div className="space-y-1">
      <h3 className={`font-semibold ${text}`}>{title}</h3>
      <p className={`break-words ${list.length ? text : muted}`}>
        {list.length ? list.join(", ") : none}
      </p>
    </div>
  );

  return (
    <section className="min-w-0 flex-[2_1_280px] space-y-4 rounded-xl border p-5 sm:p-6">
      <div>
        <h2 className={sectionTitle}>Interview for a job</h2>
        <p className={muted}>Questions from your resume and a job you want.</p>
      </div>

      {failed ? (
        <LoadError
          message="Your resumes and jobs didn't load."
          retry={() => {
            setFailed(false);
            load();
          }}
        />
      ) : !resumes || !jds ? (
        <Skeleton label="Loading your resumes and jobs" />
      ) : (
        <>
          {choice(
            "Resume",
            "Choose a resume",
            selectedResume,
            setSelectedResume,
            resumes,
            { to: "/profile", words: "Add a resume" },
          )}
          {choice(
            "Job description",
            "Choose a job",
            selectedJD,
            setSelectedJD,
            jds,
            { to: "/profile/jobs", words: "Add a job description" },
          )}
          <button
            type="button"
            onClick={handleMatch}
            disabled={!chosen || busy !== null}
            className={button}
          >
            {busy === "compare" ? "Comparing..." : "Compare resume and job"}
          </button>
        </>
      )}

      {matchResult && (
        <div className="space-y-4 border-t pt-4">
          <p className={text}>
            <span className="text-2xl font-semibold tabular-nums">
              {matchResult.matchPercentage}%
            </span>{" "}
            match
          </p>
          {skills("You have", matchResult.strongSkills, "None of the listed skills.")}
          {skills("Missing", matchResult.missingSkills, "Nothing missing.")}
          <div className="flex flex-wrap items-end gap-3">
            <label className={`block space-y-1 text-sm ${text}`}>
              <span className="block">Difficulty</span>
              <select
                value={difficulty}
                disabled={busy !== null}
                onChange={(e) => setDifficulty(e.target.value)}
                className={field}
              >
                <option value="easy">Easy</option>
                <option value="medium">Medium</option>
                <option value="hard">Hard</option>
              </select>
            </label>
            <button
              type="button"
              onClick={handleStartInterview}
              disabled={busy !== null}
              className={button}
            >
              {busy === "start" ? "Starting..." : "Start interview"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default function InterviewSetup() {
  return (
    <div className={pageBody}>
      <div className="flex flex-wrap items-stretch gap-6">
        <section className={`min-w-0 flex-[3_1_400px] ${panel}`}>
          <MockStarter />
        </section>
        <JobInterview />
      </div>

      <History />

      <CodingInterviews shown={SHOWN} />
    </div>
  );
}
