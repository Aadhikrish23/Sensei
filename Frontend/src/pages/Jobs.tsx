import { useEffect, useState } from "react";
import jdApi from "../api/jd.api";
import AIAnalysisViewer from "../components/AIAnalysisViewer";

import { type JobDescription, type JDAnalysis } from "../types/jd.types";

import ConfirmButton from "../components/ui/ConfirmButton";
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
import Modal from "../components/ui/Modal";
import EmptyState from "../components/ui/EmptyState";

import { Briefcase } from "lucide-react";
import toast from "react-hot-toast";
import { errorMessage } from "../utils/errorMessage";

export default function Jobs() {
  const [jobs, setJobs] = useState<JobDescription[]>([]);
  const [analysis, setAnalysis] = useState<Record<string, JDAnalysis>>({});
  const [activeAnalysis, setActiveAnalysis] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [roleCategory, setRoleCategory] = useState("");
  const [rawText, setRawText] = useState("");

  /* ---------- FETCH ---------- */

  const fetchJobs = async () => {
    try {
      const response = await jdApi.getAllJDs();
      setJobs(response.data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to fetch job descriptions");
    }
  };

  useEffect(() => {
    jdApi.getAllJDs()
      .then((response) => setJobs(response.data))
      // The API client shows the error.
      .catch(console.error);
  }, []);

  /* ---------- CREATE ---------- */

  const handleCreateJD = async () => {
    if (!title || !rawText) {
      toast.error("Add a title and the job description text");
      return;
    }

    try {
      await jdApi.createJD({
        title,
        rawText,
        roleCategory,
      });

      setTitle("");
      setRoleCategory("");
      setRawText("");

      toast.success("Job description created");

      fetchJobs();
    } catch (error) {
      console.error(error);
      toast.error("Failed to create JD");
    }
  };

  /* ---------- DELETE ---------- */

  const handleDelete = async (id: string) => {
    try {
      await jdApi.deleteJD(id);

      setJobs((prev) => prev.filter((job) => job.id !== id));

      toast.success("Job description deleted");
    } catch (error) {
      // The API client shows why, for example a job used by an interview.
      console.error(error);
    }
  };

  /* ---------- ANALYZE ---------- */

  const handleAnalyze = async (jdId: string) => {

  const toastId = toast.loading("Analyzing JD...");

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

    toast.error(errorMessage(error, "JD analysis failed"), { id: toastId });

  }

};

  /* ---------- UI ---------- */

  return (
    <div className="max-w-3xl space-y-8">
      <div className="space-y-2">
        <h1 className={pageTitle}>Job descriptions</h1>
        <p className={muted}>Save the jobs you want to practise for.</p>
      </div>

      <section className={`space-y-4 ${panel}`}>
        <h2 className={sectionTitle}>Add a job</h2>
        <label className={`block space-y-1 text-sm ${text}`}>
          <span className="block">Title</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className={`${field} w-full`}
          />
        </label>
        <label className={`block space-y-1 text-sm ${text}`}>
          <span className="block">Role category (optional)</span>
          <input
            type="text"
            value={roleCategory}
            onChange={(e) => setRoleCategory(e.target.value)}
            className={`${field} w-full`}
          />
        </label>
        <label className={`block space-y-1 text-sm ${text}`}>
          <span className="block">Job description</span>
          <textarea
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={6}
            className={`${field} w-full`}
          />
        </label>
        <button type="button" onClick={handleCreateJD} className={primaryButton}>
          Save job
        </button>
      </section>

      <section className="space-y-3">
        <h2 className={sectionTitle}>Your jobs</h2>
        {jobs.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No jobs yet"
            description="Add one above to practise for it."
          />
        ) : (
          <ul className={`divide-y ${divider}`}>
            {jobs.map((job) => (
              <li
                key={job.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <p className={`break-words font-medium ${text}`}>{job.title}</p>
                  <p className={`text-sm ${muted}`}>
                    {job.parsedData ? "Analyzed" : "Not analyzed yet"}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleAnalyze(job.id)}
                    className={job.parsedData ? button : primaryButton}
                  >
                    {job.parsedData ? "View analysis" : "Analyze"}
                  </button>
                  <ConfirmButton
                    label="Delete"
                    confirmLabel="Press again to delete"
                    onConfirm={() => handleDelete(job.id)}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal
        label="Job analysis"
        open={activeAnalysis !== null}
        onClose={() => setActiveAnalysis(null)}
      >
        {activeAnalysis && analysis[activeAnalysis] && (
          <AIAnalysisViewer title="Job analysis" data={analysis[activeAnalysis]} />
        )}
      </Modal>
    </div>
  );
}
