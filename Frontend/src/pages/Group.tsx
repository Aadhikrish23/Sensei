import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import courseApi, { type Course } from "../api/course.api";
import mockApi from "../api/mock.api";
import useStudyTime from "../hooks/useStudyTime";
import CheckpointPanel from "../components/course/CheckpointPanel";
import LessonView from "../components/course/LessonView";
import PracticeView from "../components/course/PracticeView";
import QuizView from "../components/course/QuizView";
import { nextStep, STEP_LABEL, stepOf, type Step } from "../components/course/groupStats";
import type { Run } from "../components/course/ItemRow";
import PageHeader, { pageBody } from "../components/PageHeader";
import LoadError from "../components/ui/LoadError";
import Skeleton from "../components/ui/Skeleton";
import { buttonLink, muted } from "../components/ui/styles";

const isStep = (value: string | null): value is Step =>
  value === "lesson" || value === "quiz" || value === "practice" || value === "checkpoint";

// One group of a ready-made course: its lesson, quiz, problems and checkpoint.
export default function Group() {
  const { courseId = "", moduleId = "" } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const [course, setCourse] = useState<Course | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  useStudyTime(courseId);

  useEffect(() => {
    courseApi
      .get(courseId)
      .then(setCourse)
      .catch(() => setFailed(true));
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

  const back = { to: `/courses/${courseId}`, label: course?.name ?? "Course" };
  const module = course?.modules.find((m) => m.id === moduleId);

  if (!course || !module) {
    return (
      <>
        <PageHeader title="Group" back={back} />
        <div className={pageBody}>
          <div className="rounded-xl border p-5">
            {failed || (course && !module) ? (
              <LoadError
                message="We couldn't load this group."
                retry={() => {
                  setFailed(false);
                  setCourse(null);
                  setAttempt((n) => n + 1);
                }}
              >
                <Link to={`/courses/${courseId}`} className={buttonLink}>
                  Back to the course
                </Link>
              </LoadError>
            ) : (
              <Skeleton label="Loading group" lines={5} />
            )}
          </div>
        </div>
      </>
    );
  }

  const stats = stepOf(module);
  const index = course.modules.findIndex((m) => m.id === module.id);
  const asked = params.get("step");
  const requested = isStep(asked) ? asked : nextStep(stats);
  // A group without a lesson has only practice and a checkpoint.
  const step: Step =
    (requested === "lesson" && !stats.lesson) || (requested === "quiz" && !stats.quiz)
      ? "practice"
      : requested;
  const go = (to: Step) => {
    setParams({ step: to });
    window.scrollTo({ top: 0 });
  };

  const rail: { step: Step; label: string; done: boolean }[] = [
    ...(stats.lesson
      ? [{ step: "lesson" as const, label: "Lesson", done: stats.lesson.status === "DONE" }]
      : []),
    ...(stats.quiz
      ? [
          {
            step: "quiz" as const,
            label: stats.quiz.data?.total
              ? `Quiz, ${stats.quiz.data.score ?? 0} of ${stats.quiz.data.total} right`
              : "Quiz",
            done: stats.quiz.status === "DONE",
          },
        ]
      : []),
    {
      step: "practice",
      label: `Practice, ${stats.done} of ${stats.problems.length} done`,
      done: stats.status === "Done",
    },
    // An imported group may have its checkpoint turned off.
    ...(stats.checkpoint || course.curriculum
      ? [{ step: "checkpoint" as const, label: "Checkpoint, 15 minutes", done: false }]
      : []),
  ];

  const finishLesson = () =>
    run(async () => {
      const lesson = stats.lesson;
      const updated =
        lesson && lesson.status !== "DONE"
          ? await courseApi.updateItem(lesson.id, { status: "DONE" })
          : undefined;
      go("quiz");
      return updated;
    });

  const startCheckpoint = () =>
    run(async () => {
      const session = await mockApi.start({
        round: "TOPIC",
        courseId,
        moduleId,
        difficulty: "medium",
        durationMinutes: 15,
      });
      navigate(`/interview/${session.sessionId}`, { state: session });
    });

  return (
    <>
      <PageHeader title={module.title} back={back} />

      <div className={`${pageBody} md:flex-row md:flex-wrap md:items-start md:gap-8`}>
        <nav aria-label="Steps in this group" className="flex flex-col gap-1 md:w-[220px] md:shrink-0">
          <p className={`mb-1.5 ${muted}`}>
            Group {index + 1} of {course.modules.length}
          </p>
          {rail.map((entry, n) => {
            const current = entry.step === step;
            return (
              <button
                key={entry.step}
                type="button"
                aria-current={current ? "step" : undefined}
                onClick={() => go(entry.step)}
                className={`flex min-h-11 items-start gap-2.5 rounded-lg px-2.5 py-2.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
                  current ? "bg-raised font-medium" : "text-muted hover:bg-raised hover:text-fg"
                }`}
              >
                <span aria-hidden="true" className={entry.done || current ? "text-accent" : ""}>
                  {entry.done ? "✓" : n + 1}
                </span>
                <span>
                  {entry.label}
                  {entry.done && <span className="sr-only"> (done)</span>}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="min-w-0 max-w-[820px] flex-[1_1_520px]">
          {step === "lesson" && (
            <LessonView key={module.id} itemId={stats.lesson?.id ?? ""} onNext={finishLesson} onSkip={() => go("practice")} />
          )}
          {step === "quiz" && stats.quiz && (
            <QuizView
              key={module.id}
              itemId={stats.quiz.id}
              item={stats.quiz}
              onGraded={() => run(() => courseApi.get(courseId))}
              onNext={() => go("practice")}
            />
          )}
          {step === "practice" && (
            <div className="flex flex-col gap-6">
              <PracticeView
                stats={stats}
                title={module.title}
                run={run}
                busy={busy}
                onLesson={stats.lesson ? () => go("lesson") : undefined}
                curriculum={course.curriculum}
              />
              {(stats.checkpoint || course.curriculum) && (
                <CheckpointPanel stats={stats} busy={busy} onStart={startCheckpoint} />
              )}
            </div>
          )}
          {step === "checkpoint" && (
            <div className="flex flex-col gap-6">
              <header className="space-y-2">
                <h2 className="[overflow-wrap:anywhere] text-[32px] font-semibold leading-tight tracking-tight">
                  {STEP_LABEL.checkpoint}: {module.title}
                </h2>
                <p className={`text-[17px] leading-relaxed ${muted}`}>
                  A 15-minute mock interview on this group only. It is the quickest way to find
                  out whether the technique holds up when someone is asking.
                </p>
              </header>
              <CheckpointPanel stats={stats} busy={busy} onStart={startCheckpoint} heading="h2" />
            </div>
          )}
        </div>
      </div>
    </>
  );
}
