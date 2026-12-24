import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import jdApi from "../api/jd.api";
import AIAnalysisViewer from "../components/AIAnalysisViewer";

import { type JobDescription, type JDAnalysis } from "../types/jd.types";

import ConfirmButton from "../components/ui/ConfirmButton";
import {
  button,
  field,
  muted,
  primaryButton,
  sectionTitle,
  text,
} from "../components/ui/styles";
import Modal from "../components/ui/Modal";
import EmptyState from "../components/ui/EmptyState";
import Skeleton from "../components/ui/Skeleton";
import Table, { Cell, Row } from "../components/ui/Table";
import { pageBody } from "../components/PageHeader";

import { Briefcase } from "lucide-react";
import toast from "react-hot-toast";
import { errorMessage } from "../utils/errorMessage";
import { formatDate } from "../utils/date";

// The server's limit (Backend/src/validations/jd.validation.ts).
const MAX_TEXT = 15000;

export default function Jobs() {
  const [jobs, setJobs] = useState<JobDescription[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [analysis, setAnalysis] = useState<Record<string, JDAnalysis>>({});
  const [activeAnalysis, setActiveAnalysis] = useState<string | null>(null);

  // The form opens on request, or by itself when there is nothing to list.
  const [adding, setAdding] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);
  // One save and one analysis at a time, so nothing is sent twice.
  const [saving, setSaving] = useState(false);
  const [analyzing, setAnalyzing] = useState<string | null>(null);
  // The button that opened the analysis; it was disabled meanwhile.
  const opener = useRef<HTMLButtonElement | null>(null);

  const [title, setTitle] = useState("");
  const [roleCategory, setRoleCategory] = useState("");
  const [rawText, setRawText] = useState("");

  const length = rawText.trim().length;
  const tooLong = length > MAX_TEXT;

  const showForm = adding || jobs?.length === 0;

  /* ---------- FETCH ---------- */

  const fetchJobs = async () => {
    try {
      const response = await jdApi.getAllJDs();
      setJobs(response.data);
      setFailed(false);
    } catch (error) {
      console.error(error);
      toast.error("Failed to fetch job descriptions");
    }
  };

  const load = () => {
    setFailed(false);
    jdApi
      .getAllJDs()
      .then((response) => setJobs(response.data))
      // The API client shows the error.
      .catch(() => setFailed(true));
  };

  useEffect(() => {
    jdApi
      .getAllJDs()
      .then((response) => setJobs(response.data))
      .catch(() => setFailed(true));
  }, []);

  const close = () => {
    // The button that opened the form is back before it takes the focus.
    flushSync(() => setAdding(false));
    addButton.current?.focus();
  };

  /* ---------- CREATE ---------- */

  const handleCreateJD = async () => {
    if (!title || !rawText) {
      toast.error("Add a title and the job description text");
      return;
    }
    // The message is under the text.
    if (tooLong) return;

    setSaving(true);
    try {
      await jdApi.createJD({
        title,
        rawText,
        roleCategory,
      });

      setTitle("");
      setRoleCategory("");
      setRawText("");
      setAdding(false);

      toast.success("Job description created");

      fetchJobs();
    } catch (error) {
      // The API client says why.
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  /* ---------- DELETE ---------- */

  const handleDelete = async (id: string) => {
    try {
      await jdApi.deleteJD(id);

      setJobs((prev) => prev && prev.filter((job) => job.id !== id));

      toast.success("Job description deleted");
    } catch (error) {
      // The API client shows why, for example a job used by an interview.
      console.error(error);
    }
  };

  /* ---------- ANALYZE ---------- */

  const handleAnalyze = async (jdId: string) => {
    setAnalyzing(jdId);
    const toastId = toast.loading("Analyzing the job description...");

    try {
      const result = await jdApi.analyzeJD(jdId);

      toast.success("Analysis completed", { id: toastId });

      setAnalysis((prev) => ({
        ...prev,
        [jdId]: result.parsedData,
      }));

      setActiveAnalysis(jdId);
      fetchJobs();
    } catch (error) {
      toast.error(errorMessage(error, "Job description analysis failed"), {
        id: toastId,
      });
    } finally {
      setAnalyzing(null);
    }
  };

  /* ---------- UI ---------- */

  const labelled = `block space-y-1 text-sm ${text}`;

  return (
    <div className={pageBody}>
      {/* The same banner as the resume upload; the form opens inside it. */}
      <section
        aria-labelledby="add-job"
        className="space-y-4 rounded-xl border bg-surface px-5 py-5 sm:px-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-[1_1_280px]">
            <h2 id="add-job" className={sectionTitle}>
              Add a job
            </h2>
            <p className={muted}>
              Paste the job description, then analyze it to use it in
              interviews.
            </p>
          </div>
          {!showForm && (
            <button
              ref={addButton}
              type="button"
              className={primaryButton}
              onClick={() => setAdding(true)}
            >
              Add a job
            </button>
          )}
        </div>

        {showForm && (
          <div className="max-w-2xl space-y-4">
            <label className={labelled}>
              <span className="block">Title</span>
              <input
                type="text"
                // Only when asked for; arriving on the page moves no focus.
                autoFocus={adding}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={`${field} w-full`}
              />
            </label>
            <label className={labelled}>
              <span className="block">Role category (optional)</span>
              <input
                type="text"
                value={roleCategory}
                onChange={(e) => setRoleCategory(e.target.value)}
                className={`${field} w-full`}
              />
            </label>
            <label className={labelled}>
              <span className="block">Job description</span>
              <textarea
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                rows={6}
                aria-invalid={tooLong}
                aria-describedby="job-text-limit"
                className={`${field} w-full`}
              />
            </label>
            <p
              id="job-text-limit"
              role={tooLong ? "alert" : undefined}
              className={`!mt-1 text-sm tabular-nums ${tooLong ? "text-danger" : muted}`}
            >
              {length.toLocaleString()} of {MAX_TEXT.toLocaleString()} characters.
              {tooLong && " Shorten it to save this job."}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCreateJD}
                disabled={saving}
                className={primaryButton}
              >
                {saving ? "Saving..." : "Save job"}
              </button>
              {!!jobs?.length && (
                <button type="button" onClick={close} className={button}>
                  Cancel
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      <Table
        title="Your jobs"
        columns={[
          { label: "Job", className: "w-[45%]" },
          "Added",
          "Status",
          { label: "Actions", hidden: true },
        ]}
        empty={
          !jobs && failed ? (
            <div role="alert" className="space-y-3 py-4">
              <p className={text}>Your jobs didn't load.</p>
              <button type="button" className={button} onClick={load}>
                Try again
              </button>
            </div>
          ) : !jobs ? (
            <div className="py-4">
              <Skeleton label="Loading your jobs" />
            </div>
          ) : !jobs.length ? (
            <EmptyState
              icon={Briefcase}
              title="No jobs yet"
              description="Add one above to practise for it."
            />
          ) : undefined
        }
      >
        {jobs?.map((job) => (
          <Row key={job.id}>
            <Cell kind="main" className="break-words font-medium">
              {job.title}
            </Cell>
            <Cell kind="detail" className="tabular-nums">
              {formatDate(job.createdAt)}
            </Cell>
            <Cell>{job.parsedData ? "Analyzed" : "Not analyzed yet"}</Cell>
            <Cell kind="actions">
              <button
                type="button"
                onClick={(e) => {
                  opener.current = e.currentTarget;
                  handleAnalyze(job.id);
                }}
                disabled={analyzing !== null}
                className={button}
              >
                {analyzing === job.id
                  ? job.parsedData
                    ? "Opening..."
                    : "Analyzing..."
                  : job.parsedData
                    ? "View analysis"
                    : "Analyze"}
                <span className="sr-only">: {job.title}</span>
              </button>
              <ConfirmButton
                quiet
                context={job.title}
                label="Delete"
                confirmLabel="Press again to delete"
                onConfirm={() => handleDelete(job.id)}
              />
            </Cell>
          </Row>
        ))}
      </Table>

      <Modal
        label="Job analysis"
        open={activeAnalysis !== null}
        onClose={() => {
          setActiveAnalysis(null);
          opener.current?.focus();
        }}
      >
        {activeAnalysis && analysis[activeAnalysis] && (
          <AIAnalysisViewer title="Job analysis" data={analysis[activeAnalysis]} />
        )}
      </Modal>
    </div>
  );
}
