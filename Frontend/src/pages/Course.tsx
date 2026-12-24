import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import courseApi, { type Course as CourseData } from "../api/course.api";
import mockApi from "../api/mock.api";
import useStudyTime from "../hooks/useStudyTime";
import CurriculumRoadmap from "../components/course/CurriculumRoadmap";
import ModuleSection from "../components/course/ModuleSection";
import LanguagePanel from "../components/language/LanguagePanel";
import PageHeader, { pageBody } from "../components/PageHeader";
import LoadError from "../components/ui/LoadError";
import ProgressBar from "../components/ui/ProgressBar";
import Skeleton from "../components/ui/Skeleton";
import type { Run } from "../components/course/ItemRow";
import ConfirmButton from "../components/ui/ConfirmButton";
import { download, fileName, fileToCsv } from "../lib/curriculumFile";
import {
  button,
  buttonLink,
  card,
  field,
  muted,
  primaryButton,
  sectionTitle,
  text,
} from "../components/ui/styles";

const BACK = { to: "/courses", label: "All courses" };

function Drafting() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div role="status" className={`space-y-2 ${card}`}>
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
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [newModule, setNewModule] = useState("");
  // The roadmap's editing controls stay out of the way until asked for.
  const [managing, setManaging] = useState(false);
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
    // Load once per course, and again when asked to.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, attempt]);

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
        // Someone who knows the subject can be tested before starting it.
        everything: !course?.modules.some((m) =>
          m.items.some((i) => i.status !== "NOT_STARTED"),
        ),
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
      // The first module ends the empty state, which was showing this form.
      if (!course?.modules.length) setManaging(true);
      return updated;
    });
  };

  // The course as a file to edit anywhere and import again.
  const exportAs = (kind: "json" | "csv") =>
    run(async () => {
      const file = await courseApi.exportFile(courseId);
      if (kind === "json") {
        download(fileName(file.course.name, "json"), JSON.stringify(file, null, 2), "application/json");
      } else {
        download(fileName(file.course.name, "csv"), fileToCsv(file), "text/csv");
      }
    });

  // A language course has no place in the file format, so it is not offered.
  const exportButtons = course?.language ? null : (
    <div className="flex flex-wrap items-center gap-2">
      <span className={`text-sm ${muted}`}>Download as</span>
      <button type="button" className={button} disabled={busy} onClick={() => exportAs("json")}>
        JSON
      </button>
      <button type="button" className={button} disabled={busy} onClick={() => exportAs("csv")}>
        CSV
      </button>
    </div>
  );

  const remove = () =>
    run(async () => {
      await courseApi.remove(courseId);
      navigate("/courses", { replace: true });
    });

  if (!course) {
    return (
      <>
        <PageHeader title="Course" back={BACK} />
        <div className={pageBody}>
          {failed ? (
            <div className="rounded-xl border p-5">
              <LoadError
                message="We couldn't load this course."
                retry={() => {
                  setFailed(false);
                  setAttempt((n) => n + 1);
                }}
              >
                <Link to="/courses" className={buttonLink}>
                  Back to courses
                </Link>
              </LoadError>
            </div>
          ) : (
            <div className="rounded-xl border p-5">
              <Skeleton label="Loading course" lines={5} />
            </div>
          )}
        </div>
      </>
    );
  }

  // Courses with lessons, quizzes or checkpoints are laid out by group, as the
  // ready-made ones are. An imported one can still switch to the editable list.
  const grouped =
    Boolean(course.curriculum) ||
    course.modules.some((m) =>
      m.items.some((i) => i.type === "lesson" || i.type === "quiz" || i.type === "checkpoint"),
    );

  if (grouped) {
    return (
      <>
        <PageHeader title={course.name} back={BACK} />
        <div className={pageBody}>
          <CurriculumRoadmap course={course} testMe={testMe} busy={busy} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            {exportButtons}
            <Link to={`/courses/${course.id}/edit`} className={buttonLink}>
              Edit course
            </Link>
            <ConfirmButton
              className="ml-auto"
              quiet
              label="Delete course"
              confirmLabel="Press again to delete this course and your progress"
              disabled={busy}
              onConfirm={remove}
            />
          </div>
        </div>
      </>
    );
  }

  const { done, total } = course.progress;
  const studied = course.modules.some((m) =>
    m.items.some((i) => i.status !== "NOT_STARTED"),
  );
  // The module being worked on is the one open on arrival.
  const current = (
    course.modules.find((m) => m.items.some((i) => i.status !== "DONE")) ??
    course.modules[0]
  )?.id;
  const empty = !course.modules.length;
  // With no modules there is nothing to switch editing on for.
  const showManage = !drafting && (managing || empty);
  const testable = total > 0 && !course.language;

  return (
    <>
      <PageHeader title={course.name} back={BACK} />

      <div className={pageBody}>
        <section className="flex flex-wrap items-center justify-between gap-5 rounded-xl border bg-surface px-5 py-5 sm:px-6">
          <div className="min-w-0 flex-[1_1_320px] space-y-2">
            <p className={`[overflow-wrap:anywhere] ${muted}`}>
              {course.goal} ({course.level})
            </p>
            {total > 0 && (
              <>
                <p className={`[overflow-wrap:anywhere] ${text}`}>
                  <span className="tabular-nums">
                    {done} of {total} done.
                  </span>{" "}
                  {course.nextItem
                    ? `Next: ${course.nextItem.title}`
                    : "All items done."}
                </p>
                <div className="max-w-md">
                  <ProgressBar
                    label="Course progress"
                    value={done}
                    max={total}
                  />
                </div>
              </>
            )}
            {testable && (
              <p className={`text-sm ${muted}`}>
                {studied
                  ? "Test me is a 15-minute mock on the items you have started or finished."
                  : "Know this already? Test me is a 15-minute mock on the whole course. Once you start, it asks only about what you have studied."}
              </p>
            )}
          </div>
          {testable && (
            <button
              className={primaryButton}
              disabled={busy}
              onClick={testMe}
            >
              {busy ? "Working..." : "Test me"}
            </button>
          )}
        </section>

        {course.language && (
          <LanguagePanel
            courseId={course.id}
            code={course.language}
            onLevel={() => run(() => courseApi.get(courseId))}
          />
        )}

        {drafting && <Drafting />}

        {!drafting && empty && (
          <div className={`space-y-3 ${card}`}>
            <p className={text}>
              This course has no roadmap yet. Draft one, or add modules
              yourself.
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

        {!empty && (
          <section aria-labelledby="roadmap" className="rounded-xl border">
            <div className="flex min-h-[52px] flex-wrap items-center justify-between gap-3 px-3 py-2.5 sm:px-[18px]">
              <h2 id="roadmap" className={sectionTitle}>
                Roadmap
              </h2>
              <div className="flex flex-wrap gap-2">
                <Link to={`/courses/${course.id}/edit`} className={buttonLink}>
                  Open the editor
                </Link>
                <button
                  type="button"
                  className={button}
                  onClick={() => setManaging(!managing)}
                >
                  {managing ? "Done editing" : "Quick edit"}
                </button>
              </div>
            </div>

            {course.modules.map((module) => (
              <ModuleSection
                key={module.id}
                module={module}
                run={run}
                busy={busy}
                managing={managing}
                initiallyOpen={module.id === current}
              />
            ))}
          </section>
        )}

        {!empty && !drafting && exportButtons}

        {showManage && (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <form
              onSubmit={addModule}
              className="flex min-w-0 max-w-xl flex-[1_1_280px] flex-wrap gap-2"
            >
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
              quiet
              className="ml-auto"
              label="Delete course"
              confirmLabel="Press again to delete this course"
              disabled={busy}
              onConfirm={remove}
            />
          </div>
        )}
      </div>
    </>
  );
}
