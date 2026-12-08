import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import courseApi, {
  type CourseSummary,
  type Curriculum,
  type NewCourse as NewCourseData,
  type Track,
} from "../api/course.api";
import languageApi, { type Language } from "../api/language.api";
import PageHeader, { pageBody } from "../components/PageHeader";
import {
  button,
  field,
  link,
  muted,
  panel,
  primaryButton,
  primaryLink,
  sectionTitle,
  text,
} from "../components/ui/styles";

const BACK = { to: "/courses", label: "All courses" };
const LEVELS = ["Beginner", "Intermediate", "Advanced"];
const SUGGESTIONS = [
  "Data structures and algorithms",
  "System design",
  "RAG pipelines and agentic AI",
  "React and frontend",
];

// A ready-made course whose name or one of its words matches what was typed.
const matchOf = (topic: string, ready: Curriculum[]) => {
  const typed = topic.trim().toLowerCase();
  if (typed.length < 3) return undefined;
  return ready.find((c) =>
    [c.name.toLowerCase(), ...c.aliases].some(
      (word) => word === typed || (word.length >= 3 && typed.includes(word)) || word.startsWith(typed),
    ),
  );
};

const way = `flex min-h-11 flex-col gap-1.5 rounded-xl border p-4 text-left hover:bg-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent`;

