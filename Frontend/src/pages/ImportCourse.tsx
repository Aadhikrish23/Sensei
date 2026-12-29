import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import type { AxiosError } from "axios";
import courseApi from "../api/course.api";
import PageHeader, { pageBody } from "../components/PageHeader";
import {
  button,
  field,
  muted,
  panel,
  primaryButton,
  sectionTitle,
  text,
} from "../components/ui/styles";
import {
  AI_PROMPT,
  CSV_COLUMNS,
  TEMPLATE,
  TEMPLATE_CSV,
  download,
  readCurriculum,
  SheetError,
  tooLarge,
  sizeLimitLabel,
  type CurriculumFile,
} from "../lib/curriculumFile";

const BACK = { to: "/courses", label: "All courses" };

const count = (file: CurriculumFile) => {
  const items = file.groups.flatMap((g) => g.items);
  return {
    groups: file.groups.length,
    lessons: items.filter((i) => i.type === "lesson").length,
    questions: items.reduce((n, i) => n + (i.type === "quiz" ? i.questions.length : 0), 0),
    rest: items.filter((i) => i.type !== "lesson" && i.type !== "quiz").length,
  };
};

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function Problems({ list }: { list: string[] }) {
  return (
    <div role="alert" className="space-y-2 rounded-lg border border-danger p-4">
      <p className="font-medium text-danger">
        {list.length === 1 ? "One thing to fix" : `${list.length} things to fix`} before this can be imported
      </p>
      <ul className="list-disc space-y-1 pl-5 text-sm">
        {list.slice(0, 20).map((problem) => (
          <li key={problem} className="break-words">
            {problem}
          </li>
        ))}
      </ul>
      {list.length > 20 && <p className={`text-sm ${muted}`}>And {list.length - 20} more.</p>}
    </div>
  );
}

