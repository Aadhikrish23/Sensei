import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import activityApi, { type Activity } from "../api/activity.api";
import interviewApi from "../api/interview.api";
import resumeApi from "../api/resume.api";
import jdApi from "../api/jd.api";
import courseApi, { type CourseSummary } from "../api/course.api";
import problemApi, { isDue, type ProblemSummary } from "../api/problem.api";
import ActivityList from "../components/ActivityList";
import type { InterviewSession } from "../types/interview.types";

type Data = {
  sessions: InterviewSession[];
  activity: Activity[];
  hasDocuments: boolean;
  courses: CourseSummary[];
  problems: ProblemSummary[];
};

const primaryAction =
  "inline-block rounded-lg bg-samurai-primary px-6 py-3 font-medium text-white hover:bg-samurai-primaryHover dark:bg-ninja-primary dark:hover:bg-ninja-primaryHover";

export default function Dashboard() {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    Promise.all([
      interviewApi.getSessions(),
      // The dashboard still works if the API has no activity route yet.
      activityApi.list(5).catch((): Activity[] => []),
      resumeApi.getAllResumes(),
      jdApi.getAllJDs(),
      courseApi.list().catch((): CourseSummary[] => []),
      problemApi.list().catch((): ProblemSummary[] => []),
    ])
      .then(([sessions, activity, resumes, jobs, courses, problems]) =>
        setData({
          sessions,
          activity,
          courses,
          problems,
          hasDocuments: resumes.data.length > 0 && jobs.data.length > 0,
        }),
      )
      .catch(() => setFailed(true));
  }, []);

  const unfinished = data?.sessions.find((s) => !s.completed);
  const completed = data?.sessions.filter((s) => s.completed).length ?? 0;

  const studying = data?.courses.filter((c) => c.nextItem).slice(0, 3) ?? [];

  const due = data?.problems.filter(isDue) ?? [];

  // One suggested next step, chosen from where the user actually is.
  const next = !data
    ? null
    : unfinished
      ? {
          text: "You have an interview in progress.",
          to: `/interview/${unfinished.id}`,
          action: "Resume interview",
        }
      : !data.hasDocuments
        ? {
            text: "Add a resume and a job description to start practising.",
            to: "/profile",
            action: "Set up profile",
          }
        : {
            text: "Ready for another round?",
            to: "/mocks",
            action: "Start a mock interview",
          };

  return (
    <div className="max-w-3xl space-y-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-samurai-text dark:text-ninja-text">
          Dashboard
        </h1>

        {data && (
          <p className="text-samurai-muted dark:text-ninja-muted">
            {completed === 0
              ? "No mock interviews finished yet."
              : `${completed} mock ${completed === 1 ? "interview" : "interviews"} finished.`}
          </p>
        )}
      </div>

      {failed && (
        <p role="alert" className="text-samurai-text dark:text-ninja-text">
          We couldn't load your dashboard. Reload the page to try again.
        </p>
      )}

      {!data && !failed && (
        <p role="status" className="text-samurai-muted dark:text-ninja-muted">
          Loading...
        </p>
      )}

      {next && (
        <section className="space-y-4">
          <p className="text-lg text-samurai-text dark:text-ninja-text">
            {next.text}
          </p>
          <Link to={next.to} className={primaryAction}>
            {next.action}
          </Link>
        </section>
      )}

      {studying.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold text-samurai-text dark:text-ninja-text">
            Continue learning
          </h2>
          <ul className="divide-y divide-samurai-border dark:divide-ninja-border">
            {studying.map((course) => (
              <li key={course.id} className="py-3">
                <Link
                  to={`/courses/${course.id}`}
                  className="break-words font-medium text-samurai-text underline-offset-4 hover:underline dark:text-ninja-text"
                >
                  {course.nextItem!.title}
                </Link>
                <p className="text-sm tabular-nums text-samurai-muted dark:text-ninja-muted">
                  {course.name}, {course.progress.done} of{" "}
                  {course.progress.total} done
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {due.length > 0 && (
        <section>
          <h2 className="text-xl font-semibold text-samurai-text dark:text-ninja-text">
            Due for revisit
          </h2>
          <ul className="divide-y divide-samurai-border dark:divide-ninja-border">
            {due.map((problem) => (
              <li key={problem.id} className="py-3">
                <Link
                  to={`/coding/${problem.id}`}
                  className="font-medium text-samurai-text underline-offset-4 hover:underline dark:text-ninja-text"
                >
                  {problem.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {data && data.activity.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-semibold text-samurai-text dark:text-ninja-text">
              Recent activity
            </h2>
            <Link
              to="/reviews"
              className="text-sm text-samurai-primary underline-offset-4 hover:underline dark:text-ninja-accent"
            >
              All activity
            </Link>
          </div>
          <ActivityList items={data.activity} />
        </section>
      )}
    </div>
  );
}
