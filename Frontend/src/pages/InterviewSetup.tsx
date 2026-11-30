import { useEffect, useState } from "react";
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

import { useNavigate } from "react-router-dom";

import {
  button,
  divider,
  field,
  muted,
  pageTitle,
  panel,
  primaryButton,
  sectionTitle,
  text,
} from "../components/ui/styles";
import { interviewName } from "../utils/interviewName";
import MockStarter from "../components/MockStarter";
import EmptyState from "../components/ui/EmptyState";

import { Brain } from "lucide-react";
import toast from "react-hot-toast";

export default function InterviewSetup() {
  const navigate = useNavigate();

  const [resumes, setResumes] = useState<Resume[]>([]);
  const [jds, setJDs] = useState<JobDescription[]>([]);
  const [sessions, setSessions] = useState<InterviewSession[]>([]);

  const [selectedResume, setSelectedResume] = useState("");
  const [selectedJD, setSelectedJD] = useState("");
  const [difficulty, setDifficulty] = useState("medium");

  const [matchResult, setMatchResult] = useState<MatchResult | null>(null);

  useEffect(() => {
    // Failures are reported by the API client.
    Promise.all([resumeApi.getAllResumes(), jdApi.getAllJDs()])
      .then(([resumeRes, jdRes]) => {
        setResumes(resumeRes.data);
        setJDs(jdRes.data);
      })
      .catch(console.error);

    interviewApi.getSessions().then(setSessions).catch(console.error);
  }, []);

  const handleMatch = async () => {
    if (!selectedResume || !selectedJD) {
      toast.error("Choose a resume and a job description first");
      return;
    }

    const toastId = toast.loading("Analyzing...");

    const result = await interviewApi.matchResumeJD(selectedResume, selectedJD);

    toast.success("Analysis completed", { id: toastId });

    setMatchResult(result);
  };

  const handleStartInterview = async () => {
    const session = await interviewApi.startInterview({
      resumeId: selectedResume,
      jdId: selectedJD,
      difficulty: difficulty as StartInterviewRequest["difficulty"],
    });

    navigate(`/interview/${session.sessionId}`, {
      state: session,
    });
  };

  // Unfinished interviews first, then newest first.
  const ordered = [...sessions].sort(
    (a, b) =>
      Number(a.completed) - Number(b.completed) ||
      b.createdAt.localeCompare(a.createdAt),
  );

  const skills = (title: string, list: string[], none: string) => (
    <div className="space-y-1">
      <h3 className={`font-semibold ${text}`}>{title}</h3>
      <p className={`text-sm break-words ${list.length ? text : muted}`}>
        {list.length ? list.join(", ") : none}
      </p>
    </div>
  );

  return (
    <div className="max-w-3xl space-y-10">
      <div className="space-y-2">
        <h1 className={pageTitle}>Start an interview</h1>
        <p className={muted}>
          Practise from scratch, or from your resume and a job you want.
        </p>
      </div>

      <section className={panel}>
        <MockStarter />
      </section>

      <section className={`space-y-4 ${panel}`}>
        <h2 className={sectionTitle}>Interview for a job</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={`block space-y-1 text-sm ${text}`}>
            <span className="block">Resume</span>
            <select
              value={selectedResume}
              onChange={(e) => {
                setSelectedResume(e.target.value);
                setMatchResult(null);
              }}
              className={`${field} w-full`}
            >
              <option value="">Choose a resume</option>
              {resumes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.title}
                </option>
              ))}
            </select>
          </label>
          <label className={`block space-y-1 text-sm ${text}`}>
            <span className="block">Job description</span>
            <select
              value={selectedJD}
              onChange={(e) => {
                setSelectedJD(e.target.value);
                setMatchResult(null);
              }}
              className={`${field} w-full`}
            >
              <option value="">Choose a job</option>
              {jds.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="button" onClick={handleMatch} className={button}>
          Compare resume and job
        </button>

        {matchResult && (
          <div className={`space-y-4 border-t pt-4 ${divider}`}>
            <p className={`${text}`}>
              <span className="text-2xl font-bold tabular-nums">
                {matchResult.matchPercentage}%
              </span>{" "}
              match
            </p>
            {skills("You have", matchResult.strongSkills, "None of the listed skills.")}
            {skills("Missing", matchResult.missingSkills, "Nothing missing.")}
            <div className="flex flex-wrap items-end gap-4">
              <label className={`block space-y-1 text-sm ${text}`}>
                <span className="block">Difficulty</span>
                <select
                  value={difficulty}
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
                className={primaryButton}
              >
                Start interview
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className={sectionTitle}>Your interviews</h2>
        {ordered.length === 0 ? (
          <EmptyState
            icon={Brain}
            title="No interviews yet"
            description="Start one above and it will be listed here."
          />
        ) : (
          <ul className={`divide-y ${divider}`}>
            {ordered.map((session) => (
              <li
                key={session.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className={`break-words font-medium ${text}`}>
                    {interviewName(session.roleCategory)}
                  </p>
                  <p className={`text-sm ${muted}`}>
                    {new Date(session.createdAt).toLocaleDateString()},{" "}
                    {session.completed ? "finished" : "not finished"}
                  </p>
                </div>
                {!session.completed && (
                  <button
                    type="button"
                    onClick={() => navigate(`/interview/${session.id}`)}
                    className={button}
                  >
                    Resume
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
