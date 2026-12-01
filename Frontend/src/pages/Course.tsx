import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import courseApi, { type Course as CourseData } from "../api/course.api";
import mockApi from "../api/mock.api";
import useStudyTime from "../hooks/useStudyTime";
import ModuleSection from "../components/course/ModuleSection";
import LanguagePanel from "../components/language/LanguagePanel";
import ProgressBar from "../components/ui/ProgressBar";
import type { Run } from "../components/course/ItemRow";
import ConfirmButton from "../components/ui/ConfirmButton";
import {
  button,
  field,
  link,
  muted,
  primaryButton,
  text,
  pageTitle,
} from "../components/ui/styles";

function Drafting() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div role="status" className="space-y-2">
      <p className={text}>Drafting your roadmap. This usually takes under a minute.</p>
      <ProgressBar label="Drafting roadmap" />
      <p className={`text-sm tabular-nums ${muted}`}>{seconds}s</p>
    </div>
  );
}

export default function Course() {
  const { courseId = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [course, setCourse] = useState<CourseData | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [newModule, setNewModule] = useState("");
  const autoStarted = useRef(false);
  useStudyTime(courseId);

  const generate = useCallback(async () => {
    setDrafting(true);
    try {
      setCourse(await courseApi.generate(courseId));
    } catch (error) {
      // The course is saved; the button below tries again.
      console.error(error);
    } finally {
      setDrafting(false);
    }
  }, [courseId]);

  useEffect(() => {
    courseApi
      .get(courseId)
      .then((loaded) => {
        setCourse(loaded);
        if (
          location.state?.generate &&
          !loaded.modules.length &&
          !autoStarted.current
        ) {
          autoStarted.current = true;
          // Forget the request so a reload does not repeat it.
          navigate(location.pathname, { replace: true, state: null });
          generate();
        }
      })
      .catch(() => setFailed(true));
    // Load once per course.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId]);

  const run: Run = async (change) => {
    setBusy(true);
    try {
      const updated = await change();
      if (updated) setCourse(updated);
    } catch (error) {
      // The API client shows the message.
      console.error(error);
    } finally {
      setBusy(false);
    }
  };

  const testMe = () =>
    run(async () => {
      const session = await mockApi.start({
        round: "TOPIC",
        courseId,
        difficulty: "medium",
        durationMinutes: 15,
      });
      navigate(`/interview/${session.sessionId}`, { state: session });
    });

  const addModule = (event: FormEvent) => {
    event.preventDefault();
    run(async () => {
      const updated = await courseApi.addModule(courseId, newModule);
      setNewModule("");
      return updated;
    });
  };

  const remove = () =>
    run(async () => {
      await courseApi.remove(courseId);
      navigate("/courses", { replace: true });
    });

  if (!course) {
    return failed ? (
      <p role="alert" className={text}>
        We couldn't load this course.{" "}
        <Link to="/courses" className={link}>
          Back to courses
        </Link>
      </p>
    ) : (
      <p role="status" className={muted}>
        Loading...
      </p>
    );
  }

  const { done, total } = course.progress;
  const studied = course.modules.some((m) =>
    m.items.some((i) => i.status !== "NOT_STARTED"),
  );

  return (
    <div className="max-w-3xl space-y-10">
      <div className="space-y-3">
        <Link to="/courses" className={`text-sm ${link}`}>
          All courses
        </Link>
        <h1 className={`break-words ${pageTitle}`}>
          {course.name}
        </h1>
        <p className={`break-words ${muted}`}>
          {course.goal} ({course.level})
        </p>

        {total > 0 && (
          <>
            <ProgressBar label="Course progress" value={done} max={total} />
            <p className={`break-words ${text}`}>
              <span className="tabular-nums">
                {done} of {total} done.
              </span>{" "}
              {course.nextItem
                ? `Next: ${course.nextItem.title}`
                : "All items done."}
            </p>
          </>
        )}

        {total > 0 && !course.language && (
          <div className="space-y-1">
            <button
              className={primaryButton}
              disabled={busy || !studied}
              onClick={testMe}
            >
              {busy ? "Working..." : "Test me"}
            </button>
            <p className={`text-sm ${muted}`}>
              {studied
                ? "A 15-minute mock on the items you have started or finished."
                : "Start or finish an item to be tested on it."}
            </p>
          </div>
        )}
      </div>

      {course.language && (
        <LanguagePanel
          courseId={course.id}
          code={course.language}
          onLevel={() => run(() => courseApi.get(courseId))}
        />
      )}

      {drafting && <Drafting />}

      {!drafting && !course.modules.length && (
        <div className="space-y-3">
          <p className={text}>
            This course has no roadmap yet. Draft one, or add modules yourself.
          </p>
          {/* A language course already has its practice tool's primary button. */}
          <button
            className={course.language ? button : primaryButton}
            onClick={generate}
            disabled={busy}
          >
            Draft roadmap
          </button>
        </div>
      )}

      {course.modules.map((module) => (
        <ModuleSection key={module.id} module={module} run={run} busy={busy} />
      ))}

      {!drafting && (
        <div className="space-y-6">
          <form onSubmit={addModule} className="flex flex-wrap gap-2">
            <input
              required
              maxLength={200}
              aria-label="New module title"
              placeholder="Add a module"
              value={newModule}
              onChange={(e) => setNewModule(e.target.value)}
              className={`${field} min-w-0 flex-1`}
            />
            <button type="submit" disabled={busy} className={button}>
              Add module
            </button>
          </form>

          <ConfirmButton
            label="Delete course"
            confirmLabel="Press again to delete this course"
            disabled={busy}
            onConfirm={remove}
          />
        </div>
      )}
    </div>
  );
}
