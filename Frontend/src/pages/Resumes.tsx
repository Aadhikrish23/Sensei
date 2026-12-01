import { useEffect, useRef, useState } from "react";
import resumeApi from "../api/resume.api";
import { type Resume, type ResumeAnalysis } from "../types/resumes.types";

import { FileText } from "lucide-react";

import ConfirmButton from "../components/ui/ConfirmButton";
import {
  button,
  muted,
  primaryButton,
  sectionTitle,
  text,
} from "../components/ui/styles";
import EmptyState from "../components/ui/EmptyState";
import Modal from "../components/ui/Modal";
import Skeleton from "../components/ui/Skeleton";
import Table, { Cell, Row } from "../components/ui/Table";
import { pageBody } from "../components/PageHeader";
import AIAnalysisViewer from "../components/AIAnalysisViewer";
import toast from "react-hot-toast";
import { errorMessage } from "../utils/errorMessage";
import { formatDate } from "../utils/date";

// A label around a hidden file input, drawn as a button.
const chooser =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg border px-4 py-1.5 text-sm has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent";

export default function Resumes() {
  const [resumes, setResumes] = useState<Resume[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [analysis, setAnalysis] = useState<Record<string, ResumeAnalysis>>({});
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [activeAnalysis, setActiveAnalysis] = useState<string | null>(null);
  // One upload and one analysis at a time, so nothing is sent twice.
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState<string | null>(null);
  // The button that opened the analysis; it was disabled meanwhile.
  const opener = useRef<HTMLButtonElement | null>(null);

  /* ---------------- FETCH ---------------- */

  const fetchResumes = async () => {
    try {
      const res = await resumeApi.getAllResumes();
      setResumes(res.data);
      setFailed(false);
    } catch (err) {
      toast.error(errorMessage(err, "Failed to fetch resumes"));
    }
  };

  const load = () => {
    setFailed(false);
    resumeApi
      .getAllResumes()
      .then((response) => setResumes(response.data))
      // The API client shows the error.
      .catch(() => setFailed(true));
  };

  useEffect(() => {
    resumeApi
      .getAllResumes()
      .then((response) => setResumes(response.data))
      .catch(() => setFailed(true));
  }, []);

  /* ---------------- UPLOAD ---------------- */

  const handleUpload = async () => {
    if (!file) {
      toast.error("Please select a file");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("Resume", file);

      await resumeApi.uploadResume(formData);

      setFile(null);
      toast.success("Resume uploaded");

      fetchResumes();
    } catch (err) {
      toast.error(errorMessage(err, "Upload failed"));
    } finally {
      setUploading(false);
    }
  };

  /* ---------------- DELETE ---------------- */

  const handleDelete = async (id: string) => {
    try {
      await resumeApi.deleteResume(id);
      setResumes((prev) => prev && prev.filter((r) => r.id !== id));
    } catch (err) {
      // The API client shows why, for example a resume used by an interview.
      console.error(err);
    }
  };

  /* ---------------- ANALYZE ---------------- */

  const handleAnalyze = async (resumeId: string) => {
    setAnalyzing(resumeId);
    const toastId = toast.loading("Analyzing resume...");

    try {
      const result = await resumeApi.analyzeResume(resumeId);

      toast.success("Analysis completed", { id: toastId });

      setAnalysis((prev) => ({
        ...prev,
        [resumeId]: result.parsedData,
      }));

      setActiveAnalysis(resumeId);

      fetchResumes();
    } catch (err) {
      toast.error(errorMessage(err, "Resume analysis failed"), {
        id: toastId,
      });
      if (errorMessage(err, "").includes("Invalid resume")) {
        setResumes((prev) => prev && prev.filter((r) => r.id !== resumeId));
      }
    } finally {
      setAnalyzing(null);
    }
  };
  /* ---------------- DRAG DROP ---------------- */

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);

    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile && !uploading) {
      setFile(droppedFile);
    }
  };

  /* ---------------- UI ---------------- */

  return (
    <div className={pageBody}>
      {/* A file can be dropped anywhere on this box. */}
      <section
        aria-labelledby="upload"
        className={`flex flex-wrap items-center justify-between gap-4 rounded-xl border px-5 py-5 sm:px-6 ${
          dragging ? "border-accent bg-accent/10" : "bg-surface"
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          // Moving onto something inside the box is not leaving it.
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setDragging(false);
          }
        }}
        onDrop={handleDrop}
      >
        <div className="min-w-0 flex-[1_1_280px]">
          <h2 id="upload" className={sectionTitle}>
            Upload a resume
          </h2>
          <p className={muted}>
            A PDF. Drag it here or choose it, then analyze it to use it in
            interviews.
          </p>
          {file && (
            <p className={`mt-2 break-all ${text}`}>Selected: {file.name}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2.5">
          {/* The input stays focusable, only out of sight. */}
          <label
            className={`${chooser} ${
              file
                ? "border-control text-fg hover:bg-raised"
                : "border-accent bg-accent font-semibold text-on-accent hover:border-accent-hover hover:bg-accent-hover"
            }`}
          >
            {file ? "Choose another" : "Choose a PDF"}
            <input
              type="file"
              accept="application/pdf"
              className="sr-only"
              disabled={uploading}
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                // So that choosing the same file again is still a change.
                e.target.value = "";
              }}
            />
          </label>
          {file && (
            <button
              type="button"
              onClick={handleUpload}
              disabled={uploading}
              className={primaryButton}
            >
              {uploading ? "Uploading..." : "Upload resume"}
            </button>
          )}
        </div>
      </section>

      <Table
        title="Your resumes"
        columns={[
          { label: "Resume", className: "w-[45%]" },
          "Added",
          "Status",
          { label: "Actions", hidden: true },
        ]}
        empty={
          !resumes && failed ? (
            <div role="alert" className="space-y-3 py-4">
              <p className={text}>Your resumes didn't load.</p>
              <button type="button" className={button} onClick={load}>
                Try again
              </button>
            </div>
          ) : !resumes ? (
            <div className="py-4">
              <Skeleton label="Loading your resumes" />
            </div>
          ) : !resumes.length ? (
            <EmptyState
              icon={FileText}
              title="No resumes yet"
              description="Upload one above to start."
            />
          ) : undefined
        }
      >
        {resumes?.map((resume) => (
          <Row key={resume.id}>
            <Cell kind="main" className="break-all font-medium">
              {resume.title}
            </Cell>
            <Cell kind="detail" className="tabular-nums">
              {formatDate(resume.createdAt)}
            </Cell>
            <Cell>{resume.parsedData ? "Analyzed" : "Not analyzed yet"}</Cell>
            <Cell kind="actions">
              <button
                type="button"
                onClick={(e) => {
                  opener.current = e.currentTarget;
                  handleAnalyze(resume.id);
                }}
                disabled={analyzing !== null}
                className={button}
              >
                {analyzing === resume.id
                  ? resume.parsedData
                    ? "Opening..."
                    : "Analyzing..."
                  : resume.parsedData
                    ? "View analysis"
                    : "Analyze"}
                <span className="sr-only">: {resume.title}</span>
              </button>
              <ConfirmButton
                quiet
                context={resume.title}
                label="Delete"
                confirmLabel="Press again to delete"
                onConfirm={() => handleDelete(resume.id)}
              />
            </Cell>
          </Row>
        ))}
      </Table>

      <Modal
        label="Resume analysis"
        open={activeAnalysis !== null}
        onClose={() => {
          setActiveAnalysis(null);
          opener.current?.focus();
        }}
      >
        {activeAnalysis && analysis[activeAnalysis] && (
          <AIAnalysisViewer title="Resume analysis" data={analysis[activeAnalysis]} />
        )}
      </Modal>
    </div>
  );
}
