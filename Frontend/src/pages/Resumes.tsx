import { useEffect, useState } from "react";
import resumeApi from "../api/resume.api";
import { type Resume, type ResumeAnalysis } from "../types/resumes.types";

import { FileText, UploadCloud } from "lucide-react";

import ConfirmButton from "../components/ui/ConfirmButton";
import {
  button,
  divider,
  link,
  muted,
  pageTitle,
  primaryButton,
  sectionTitle,
  text,
} from "../components/ui/styles";
import EmptyState from "../components/ui/EmptyState";
import Modal from "../components/ui/Modal";
import AIAnalysisViewer from "../components/AIAnalysisViewer";
import toast from "react-hot-toast";
import { errorMessage } from "../utils/errorMessage";

export default function Resumes() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [analysis, setAnalysis] = useState<Record<string, ResumeAnalysis>>({});
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [activeAnalysis, setActiveAnalysis] = useState<string | null>(null);

  /* ---------------- FETCH ---------------- */

  const fetchResumes = async () => {
    try {
      const res = await resumeApi.getAllResumes();
      setResumes(res.data);
    } catch (err) {
      toast.error(errorMessage(err, "Failed to fetch resumes"));
    }
  };

  useEffect(() => {
    resumeApi.getAllResumes()
      .then((response) => setResumes(response.data))
      // The API client shows the error.
      .catch(console.error);
  }, []);

  /* ---------------- UPLOAD ---------------- */

  const handleUpload = async () => {
    if (!file) {
      toast.error("Please select a file");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("Resume", file);

      await resumeApi.uploadResume(formData);

      setFile(null);
      toast.success("Resume uploaded");

      fetchResumes();
    } catch (err) {
      toast.error(errorMessage(err, "Upload failed"));
    }
  };

  /* ---------------- DELETE ---------------- */

  const handleDelete = async (id: string) => {
    try {
      await resumeApi.deleteResume(id);
      setResumes((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      // The API client shows why, for example a resume used by an interview.
      console.error(err);
    }
  };

  /* ---------------- ANALYZE ---------------- */

  const handleAnalyze = async (resumeId: string) => {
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
        setResumes((prev) => prev.filter((r) => r.id !== resumeId));
      }
    }
  };
  /* ---------------- DRAG DROP ---------------- */

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);

    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) {
      setFile(droppedFile);
    }
  };

  /* ---------------- UI ---------------- */

  return (
    <div className="max-w-3xl space-y-8">
      <div className="space-y-2">
        <h1 className={pageTitle}>Resumes</h1>
        <p className={muted}>Upload a PDF, then analyze it to use it in interviews.</p>
      </div>

      <div
        className={`flex flex-col items-center rounded-xl border-2 border-dashed p-8 text-center ${
          dragging ? "border-samurai-primary bg-samurai-primary/10" : divider
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <UploadCloud size={32} className="mb-3 text-samurai-primary dark:text-ninja-accent" aria-hidden="true" />
        <p className={`font-medium ${text}`}>Drag your resume here</p>
        {/* The input stays focusable, only out of sight. */}
        <label className={`mt-1 cursor-pointer ${link} focus-within:underline`}>
          or choose a file
          <input
            type="file"
            accept="application/pdf"
            className="sr-only"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        </label>
        {file && (
          <>
            <p className={`mt-3 break-all text-sm ${text}`}>Selected: {file.name}</p>
            <button type="button" onClick={handleUpload} className={`mt-3 ${primaryButton}`}>
              Upload resume
            </button>
          </>
        )}
      </div>

      <section className="space-y-3">
        <h2 className={sectionTitle}>Your resumes</h2>
        {resumes.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No resumes yet"
            description="Upload one above to start."
          />
        ) : (
          <ul className={`divide-y ${divider}`}>
            {resumes.map((resume) => (
              <li
                key={resume.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className={`break-words font-medium ${text}`}>{resume.title}</p>
                  <p className={`text-sm ${muted}`}>
                    {resume.parsedData ? "Analyzed" : "Not analyzed yet"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleAnalyze(resume.id)}
                    className={resume.parsedData ? button : primaryButton}
                  >
                    {resume.parsedData ? "View analysis" : "Analyze"}
                  </button>
                  <ConfirmButton
                    label="Delete"
                    confirmLabel="Press again to delete"
                    onConfirm={() => handleDelete(resume.id)}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal
        label="Resume analysis"
        open={activeAnalysis !== null}
        onClose={() => setActiveAnalysis(null)}
      >
        {activeAnalysis && analysis[activeAnalysis] && (
          <AIAnalysisViewer title="Resume analysis" data={analysis[activeAnalysis]} />
        )}
      </Modal>
    </div>
  );
}
