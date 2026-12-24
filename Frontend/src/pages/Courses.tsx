import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import courseApi, {
  type Curriculum,
  type CourseSummary,
  type Track,
} from "../api/course.api";
import PageHeader, { pageBody } from "../components/PageHeader";
import LoadError from "../components/ui/LoadError";
import ProgressBar from "../components/ui/ProgressBar";
import Skeleton from "../components/ui/Skeleton";
import Table, { Cell, Row } from "../components/ui/Table";
import {
  button,
  buttonLink,
  itemLink,
  link,
  panel,
  primaryButton,
  sectionTitle,
} from "../components/ui/styles";

const TRACKS: { value: Track; label: string }[] = [
  { value: "TECH", label: "Tech and programming" },
  { value: "LANGUAGE", label: "Language" },
];

export default function Courses() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<CourseSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState<Curriculum[]>([]);
  const [starting, setStarting] = useState<string | null>(null);

  const load = useCallback(() => {
    courseApi.curricula().then(setReady).catch(console.error);
    courseApi
      .list()
      .then(setCourses)
      .catch(() => setFailed(true));
  }, []);

  useEffect(load, [load]);

  const retry = () => {
    setFailed(false);
    load();
  };

  // Opens the person's copy of a ready-made course, making it the first time.
  const open = async (curriculum: string) => {
    setStarting(curriculum);
    try {
      const { id } = await courseApi.startCurriculum(curriculum);
      navigate(`/courses/${id}`);
    } catch (error) {
      console.error(error);
      setStarting(null);
    }
  };



  return (
    <>
      <PageHeader title="Courses">
        {courses && (
          <Link to="/courses/import" className={buttonLink}>
            Import a curriculum
          </Link>
        )}
        {courses && (
          <Link to="/courses/new" className={`${buttonLink} !border-accent !bg-accent font-semibold !text-on-accent`}>
            New course
          </Link>
        )}
      </PageHeader>

      <div className={pageBody}>
        {failed && (
          <div className="rounded-xl border p-5">
            <LoadError message="We couldn't load your courses." retry={retry} />
          </div>
        )}

        {!courses && !failed && (
          <div className="rounded-xl border p-5">
            <Skeleton label="Loading your courses" lines={5} />
          </div>
        )}

        {courses && ready.length > 0 && (
          <section aria-labelledby="ready-made" className={`space-y-4 ${panel}`}>
            <div>
              <h2 id="ready-made" className={sectionTitle}>
                Ready-made courses
              </h2>
              <p className="text-muted">
                Written once and the same for everyone. Nothing here is drafted by AI.
              </p>
              <p className="mt-2 text-muted">
                Preparing for a job? Start with the language you will use, Python or JavaScript,
                then DSA for coding rounds. Add SQL, React or System design when the job asks for
                it, and take a <Link to="/mocks" className={link}>mock interview</Link> every week
                or so.
              </p>
            </div>
            <ul className="space-y-3">
              {ready.map((course) => {
                const mine = courses.find((c) => c.curriculum === course.id);
                return (
                  <li
                    key={course.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-4"
                  >
                    <div className="min-w-0 flex-[1_1_320px]">
                      <h3 className="font-semibold">{course.name}</h3>
                      <p className="text-sm text-muted">{course.summary}</p>
                      {mine && (
                        <p className="mt-1 text-sm tabular-nums text-muted">
                          {mine.progress.done} of {mine.progress.total} problems done
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      className={mine ? button : primaryButton}
                      disabled={starting !== null}
                      onClick={() => open(course.id)}
                    >
                      {starting === course.id ? "Opening..." : mine ? "Open" : "Start course"}
                      <span className="sr-only">: {course.name}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {courses?.length === 0 && (
          <section className={`space-y-3 ${panel}`}>
            <h2 className={sectionTitle}>No courses yet</h2>
            <p className="text-muted">Start a ready-made course, draft one with AI, or bring your own plan.</p>
            <Link to="/courses/new" className={buttonLink}>
              Start a course
            </Link>
          </section>
        )}

        {TRACKS.map((track) => {
          const list = courses?.filter((c) => c.track === track.value) ?? [];
          if (!list.length) return null;

          return (
            <Table
              key={track.value}
              title={track.label}
              columns={[
                { label: "Course", className: "w-[34%]" },
                { label: "Progress", className: "w-[220px]" },
                "Next",
              ]}
            >
              {list.map((course) => {
                const { done, total } = course.progress;
                return (
                  <Row key={course.id} pressable>
                    <Cell kind="main">
                      <Link
                        to={`/courses/${course.id}`}
                        className={`${itemLink} inline-flex items-center [overflow-wrap:anywhere] font-medium focus-visible:!-outline-offset-2 max-sm:after:absolute max-sm:after:inset-0 sm:[@media(pointer:coarse)]:min-h-11`}
                      >
                        {course.name}
                      </Link>
                    </Cell>
                    <Cell kind="line">
                      <span className="tabular-nums">
                        {done} of {total} done
                      </span>
                      <span className="mt-1.5 block w-full max-w-[180px]">
                        <ProgressBar
                          label={`Progress in ${course.name}`}
                          value={done}
                          max={total || 1}
                        />
                      </span>
                    </Cell>
                    <Cell kind="line" className="[overflow-wrap:anywhere] text-muted">
                      {course.nextItem ? (
                        <>
                          {/* The column says it where there are columns. */}
                          <span className="sm:hidden">Next: </span>
                          {course.nextItem.title}
                        </>
                      ) : total ? (
                        "All items done"
                      ) : (
                        "No roadmap yet"
                      )}
                    </Cell>
                  </Row>
                );
              })}
            </Table>
          );
        })}
      </div>
    </>
  );
}
