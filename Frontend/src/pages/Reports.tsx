import { useCallback, useEffect, useState } from "react";
import interviewApi from "../api/interview.api";
import type { InterviewSession } from "../types/interview.types";

import Card from "../components/ui/Card";
import EmptyState from "../components/ui/EmptyState";

import { FileText, Download, ChevronDown } from "lucide-react";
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

  return (
    <div className="space-y-10 max-w-6xl mx-auto">
      {/* PAGE HEADER */}

      <div>
        <h1 className="text-3xl font-bold text-samurai-text dark:text-ninja-text">
          Interview Reports
        </h1>

        <p className="text-samurai-muted dark:text-ninja-muted">
          Review your AI interview performance
        </p>
      </div>

      {loadState === "loading" ? (
        <p role="status" className="text-samurai-muted dark:text-ninja-muted">
          Loading reports...
        </p>
      ) : loadState === "failed" ? (
        <p role="alert" className="text-samurai-text dark:text-ninja-text">
          We couldn't load your reports.{" "}
          <button onClick={loadReports} className="underline">
            Try again
          </button>
        </p>
      ) : sessions.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No interview reports yet"
          description="Complete an interview session to generate your first report."
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {sessions.map((session) => (
            <Card key={session.id}>
              {/* HEADER */}

              <div className="flex flex-wrap gap-3 justify-between items-center">
                <div className="min-w-0">
                  <p className="font-semibold break-words text-samurai-text dark:text-white">
                    {session.roleCategory} Interview
                  </p>

                  <p className="text-sm text-samurai-muted dark:text-ninja-muted">
                    {new Date(session.createdAt).toLocaleDateString()}
                  </p>
                </div>

                {/* BUTTONS */}

                <div className="flex gap-2">
                  <button
                    onClick={() => handleDownload(session.id)}
                    disabled={busyId !== null}
                    className="
                    flex items-center gap-1
                    px-3 py-1
                    text-sm
                    bg-indigo-600
                    hover:bg-indigo-700
                    text-white
                    rounded
                    disabled:opacity-50
                    disabled:cursor-not-allowed
                    "
                  >
                    <Download size={14} />
                    PDF
                  </button>

                  <button
                    onClick={() => openReportModal(session.id)}
                    disabled={busyId !== null}
                    className="
                    flex items-center gap-1
                    px-3 py-1
                    text-sm
                    bg-blue-600
                    hover:bg-blue-700
                    text-white
                    rounded
                    disabled:opacity-50
                    disabled:cursor-not-allowed
                    "
                  >
                    <ChevronDown size={14} />
                    View
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={activeReport !== null} onClose={() => setActiveReport(null)}>
        {activeReport && reports[activeReport] && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold">Interview Report</h2>

            {/* SUMMARY */}

            <div>
              <p className="font-semibold mb-1">Summary</p>
              <p className="text-sm">
                {reports[activeReport].candidate_summary}
              </p>
            </div>

            {/* STRENGTHS */}

            <div>
              <p className="font-semibold mb-2">Strengths</p>

              {!reports[activeReport].strengths?.length && (
                <p className="text-sm">None noted in this interview.</p>
              )}

              <div className="flex flex-wrap gap-2">
                {reports[activeReport].strengths?.map(
                  (s, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 text-xs rounded bg-green-600/20 text-green-800 dark:text-green-400"
                    >
                      {s}
                    </span>
                  ),
                )}
              </div>
            </div>

            {/* WEAKNESSES */}

            <div>
              <p className="font-semibold mb-2">Weaknesses</p>

              {!reports[activeReport].weaknesses?.length && (
                <p className="text-sm">None noted in this interview.</p>
              )}

              <div className="flex flex-wrap gap-2">
                {reports[activeReport].weaknesses?.map(
                  (w, i) => (
                    <span
                      key={i}
                      className="px-3 py-1 text-xs rounded bg-red-600/20 text-red-800 dark:text-red-400"
                    >
                      {w}
                    </span>
                  ),
                )}
              </div>
            </div>

            {transcripts[activeReport] && (
              <Transcript entries={transcripts[activeReport]} />
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
