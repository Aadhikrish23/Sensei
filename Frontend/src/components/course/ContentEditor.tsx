import { useEffect, useState, type FormEvent } from "react";
import courseApi, { type Course } from "../../api/course.api";
import { blocksToText, type FileItem } from "../../lib/curriculumFile";
import LoadError from "../ui/LoadError";
import Skeleton from "../ui/Skeleton";
import { button, field, muted, primaryButton, quietButton, text } from "../ui/styles";

type Question = { q: string; options: string[]; answer: number; why?: string };

const labelled = `flex flex-col gap-1.5 text-sm ${text}`;

// Writes a lesson's text or a quiz's questions. With no item yet, it makes a
// new one in the group; otherwise it loads the item's text and saves over it.
export default function ContentEditor({
  kind,
  itemId,
  moduleId,
  groupTitle,
  onSaved,
  onCancel,
}: {
  kind: "lesson" | "quiz";
  itemId?: string;
  moduleId: string;
  groupTitle: string;
  onSaved: (course: Course) => void;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(kind === "lesson" ? `Lesson: ${groupTitle}` : `Quiz: ${groupTitle}`);
  const [intro, setIntro] = useState("");
  const [body, setBody] = useState("");
  const [hadExamples, setHadExamples] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([{ q: "", options: ["", ""], answer: 1 }]);
  const [loaded, setLoaded] = useState(!itemId);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string[]>([]);
  const [drafting, setDrafting] = useState(false);

  useEffect(() => {
    if (!itemId) return;
    courseApi
      .content(itemId)
      .then((content) => {
        setTitle(content.title);
        if (content.type === "lesson") {
          setIntro(content.intro ?? "");
          setBody(blocksToText(content.blocks ?? []));
          setHadExamples((content.blocks ?? []).some((b) => b.t === "trace"));
        } else if (content.type === "quiz") {
          setQuestions(content.questions.map((q) => ({ ...q, why: q.why ?? "" })));
        }
        setLoaded(true);
      })
      .catch(() => setFailed(true));
  }, [itemId, attempt]);

  const hasText =
    kind === "lesson"
      ? Boolean(intro.trim() || body.trim())
      : questions.some((q) => q.q.trim() || q.options.some((o) => o.trim()));

  // Fills the editor with an AI draft for the learner to read, change and save.
  const writeWithAi = async () => {
    if (!itemId) return;
    if (hasText && !window.confirm("Replace the text in the editor with a draft from the AI? Nothing is saved until you press Save.")) return;
    setDrafting(true);
    setProblem([]);
    try {
      const draft = await courseApi.draftContent(itemId);
      if (draft.type === "lesson") {
        setIntro(draft.intro ?? "");
        setBody(blocksToText(draft.blocks ?? []));
        setHadExamples(false);
      } else if (draft.type === "quiz") {
        setQuestions(draft.questions.map((q) => ({ ...q, why: q.why ?? "" })));
      }
    } catch (error) {
      const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      setProblem([message ?? "The AI could not write a draft. Please try again."]);
    } finally {
      setDrafting(false);
    }
  };

  const setQuestion = (i: number, changes: Partial<Question>) =>
    setQuestions((list) => list.map((q, n) => (n === i ? { ...q, ...changes } : q)));

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const unpicked = kind === "quiz" ? questions.findIndex((q) => q.answer < 1) : -1;
    if (unpicked >= 0) {
      setProblem([`Question ${unpicked + 1}: pick the right option.`]);
      return;
    }
    setSaving(true);
    setProblem([]);
    const content: FileItem =
      kind === "lesson"
        ? { type: "lesson", title, intro: intro || undefined, text: body }
        : { type: "quiz", title, questions: questions.map((q) => ({ ...q, why: q.why || undefined })) };
    try {
      const course = itemId
        ? await courseApi.updateContent(itemId, content)
        : await courseApi.addAnyItem(moduleId, content);
      onSaved(course);
    } catch (error) {
      const body = (error as { response?: { data?: { errors?: string[]; message?: string } } }).response?.data;
      setProblem(body?.errors ?? (body?.message ? [body.message] : []));
      setSaving(false);
    }
  };

  if (failed) return <LoadError message="We couldn't load this text." retry={() => {
          setFailed(false);
          setAttempt((n) => n + 1);
        }} />;
  if (!loaded) return <Skeleton label="Loading" lines={4} />;

  return (
    <form onSubmit={save} className="flex flex-col gap-4 rounded-xl border bg-surface p-4 sm:p-5">
      {itemId && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" className={button} onClick={writeWithAi} disabled={drafting || saving} aria-busy={drafting}>
            {drafting ? "Writing..." : "Write with AI"}
          </button>
          <p className={`text-sm ${muted}`} aria-live="polite">
            {drafting
              ? `Writing a ${kind === "lesson" ? "lesson" : "quiz"}, this can take a minute.`
              : "Check the draft before you save it: the AI can be wrong."}
          </p>
        </div>
      )}

      <label className={labelled}>
        Title
        <input required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} className={field} />
      </label>

      {kind === "lesson" ? (
        <>
          <label className={labelled}>
            Introduction
            <input maxLength={2000} value={intro} onChange={(e) => setIntro(e.target.value)} className={field} />
          </label>
          <label className={labelled}>
            Lesson text
            <textarea
              required
              rows={14}
              maxLength={20000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className={`${field} font-mono !text-sm leading-relaxed`}
            />
          </label>
          <p className={`text-sm ${muted}`}>
            Start a line with ## for a heading or - for a list. Put code between ``` lines. A blank line starts a new
            paragraph. For a table, write rows as | cell | cell |, headings first. For a card, write :: Title :: text.
            {hadExamples && " This lesson has step-by-step examples, which saving the text replaces."}
          </p>
        </>
      ) : (
        <ol className="flex flex-col gap-4">
          {questions.map((question, i) => (
            <li key={i} className="flex flex-col gap-3 rounded-lg border p-3 sm:p-4">
              <div className="flex flex-wrap items-end gap-2">
                <label className={`${labelled} min-w-0 flex-1`}>
                  Question {i + 1}
                  <input
                    required
                    maxLength={1000}
                    value={question.q}
                    onChange={(e) => setQuestion(i, { q: e.target.value })}
                    className={field}
                  />
                </label>
                {questions.length > 1 && (
                  <button
                    type="button"
                    className={quietButton}
                    onClick={() => setQuestions((list) => list.filter((_q, n) => n !== i))}
                  >
                    Remove<span className="sr-only"> question {i + 1}</span>
                  </button>
                )}
              </div>
              <fieldset className="flex flex-col gap-2">
                <legend className={`mb-1 text-sm ${muted}`}>Options: pick the right one</legend>
                {question.options.map((option, o) => (
                  <div key={o} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`answer-${i}`}
                      aria-label={`Option ${o + 1} is right`}
                      checked={question.answer === o + 1}
                      onChange={() => setQuestion(i, { answer: o + 1 })}
                      className="h-5 w-5 shrink-0 accent-[#c8f542]"
                    />
                    <input
                      required
                      maxLength={500}
                      aria-label={`Option ${o + 1}`}
                      value={option}
                      onChange={(e) =>
                        setQuestion(i, { options: question.options.map((x, n) => (n === o ? e.target.value : x)) })
                      }
                      className={`${field} min-w-0 flex-1`}
                    />
                    {question.options.length > 2 && (
                      <button
                        type="button"
                        className={quietButton}
                        onClick={() =>
                          setQuestion(i, {
                            options: question.options.filter((_x, n) => n !== o),
                            // Removing the right option leaves none picked, so a wrong one is never saved by accident.
                            answer: question.answer === o + 1 ? 0 : question.answer > o + 1 ? question.answer - 1 : question.answer,
                          })
                        }
                      >
                        Remove<span className="sr-only"> option {o + 1}</span>
                      </button>
                    )}
                  </div>
                ))}
                {question.options.length < 6 && (
                  <button
                    type="button"
                    className={`${quietButton} self-start`}
                    onClick={() => setQuestion(i, { options: [...question.options, ""] })}
                  >
                    + Option
                  </button>
                )}
              </fieldset>
              <label className={labelled}>
                Why it is right (shown after answering)
                <input
                  maxLength={2000}
                  value={question.why ?? ""}
                  onChange={(e) => setQuestion(i, { why: e.target.value })}
                  className={field}
                />
              </label>
            </li>
          ))}
          {questions.length < 30 && (
            <li>
              <button
                type="button"
                className={button}
                onClick={() => setQuestions((list) => [...list, { q: "", options: ["", ""], answer: 1 }])}
              >
                + Question
              </button>
            </li>
          )}
        </ol>
      )}

      {problem.length > 0 && (
        <ul role="alert" className="list-disc rounded-lg border border-danger py-2 pl-8 pr-3 text-sm">
          {problem.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}

      <div className="sticky bottom-0 -mx-4 -mb-4 flex flex-wrap gap-2 border-t bg-surface px-4 py-3 sm:-mx-5 sm:-mb-5 sm:px-5">
        <button type="submit" className={primaryButton} disabled={saving || drafting}>
          {saving ? "Saving..." : itemId ? "Save" : kind === "lesson" ? "Add lesson" : "Add quiz"}
        </button>
        <button type="button" className={button} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