// Bring a curriculum from anywhere: written by hand, in a spreadsheet, or by an
// AI given the prompt below. Nothing is saved until the preview is confirmed.
export default function ImportCourse() {
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<CurriculumFile | null>(null);
  const [picked, setPicked] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const copyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AI_PROMPT);
      toast.success("Prompt copied");
    } catch {
      toast.error("Couldn't copy. Select the prompt and copy it yourself.");
    }
  };

  const pick = async (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0];
    event.target.value = "";
    if (!chosen) return;
    setPicked(chosen.name);
    setProblems([]);
    setFile(null);
    try {
      const read = await readCurriculum(chosen);
      if (tooLarge(read)) {
        throw new SheetError([`This curriculum is over ${sizeLimitLabel()} once read. Split it into two courses.`]);
      }
      setFile(read);
    } catch (error) {
      setProblems(
        error instanceof SheetError ? error.problems : ["This file could not be read. Check it opens in a spreadsheet or text editor."],
      );
    }
  };

  const setCourse = (key: "name" | "goal" | "level", value: string) =>
    file && setFile({ ...file, course: { ...file.course, [key]: value } });

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!file) return;
    setBusy(true);
    setProblems([]);
    try {
      const { id } = await courseApi.importFile(file);
      toast.success("Course imported");
      navigate(`/courses/${id}`);
    } catch (error) {
      const body = (error as AxiosError<{ errors?: string[]; message?: string }>).response?.data;
      setProblems(body?.errors ?? [body?.message ?? "The import failed. Try again in a moment."]);
    } finally {
      setBusy(false);
    }
  };

  const totals = file && count(file);

  return (
    <>
      <PageHeader title="Import a curriculum" back={BACK} />
      <div className={pageBody}>
        <section aria-labelledby="how" className={`space-y-4 ${panel}`}>
          <div className="space-y-1">
            <h2 id="how" className={sectionTitle}>
              1. Make the file
            </h2>
            <p className={muted}>
              Ask any AI assistant, such as Claude or ChatGPT, to plan your course: copy the prompt, fill
              in your plan and resources, and save its answer as a .json file. Or fill in the
              template yourself in Excel, Google Sheets or a text editor.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button type="button" className={primaryButton} onClick={copyPrompt}>
              Copy the AI prompt
            </button>
            <button
              type="button"
              className={button}
              onClick={() => download("sensei-curriculum-template.json", JSON.stringify(TEMPLATE, null, 2), "application/json")}
            >
              JSON template
            </button>
            <button
              type="button"
              className={button}
              onClick={() => download("sensei-curriculum-template.csv", TEMPLATE_CSV, "text/csv")}
            >
              CSV template
            </button>
          </div>
          <details className="space-y-2">
            <summary className={`cursor-pointer text-sm ${muted} hover:text-fg`}>
              See the prompt
            </summary>
            <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-lg border bg-raised p-4 text-sm">
              {AI_PROMPT}
            </pre>
          </details>
          <details className="space-y-2">
            <summary className={`cursor-pointer text-sm ${muted} hover:text-fg`}>
              How the CSV and Excel columns work
            </summary>
            <div className={`space-y-2 text-sm ${text}`}>
              <p>
                One row per item, with the columns <code>{CSV_COLUMNS.join(", ")}</code>. Rows with the
                same <code>group</code> form one group, in the order they first appear.
              </p>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  <code>lesson</code>: the lesson text goes in <code>content</code>. Start a line with ## for a
                  heading or - for a list, | cell | cell | for table rows and :: Title :: text for a card.{" "}
                  <code>note</code> is a short introduction.
                </li>
                <li>
                  <code>question</code>: the question in <code>title</code>, options in <code>content</code>{" "}
                  separated by | (write \| for one inside an option), the right option's number in <code>answer</code>, why in <code>note</code>.
                  A group's questions make its quiz.
                </li>
                <li>
                  <code>problem</code>, <code>resource</code>, <code>practice</code>: a <code>title</code>, and{" "}
                  <code>url</code>, <code>difficulty</code> and <code>note</code> if you have them.
                </li>
                <li>
                  <code>about</code>: one sentence on the group, in <code>content</code>.
                </li>
              </ul>
              <p>Each group ends with a 15-minute mock interview on it.</p>
              <p className={muted}>
                A CSV cannot turn off a group&apos;s checkpoint or hold worked examples, the course goal or
                level. Download JSON for a full copy of a course.
              </p>
            </div>
          </details>
        </section>

        <section aria-labelledby="upload" className={`space-y-4 ${panel}`}>
          <div className="space-y-1">
            <h2 id="upload" className={sectionTitle}>
              2. Upload it
            </h2>
            <p className={muted}>A .json, .csv or .xlsx file up to {sizeLimitLabel()}. You see it before anything is saved.</p>
          </div>
          <input
            ref={input}
            type="file"
            accept=".json,.csv,.xlsx,application/json,text/csv"
            className="sr-only"
            onChange={pick}
            aria-label="Curriculum file"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" className={file ? button : primaryButton} onClick={() => input.current?.click()}>
              {picked ? "Choose another file" : "Choose a file"}
            </button>
            {picked && <span className={`break-all text-sm ${muted}`}>{picked}</span>}
          </div>

          {problems.length > 0 && <Problems list={problems} />}

          {file && totals && (
            <form onSubmit={save} className="space-y-5 border-t pt-5">
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="space-y-1.5 sm:col-span-3">
                  <span className="text-sm font-medium">Course name</span>
                  <input
                    required
                    maxLength={120}
                    className={`${field} w-full`}
                    value={file.course.name}
                    onChange={(e) => setCourse("name", e.target.value)}
                  />
                </label>
                <label className="space-y-1.5 sm:col-span-2">
                  <span className="text-sm font-medium">Goal</span>
                  <input
                    maxLength={300}
                    className={`${field} w-full`}
                    placeholder="Follow my own plan"
                    value={file.course.goal ?? ""}
                    onChange={(e) => setCourse("goal", e.target.value)}
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-sm font-medium">Level</span>
                  <input
                    maxLength={60}
                    className={`${field} w-full`}
                    placeholder="Any"
                    value={file.course.level ?? ""}
                    onChange={(e) => setCourse("level", e.target.value)}
                  />
                </label>
              </div>

              <div className="space-y-2">
                <p className={text}>
                  {plural(totals.groups, "group")}, {plural(totals.lessons, "lesson")},{" "}
                  {plural(totals.questions, "quiz question")} and {plural(totals.rest, "problem or resource", "problems and resources")}.
                </p>
                <ol className="max-h-72 divide-y overflow-auto rounded-lg border">
                  {file.groups.map((group, index) => (
                    <li key={index} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-2.5">
                      <span className="min-w-0 break-words font-medium">
                        <span className={`mr-2 tabular-nums ${muted}`}>{index + 1}</span>
                        {group.title}
                      </span>
                      <span className={`text-sm ${muted}`}>{plural(group.items.length, "item")}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <button type="submit" className={primaryButton} disabled={busy || !file.course.name.trim()}>
                {busy ? "Importing..." : "Import course"}
              </button>
            </form>
          )}
        </section>
      </div>
    </>
  );
}
