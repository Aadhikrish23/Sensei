import { useEffect, useState } from "react";
import courseApi, { type Lesson, type LessonBlock } from "../../api/course.api";
import LoadError from "../ui/LoadError";
import Skeleton from "../ui/Skeleton";
import { button, muted, primaryButton } from "../ui/styles";

type Trace = Extract<LessonBlock, { t: "trace" }>;

// A worked example the learner steps through, one move at a time.
function TraceStepper({ block }: { block: Trace }) {
  const [at, setAt] = useState(0);
  const step = block.steps[at];
  const last = at === block.steps.length - 1;
  const names = Object.keys(step.pointers);
  const [first] = names;

  return (
    <div className="space-y-4 rounded-xl border bg-surface p-4 sm:p-[18px]">
      <div role="group" aria-label={block.label} className="flex flex-wrap gap-2">
        {block.values.map((value, i) => {
          const here = names.filter((n) => step.pointers[n] === i);
          const inside = !step.window || (i >= step.window[0] && i <= step.window[1]);
          const hit = step.hit?.includes(i);
          const border = hit
            ? "border-accent"
            : here[0] === first && here.length
              ? "border-accent"
              : here.length
                ? "border-fg"
                : "border-control";
          return (
            <div
              key={i}
              className={`flex w-14 flex-col items-center gap-1.5 sm:w-16 ${inside ? "" : "opacity-[0.35]"}`}
            >
              <div
                className={`flex h-12 w-full items-center justify-center rounded-lg border font-mono text-lg font-medium sm:h-[52px] ${border} ${
                  hit ? "bg-accent text-on-accent" : "bg-raised"
                }`}
              >
                {value}
              </div>
              <span
                className={`h-5 text-sm font-semibold ${here[0] === first ? "text-accent" : "text-fg"}`}
              >
                {here.join(" ")}
              </span>
            </div>
          );
        })}
      </div>
      <p role="status" className="min-h-12 text-[15px] leading-relaxed">
        {step.text}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={button}
          disabled={at === 0}
          onClick={() => setAt(at - 1)}
        >
          Back
        </button>
        <button
          type="button"
          className={primaryButton}
          onClick={() => setAt(last ? 0 : at + 1)}
        >
          {last ? "Start again" : "Next step"}
        </button>
        <span className={`tabular-nums ${muted}`}>
          Step {at + 1} of {block.steps.length}
        </span>
      </div>
    </div>
  );
}

function Block({ block }: { block: LessonBlock }) {
  switch (block.t) {
    case "h":
      return <h3 className="pt-2 text-lg font-semibold">{block.text}</h3>;
    case "p":
      return <p className="leading-relaxed">{block.text}</p>;
    case "list":
      return (
        <ul className="list-disc space-y-1.5 pl-5 leading-relaxed">
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    case "code":
      return (
        <pre
          tabIndex={0}
          className="overflow-x-auto rounded-xl border bg-page px-4 py-4 font-mono text-[13px] leading-[1.7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          {block.text}
        </pre>
      );
    case "cards":
      return (
        <div className="flex flex-wrap gap-3">
          {block.items.map((card) => (
            <div key={card.title} className="min-w-[200px] flex-1 rounded-xl border p-4">
              <p className="font-semibold">{card.title}</p>
              <p className={`mt-1.5 ${muted}`}>{card.text}</p>
            </div>
          ))}
        </div>
      );
    case "table":
      return (
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full border-collapse text-left">
            <caption className="border-b px-[18px] py-3.5 text-left font-semibold">
              {block.caption}
            </caption>
            <thead>
              <tr className={muted}>
                {block.head.map((h) => (
                  <th key={h} scope="col" className="px-[18px] py-2.5 font-normal">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr key={row.join("|")} className="border-t">
                  {row.map((cell, i) => (
                    <td key={i} className="px-[18px] py-3">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "trace":
      return <TraceStepper block={block} />;
  }
}

export default function LessonView({
  itemId,
  onNext,
  onSkip,
}: {
  itemId: string;
  onNext: () => void;
  onSkip: () => void;
}) {
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    courseApi
      .lesson(itemId)
      .then((loaded) => current && setLesson(loaded))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [itemId, attempt]);

  if (failed) {
    return (
      <LoadError
        message="We couldn't load this lesson."
        retry={() => {
          setFailed(false);
          setAttempt((n) => n + 1);
        }}
      />
    );
  }
  if (!lesson) return <Skeleton label="Loading lesson" lines={6} />;

  return (
    <article className="flex flex-col gap-6">
      <header className="space-y-2">
        <p className={muted}>Lesson, {lesson.minutes} minute read</p>
        <h2 className="text-[32px] font-semibold leading-tight tracking-tight">
          {lesson.title}
        </h2>
        <p className="text-[17px] leading-relaxed">{lesson.intro}</p>
      </header>
      {lesson.blocks.map((block, i) => (
        <Block key={i} block={block} />
      ))}
      <div className="flex flex-wrap items-center gap-3 border-t pt-5">
        <button type="button" className={primaryButton} onClick={onNext}>
          Next: quiz
        </button>
        <button type="button" className={button} onClick={onSkip}>
          Skip to practice
        </button>
      </div>
    </article>
  );
}
