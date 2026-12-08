import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { flushSync } from "react-dom";
import { Link, useNavigate } from "react-router-dom";
import courseApi, {
  type Curriculum,
  type CourseSummary,
  type NewCourse,
  type Track,
} from "../api/course.api";
import languageApi, { type Language } from "../api/language.api";
import PageHeader, { pageBody } from "../components/PageHeader";
import LoadError from "../components/ui/LoadError";
import ProgressBar from "../components/ui/ProgressBar";
import Skeleton from "../components/ui/Skeleton";
import Table, { Cell, Row } from "../components/ui/Table";
import {
  button,
  buttonLink,
  field,
  itemLink,
  panel,
  primaryButton,
  sectionTitle,
  text,
} from "../components/ui/styles";

const TRACKS: { value: Track; label: string }[] = [
  { value: "TECH", label: "Tech and programming" },
  { value: "LANGUAGE", label: "Language" },
];

const SUGGESTIONS = [
  "Data structures and algorithms",
  "System design",
  "RAG pipelines and agentic AI",
  "React and frontend",
];

const LEVELS = ["Beginner", "Intermediate", "Advanced"];

const EMPTY: NewCourse = {
  name: "",
  track: "TECH",
  goal: "",
  level: LEVELS[0],
};

export default function Courses() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<CourseSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [form, setForm] = useState<NewCourse>(EMPTY);
  const [creating, setCreating] = useState(false);
  const [adding, setAdding] = useState(false);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [ready, setReady] = useState<Curriculum[]>([]);
  const [starting, setStarting] = useState<string | null>(null);
  const newButton = useRef<HTMLButtonElement>(null);

  const load = useCallback(() => {
    languageApi.languages().then(setLanguages).catch(console.error);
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

  const cancel = () => {
    // The button that opened the form is back before it takes the focus.
    flushSync(() => setAdding(false));
    newButton.current?.focus();
  };

  const set = (changes: Partial<NewCourse>) =>
    setForm((current) => ({ ...current, ...changes }));

  const create = async (event: FormEvent) => {
    event.preventDefault();
    setCreating(true);

    try {
      const { id } = await courseApi.create(form);
      // The course page drafts the roadmap and shows progress.
      navigate(`/courses/${id}`, { state: { generate: true } });
    } catch (error) {
      console.error(error);
      setCreating(false);
    }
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

  const showForm = adding || courses?.length === 0;

  const language =
    form.track === "LANGUAGE"
      ? languages.find((l) => l.code === form.language)
      : undefined;
  const levels = language?.levels ?? LEVELS;

  // Switching track also switches what the level and topic mean.
  const setTrack = (track: Track) => {
    const first = languages[0];
    set(
      track === "LANGUAGE" && first
        ? {
            track,
            language: first.code,
            name: first.name,
            level: first.levels[0],
          }
        : { track, language: undefined, name: "", level: LEVELS[0] },
    );
  };

  const labelled = `block space-y-1 text-sm ${text}`;

  return (
    <>
      <PageHeader title="Courses">
        {courses && (
          <Link to="/courses/import" className={buttonLink}>
            Import a curriculum
          </Link>
        )}
        {!showForm && courses && (
          <button
            ref={newButton}
            className={primaryButton}
            onClick={() => setAdding(true)}
          >
            New course
          </button>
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

        {showForm && (
          <section className={panel}>
            <form onSubmit={create} className="max-w-2xl space-y-4">
              <h2 className={sectionTitle}>What do you want to learn?</h2>

              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((name) => (
                  <button
                    type="button"
                    key={name}
                    className={button}
                    onClick={() =>
                      set({
                        name,
                        track: "TECH",
                        language: undefined,
                        level: LEVELS[0],
                      })
                    }
                  >
                    {name}
                  </button>
                ))}
              </div>

              <label className={labelled}>
                <span className="block">Topic</span>
                <input
                  required
                  // Only when asked for; arriving on the page moves no focus.
                  autoFocus={adding}
                  maxLength={120}
                  value={form.name}
                  onChange={(e) => set({ name: e.target.value })}
                  className={`${field} w-full`}
                />
              </label>

              <label className={labelled}>
                <span className="block">Goal</span>
                <input
                  required
                  maxLength={300}
                  value={form.goal}
                  onChange={(e) => set({ goal: e.target.value })}
                  placeholder="Pass a frontend interview"
                  className={`${field} w-full`}
                />
              </label>

              <div className="flex flex-wrap gap-4">
                <label className={labelled}>
                  <span className="block">Your level</span>
                  <select
                    value={form.level}
                    onChange={(e) => set({ level: e.target.value })}
                    className={field}
                  >
                    {levels.map((level) => (
                      <option key={level}>{level}</option>
                    ))}
                  </select>
                </label>

                <label className={labelled}>
                  <span className="block">Track</span>
                  <select
                    value={form.track}
                    onChange={(e) => setTrack(e.target.value as Track)}
                    className={field}
                  >
                    {TRACKS.map((track) => (
                      <option key={track.value} value={track.value}>
                        {track.label}
                      </option>
                    ))}
                  </select>
                </label>

                {form.track === "LANGUAGE" && (
                  <label className={labelled}>
                    <span className="block">Language</span>
                    <select
                      value={form.language}
                      onChange={(e) => {
                        const next = languages.find(
                          (l) => l.code === e.target.value,
                        )!;
                        set({
                          language: next.code,
                          name: next.name,
                          level: next.levels[0],
                        });
                      }}
                      className={field}
                    >
                      {languages.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.name}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={creating}
                  className={primaryButton}
                >
                  {creating ? "Creating..." : "Create course"}
                </button>
                {!!courses?.length && (
                  <button
                    type="button"
                    className={button}
                    onClick={cancel}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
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
                        className={`${itemLink} inline-flex items-center break-words font-medium focus-visible:!-outline-offset-2 max-sm:after:absolute max-sm:after:inset-0 sm:[@media(pointer:coarse)]:min-h-11`}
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
                    <Cell kind="line" className="break-words text-muted">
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
