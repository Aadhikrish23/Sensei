import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import interviewApi from "../api/interview.api";
import type { InterviewSession } from "../types/interview.types";

import {
  button,
  muted,
  quietButton,
  sectionTitle,
} from "../components/ui/styles";
import { interviewName } from "../utils/interviewName";
import { formatDateTime } from "../utils/date";
import { mobile } from "../lib/mobile";
import EmptyState from "../components/ui/EmptyState";
import LoadError from "../components/ui/LoadError";
import Skeleton from "../components/ui/Skeleton";
import Table, { Cell, Row } from "../components/ui/Table";
import { pageBody } from "../components/PageHeader";

import { FileText, Download } from "lucide-react";
import toast from "react-hot-toast";
import Modal from "../components/ui/Modal";
import CodingInterviews from "../components/code/CodingInterviews";
import Transcript from "../components/Transcript";
import mockApi, { type TranscriptEntry } from "../api/mock.api";

// Older reports wait behind a button, so the list stays short.
const SHOWN = 10;

type Report = {
  candidate_summary?: string;
  strengths?: string[];
  weaknesses?: string[];
};

export default function Reports() {
  const location = useLocation();
  const navigate = useNavigate();
  // A report asked for from another screen.
  const asked = useRef<string | undefined>(location.state?.report);
  // The button that opened the report, to hand the focus back to.
  const opener = useRef<HTMLElement | null>(null);
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  const [all, setAll] = useState(false);
  const [activeReport, setActiveReport] = useState<string | null>(null);
  const [reports, setReports] = useState<Record<string, Report>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<
    Record<string, TranscriptEntry[]>
  >({});
  // The reports whose questions could not be fetched.
  const [failedTranscripts, setFailedTranscripts] = useState<
    Record<string, boolean>
  >({});

  const loadReports = useCallback(async () => {
    setLoadState("loading");

    try {
      const data = await interviewApi.getSessions();
      setSessions(
        data
          .filter((s) => s.completed)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      );
      setLoadState("ready");
    } catch {
      setLoadState("failed");
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  // The server generates a report once and returns the stored copy afterwards.
  const ensureReport = async (sessionId: string) => {
    if (reports[sessionId]) return;

    const toastId = toast.loading("Generating report...");

    try {
      const report = await interviewApi.generateFinalReport(sessionId);
      setReports((prev) => ({ ...prev, [sessionId]: report.data }));
    } finally {
      toast.dismiss(toastId);
    }
  };

  // API errors are already shown by the client's interceptor.
  const runFor = async (sessionId: string, action: () => Promise<void>) => {
    setBusyId(sessionId);

    try {
      await action();
    } catch (error) {
      console.error(error);
    } finally {
      setBusyId(null);
    }
  };

  // The questions arrive after the report is already on screen.
  const loadTranscript = async (sessionId: string) => {
    setFailedTranscripts((prev) => ({ ...prev, [sessionId]: false }));

    try {
      const entries = await mockApi.transcript(sessionId);
      setTranscripts((prev) => ({ ...prev, [sessionId]: entries }));
    } catch (error) {
      console.error(error);
      setFailedTranscripts((prev) => ({ ...prev, [sessionId]: true }));
    }
  };

  const openReportModal = (sessionId: string) =>
    runFor(sessionId, async () => {
      await ensureReport(sessionId);
      setActiveReport(sessionId);
      loadTranscript(sessionId);
    });

  useEffect(() => {
    const sessionId = asked.current;
    if (!sessionId || loadState !== "ready") return;
    asked.current = undefined;
    // Forget it, so a reload or going back does not open it again.
    navigate(location.pathname, { replace: true, state: null });
    openReportModal(sessionId);
    // Once, when the list has arrived.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadState]);

  const handleDownload = (sessionId: string) =>
    runFor(sessionId, async () => {
      await ensureReport(sessionId);

      const blob = await interviewApi.downloadReportPDF(sessionId);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;
      link.download = `sensei-report-${sessionId}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    });

  const points = (title: string, list?: string[]) => (
    <div className="space-y-1 border-t pt-4">
      <h3 className="font-semibold">{title}</h3>
      {list?.length ? (
        <ul className="list-disc space-y-1 pl-5">
          {list.map((point, i) => (
            <li key={i}>{point}</li>
          ))}
        </ul>
      ) : (
        <p className={muted}>None noted in this interview.</p>
      )}
    </div>
  );

  const active = sessions.find((s) => s.id === activeReport);

  return (
    <div className={pageBody}>
      <Table
        title="Finished interviews"
        columns={[
          { label: "Interview", className: "w-[34%]" },
          "Started",
          "Score",
          { label: "Actions", hidden: true },
        ]}
        empty={
          loadState === "loading" ? (
            <div className="py-4">
              <Skeleton label="Loading reports..." />
            </div>
          ) : loadState === "failed" ? (
            <div className="py-4">
              <LoadError
                message="We couldn't load your reports."
                retry={loadReports}
              />
            </div>
          ) : sessions.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No reports yet"
              description="Finish an interview to get your first report."
            />
          ) : undefined
        }
        footer={
          sessions.length > SHOWN && (
            <button
              type="button"
              className={`${quietButton} -mx-3`}
              aria-expanded={all}
              onClick={() => setAll(!all)}
            >
              {all ? "Show fewer" : `Show all ${sessions.length} reports`}
            </button>
          )
        }
      >
        {sessions.slice(0, all ? undefined : SHOWN).map((session) => {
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
                {session.sessionSummary
                  ? `${Math.round(session.sessionSummary.overallScore)} / 100`
                  : "No score"}
              </Cell>
              <Cell kind="actions">
                {session.hasReport === false ? (
                  <p className={muted}>Nothing was answered, so no report.</p>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        opener.current = e.currentTarget;
                        openReportModal(session.id);
                      }}
                      disabled={busyId !== null}
                      className={button}
                    >
                      View report
                      {context}
                    </button>
                    {/* The Android app can't save files yet. */}
                    {!mobile && (
                      <button
                        type="button"
                        onClick={() => handleDownload(session.id)}
                        disabled={busyId !== null}
                        className={`${button} flex items-center gap-1`}
                      >
                        <Download size={16} aria-hidden="true" />
                        Download PDF
                        {context}
                      </button>
                    )}
                  </>
                )}
              </Cell>
            </Row>
          );
        })}
      </Table>

      <CodingInterviews shown={SHOWN} />

      <Modal
        label="Interview report"
        open={activeReport !== null}
        onClose={() => {
          setActiveReport(null);
          opener.current?.focus();
        }}
      >
        {activeReport && reports[activeReport] && (
          <div className="space-y-4">
            <div className="pr-12">
              <h2 className={sectionTitle}>Interview report</h2>
              {active && (
                <p className={muted}>
                  {interviewName(active.roleCategory)},{" "}
                  {formatDateTime(active.createdAt)}
                </p>
              )}
            </div>
            <div className="space-y-1 border-t pt-4">
              <h3 className="font-semibold">Summary</h3>
              <p>{reports[activeReport].candidate_summary}</p>
            </div>
            {points("Strengths", reports[activeReport].strengths)}
            {points("Weaknesses", reports[activeReport].weaknesses)}
            <Transcript
              entries={transcripts[activeReport]}
              failed={failedTranscripts[activeReport] ?? false}
              retry={() => loadTranscript(activeReport)}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
