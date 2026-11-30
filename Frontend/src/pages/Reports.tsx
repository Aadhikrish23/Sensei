import { useCallback, useEffect, useState } from "react";
import interviewApi from "../api/interview.api";
import type { InterviewSession } from "../types/interview.types";

import {
  button,
  divider,
  link,
  muted,
  pageTitle,
  primaryButton,
  text,
} from "../components/ui/styles";
import { interviewName } from "../utils/interviewName";
import { mobile } from "../lib/mobile";
import EmptyState from "../components/ui/EmptyState";

import { FileText, Download } from "lucide-react";
import toast from "react-hot-toast";
import Modal from "../components/ui/Modal";
import Transcript from "../components/Transcript";
import mockApi, { type TranscriptEntry } from "../api/mock.api";

type Report = {
  candidate_summary?: string;
  strengths?: string[];
  weaknesses?: string[];
};

export default function Reports() {
  const [sessions, setSessions] = useState<InterviewSession[]>([]);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "failed">(
    "loading",
  );
  const [activeReport, setActiveReport] = useState<string | null>(null);
  const [reports, setReports] = useState<Record<string, Report>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [transcripts, setTranscripts] = useState<
    Record<string, TranscriptEntry[]>
  >({});

  const loadReports = useCallback(async () => {
    setLoadState("loading");

    try {
      const data = await interviewApi.getSessions();
      setSessions(data.filter((s) => s.completed));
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

  const openReportModal = (sessionId: string) =>
    runFor(sessionId, async () => {
      await ensureReport(sessionId);
      const entries = await mockApi.transcript(sessionId);
      setTranscripts((prev) => ({ ...prev, [sessionId]: entries }));
      setActiveReport(sessionId);
    });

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
    <div className="space-y-1">
      <h3 className="font-semibold">{title}</h3>
      {list?.length ? (
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {list.map((point, i) => (
            <li key={i}>{point}</li>
          ))}
        </ul>
      ) : (
        <p className="text-sm">None noted in this interview.</p>
      )}
    </div>
  );

  return (
    <div className="max-w-3xl space-y-8">
      <div className="space-y-2">
        <h1 className={pageTitle}>Reports</h1>
        <p className={muted}>What went well and what to work on, per interview.</p>
      </div>

      {loadState === "loading" ? (
        <p role="status" className={muted}>
          Loading reports...
        </p>
      ) : loadState === "failed" ? (
        <p role="alert" className={text}>
          We couldn't load your reports.{" "}
          <button onClick={loadReports} className={link}>
            Try again
          </button>
        </p>
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No reports yet"
          description="Finish an interview to get your first report."
        />
      ) : (
        <ul className={`divide-y ${divider}`}>
          {sessions.map((session) => (
            <li
              key={session.id}
              className="flex flex-wrap items-center justify-between gap-3 py-3"
            >
              <div className="min-w-0">
                <p className={`break-words font-medium ${text}`}>
                  {interviewName(session.roleCategory)}
                </p>
                <p className={`text-sm ${muted}`}>
                  {new Date(session.createdAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => openReportModal(session.id)}
                  disabled={busyId !== null}
                  className={primaryButton}
                >
                  View report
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
                    PDF
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Modal
        label="Interview report"
        open={activeReport !== null}
        onClose={() => setActiveReport(null)}
      >
        {activeReport && reports[activeReport] && (
          <div className="space-y-6">
            <h2 className="pr-10 text-xl font-bold">Interview report</h2>
            <div className="space-y-1">
              <h3 className="font-semibold">Summary</h3>
              <p className="text-sm">{reports[activeReport].candidate_summary}</p>
            </div>
            {points("Strengths", reports[activeReport].strengths)}
            {points("Weaknesses", reports[activeReport].weaknesses)}
            {transcripts[activeReport] && (
              <Transcript entries={transcripts[activeReport]} />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
