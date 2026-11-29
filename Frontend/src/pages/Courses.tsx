import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import courseApi, {
  type CourseSummary,
  type NewCourse,
  type Track,
} from "../api/course.api";
import ProgressBar from "../components/ui/ProgressBar";
import {
  button,
  divider,
  field,
  link,
  muted,
  primaryButton,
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

  useEffect(() => {
    courseApi
      .list()
      .then(setCourses)
      .catch(() => setFailed(true));
  }, []);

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

  const showForm = adding || courses?.length === 0;

  return (
    <div className="max-w-3xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className={`text-3xl font-bold ${text}`}>Courses</h1>
        {!showForm && courses && (
          <button className={primaryButton} onClick={() => setAdding(true)}>
            New course
          </button>
        )}
      </div>

      {failed && (
        <p role="alert" className={text}>
          We couldn't load your courses. Reload the page to try again.
        </p>
      )}

      {!courses && !failed && (
        <p role="status" className={muted}>
          Loading...
        </p>
      )}

      {showForm && (
        <form onSubmit={create} className={`space-y-4 border-b pb-8 ${divider}`}>
          <h2 className={`text-xl font-semibold ${text}`}>
            What do you want to learn?
          </h2>

          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((name) => (
              <button
                type="button"
                key={name}
                className={button}
                onClick={() => set({ name, track: "TECH" })}
              >
                {name}
              </button>
            ))}
          </div>

          <label className={`block space-y-1 ${text}`}>
            <span className="font-medium">Topic</span>
            <input
              required
              maxLength={120}
              value={form.name}
              onChange={(e) => set({ name: e.target.value })}
              className={`${field} w-full`}
            />
          </label>

          <label className={`block space-y-1 ${text}`}>
            <span className="font-medium">Goal</span>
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
            <label className={`block space-y-1 ${text}`}>
              <span className="block font-medium">Your level</span>
              <select
                value={form.level}
                onChange={(e) => set({ level: e.target.value })}
                className={field}
              >
                {LEVELS.map((level) => (
                  <option key={level}>{level}</option>
                ))}
              </select>
            </label>

            <label className={`block space-y-1 ${text}`}>
              <span className="block font-medium">Track</span>
              <select
                value={form.track}
                onChange={(e) => set({ track: e.target.value as Track })}
                className={field}
              >
                {TRACKS.map((track) => (
                  <option key={track.value} value={track.value}>
                    {track.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex gap-3">
            <button type="submit" disabled={creating} className={primaryButton}>
              {creating ? "Creating..." : "Create course"}
            </button>
            {!!courses?.length && (
              <button
                type="button"
                className={button}
                onClick={() => setAdding(false)}
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      {TRACKS.map((track) => {
        const list = courses?.filter((c) => c.track === track.value) ?? [];
        if (!list.length) return null;

        return (
          <section key={track.value}>
            <h2 className={`text-xl font-semibold ${text}`}>{track.label}</h2>
            <ul className={`divide-y ${divider}`}>
              {list.map((course) => (
                <li key={course.id} className={`space-y-2 py-4 ${divider}`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <Link
                      to={`/courses/${course.id}`}
                      className={`${link} break-words text-lg font-medium`}
                    >
                      {course.name}
                    </Link>
                    <span className={`tabular-nums ${muted}`}>
                      {course.progress.done} of {course.progress.total} done
                    </span>
                  </div>
                  <ProgressBar
                    label={`Progress in ${course.name}`}
                    value={course.progress.done}
                    max={course.progress.total || 1}
                  />
                  <p className={`break-words ${muted}`}>
                    {course.nextItem
                      ? `Next: ${course.nextItem.title}`
                      : course.progress.total
                        ? "All items done"
                        : "No roadmap yet"}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