// Starting a course: the ready-made one first when there is one, and the
// other ways (draft with AI, upload, start blank) below it.
export default function NewCourse() {
  const navigate = useNavigate();
  const [topic, setTopic] = useState("");
  const [ready, setReady] = useState<Curriculum[]>([]);
  // Null until the learner's courses have loaded: "Change it first" waits for
  // it, so an existing copy is never made their own without asking.
  const [mine, setMine] = useState<CourseSummary[] | null>(null);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [drafting, setDrafting] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<NewCourseData, "name">>({
    track: "TECH",
    goal: "",
    level: LEVELS[0],
  });

  useEffect(() => {
    courseApi.curricula().then(setReady).catch(console.error);
    courseApi.list().then(setMine).catch(console.error);
    languageApi.languages().then(setLanguages).catch(console.error);
  }, []);

  const match = useMemo(() => matchOf(topic, ready), [topic, ready]);
  const existing = match && mine?.find((c) => c.curriculum === match.id);
  // With nothing ready-made, drafting is the way in, so its form is open.
  const showDraft = drafting || (topic.trim().length >= 3 && !match);

  const run = async (what: string, work: () => Promise<void>) => {
    setBusy(what);
    try {
      await work();
    } catch (error) {
      // The API client shows the message.
      console.error(error);
      setBusy(null);
    }
  };

  const start = (edit: boolean) =>
    run(edit ? "edit" : "start", async () => {
      const { id } = await courseApi.startCurriculum(match!.id);
      if (edit) {
        await courseApi.makeOwn(id);
        navigate(`/courses/${id}/edit`);
      } else {
        navigate(`/courses/${id}`);
      }
    });

  const language = form.track === "LANGUAGE" ? languages.find((l) => l.code === form.language) : undefined;
  const levels = language?.levels ?? LEVELS;

  const setTrack = (track: Track) => {
    const first = languages[0];
    setForm((f) =>
      track === "LANGUAGE" && first
        ? { ...f, track, language: first.code, level: first.levels[0] }
        : { ...f, track, language: undefined, level: LEVELS[0] },
    );
    if (track === "LANGUAGE" && first) setTopic(first.name);
  };

  const draft = (event: FormEvent) => {
    event.preventDefault();
    run("draft", async () => {
      const { id } = await courseApi.create({ ...form, name: topic.trim() });
      // The course page drafts the roadmap and shows progress.
      navigate(`/courses/${id}`, { state: { generate: true } });
    });
  };

  const blank = () =>
    run("blank", async () => {
      const { id } = await courseApi.create({
        name: topic.trim() || "My course",
        track: "TECH",
        goal: "Follow my own plan",
        level: "Any",
      });
      navigate(`/courses/${id}/edit`);
    });

  const labelled = `flex flex-col gap-1.5 text-sm ${text}`;

  return (
    <>
      <PageHeader title="New course" back={BACK} />
      <div className={pageBody}>
        <section className="flex flex-col gap-3">
          <label htmlFor="topic" className={`text-sm font-medium ${muted}`}>
            What do you want to learn?
          </label>
          <input
            id="topic"
            autoFocus
            maxLength={120}
            value={topic}
            placeholder="React, system design, Spanish..."
            onChange={(e) => setTopic(e.target.value)}
            className={`${field} w-full max-w-2xl !text-[17px]`}
          />
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((name) => (
              <button key={name} type="button" className={button} onClick={() => setTopic(name)}>
                {name}
              </button>
            ))}
          </div>
        </section>

        {match && (
          <section
            aria-labelledby="ready-title"
            className="flex flex-wrap gap-7 rounded-2xl border bg-surface p-5 sm:p-7"
          >
            <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-3">
              <p className="font-mono text-[13px] font-semibold text-accent">READY-MADE COURSE</p>
              <h2 id="ready-title" className="text-[28px] font-semibold leading-tight tracking-tight">
                {match.name}
              </h2>
              <p className={`text-base leading-relaxed ${muted}`}>{match.summary}</p>
              <p className={`flex flex-wrap gap-5 text-sm ${muted}`}>
                <span>
                  <strong className="text-xl font-semibold text-fg">{match.groups}</strong> groups
                </span>
                <span>
                  <strong className="text-xl font-semibold text-fg">{match.problems}</strong> problems
                </span>
              </p>
              <div className="mt-1 flex flex-wrap gap-2.5">
                {existing ? (
                  <Link to={`/courses/${existing.id}`} className={primaryLink}>
                    Open your course
                  </Link>
                ) : (
                  <>
                    <button type="button" className={primaryButton} disabled={busy !== null} onClick={() => start(false)}>
                      {busy === "start" ? "Starting..." : "Start this course"}
                    </button>
                    <button type="button" className={button} disabled={busy !== null || mine === null} onClick={() => start(true)}>
                      {busy === "edit" ? "Making your copy..." : "Change it first"}
                    </button>
                  </>
                )}
              </div>
              {!existing && (
                <p className={`text-sm ${muted}`}>
                  Changing it makes it your own copy, which stops getting new lessons.
                </p>
              )}
            </div>
            <ol className="flex min-w-0 flex-[1_1_300px] flex-col overflow-hidden rounded-xl border">
              {match.outline.slice(0, 5).map((title, i) => (
                <li key={title} className="flex items-center gap-3 border-b px-4 py-3 last:border-b-0">
                  <span className={`font-mono text-[13px] ${muted}`}>{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex-1">{title}</span>
                </li>
              ))}
              {match.outline.length > 5 && (
                <li className={`px-4 py-3 text-sm ${muted}`}>and {match.outline.length - 5} more groups</li>
              )}
            </ol>
          </section>
        )}

        {showDraft && (
          <section aria-labelledby="draft-title" className={panel}>
            <form onSubmit={draft} className="flex max-w-2xl flex-col gap-4">
              <div>
                <h2 id="draft-title" className={sectionTitle}>
                  Draft with AI
                </h2>
                <p className={`text-sm ${muted}`}>
                  {match
                    ? "Sensei drafts a roadmap from your goal and level. Takes under a minute."
                    : "There is no ready-made course for this yet. Sensei can draft a roadmap from your goal and level in under a minute."}
                </p>
              </div>
              <label className={labelled}>
                Goal
                <input
                  required
                  maxLength={300}
                  value={form.goal}
                  onChange={(e) => setForm({ ...form, goal: e.target.value })}
                  placeholder="Pass a frontend interview"
                  className={`${field} w-full`}
                />
              </label>
              <div className="flex flex-wrap gap-4">
                <label className={labelled}>
                  Your level
                  <select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} className={field}>
                    {levels.map((level) => (
                      <option key={level}>{level}</option>
                    ))}
                  </select>
                </label>
                <label className={labelled}>
                  Track
                  <select value={form.track} onChange={(e) => setTrack(e.target.value as Track)} className={field}>
                    <option value="TECH">Tech and programming</option>
                    <option value="LANGUAGE">Language</option>
                  </select>
                </label>
                {form.track === "LANGUAGE" && (
                  <label className={labelled}>
                    Language
                    <select
                      value={form.language}
                      onChange={(e) => {
                        const next = languages.find((l) => l.code === e.target.value)!;
                        setForm({ ...form, language: next.code, level: next.levels[0] });
                        setTopic(next.name);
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
              <div>
                <button type="submit" className={match ? button : primaryButton} disabled={busy !== null || !topic.trim()}>
                  {busy === "draft" ? "Creating..." : "Draft a roadmap"}
                </button>
              </div>
            </form>
          </section>
        )}

        <section aria-labelledby="other" className="flex flex-col gap-3">
          <h2 id="other" className={sectionTitle}>
            {match || showDraft ? "Or start another way" : "Ways to start"}
          </h2>
          <div className={`grid gap-3 ${showDraft ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
            {!showDraft && (
              <button type="button" className={way} onClick={() => setDrafting(true)}>
                <span className="font-semibold">Draft with AI</span>
                <span className={`text-sm ${muted}`}>A roadmap from your goal and level, in under a minute.</span>
              </button>
            )}
            <Link to="/courses/import" className={`${way} text-fg no-underline`}>
              <span className="font-semibold">Upload my own</span>
              <span className={`text-sm ${muted}`}>A plan from Claude, ChatGPT or a sheet: JSON, CSV or Excel.</span>
            </Link>
            <button type="button" className={way} disabled={busy !== null} onClick={blank}>
              <span className="font-semibold">{busy === "blank" ? "Creating..." : "Start blank"}</span>
              <span className={`text-sm ${muted}`}>Add your own groups and links one by one.</span>
            </button>
          </div>
          {!match && topic.trim().length >= 3 && ready.length > 0 && (
            <p className={`text-sm ${muted}`}>
              Ready-made so far:{" "}
              {ready.map((c, i) => (
                <span key={c.id}>
                  {i > 0 && ", "}
                  <button type="button" className={`${link} inline-flex min-h-11 items-center`} onClick={() => setTopic(c.name)}>
                    {c.name}
                  </button>
                </span>
              ))}
              .
            </p>
          )}
        </section>
      </div>
    </>
  );
}
