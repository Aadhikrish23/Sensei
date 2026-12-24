import toast from "react-hot-toast";
import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import courseApi, { type Difficulty, type Item } from "../../api/course.api";
import { itemLink, link, muted, quietButton } from "../ui/styles";
import type { Run } from "./ItemRow";
import type { GroupStats } from "./groupStats";

const LEVEL: Record<Difficulty, string> = {
  Easy: "border-control text-muted",
  Medium: "border-fg text-fg",
  Hard: "border-danger text-danger",
};

const external = (size = 13) => (
  <ExternalLink size={size} aria-hidden="true" className="shrink-0 text-muted" />
);

function Row({ item, run, busy }: { item: Item; run: Run; busy: boolean }) {
  const done = item.status === "DONE";
  const data = item.data ?? {};
  // A problem behind LeetCode Premium opens on NeetCode, which is free.
  const href = data.premium && data.neetcode
    ? `https://neetcode.io/problems/${data.neetcode}/question`
    : item.resourceUrl;

  const toggle = () =>
    run(() => courseApi.updateItem(item.id, { status: done ? "NOT_STARTED" : "DONE" }));
  const flag = () =>
    run(async () => {
      await courseApi.flagItem(item.id);
      toast.success("Added to your backlog");
    });

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t px-4 py-3 sm:px-[18px]">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={`Done: ${item.title}`}
        disabled={busy}
        onClick={toggle}
        // A 44px target around a 22px mark.
        className="-ml-2.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span
          aria-hidden="true"
          className={`flex h-[22px] w-[22px] items-center justify-center rounded-full border text-[13px] font-semibold ${
            done ? "border-accent bg-accent text-on-accent" : "border-control"
          }`}
        >
          {done ? "✓" : ""}
        </span>
      </button>

      <div className="min-w-0 flex-[3_1_260px]">
        <p className="[overflow-wrap:anywhere] font-medium">
          {href ? (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className={`${itemLink} inline-flex items-center gap-1.5 [@media(pointer:coarse)]:min-h-11`}
            >
              {item.title}
              {external()}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : (
            item.title
          )}
        </p>
        {data.practiceId && (
          <p className="text-sm">
            <Link
              to={`/coding/${data.practiceId}`}
              className={`${link} inline-flex items-center [@media(pointer:coarse)]:min-h-11`}
            >
              Solve it in Sensei
              <span className="sr-only">: {item.title}</span>
            </Link>
          </p>
        )}
        {data.note && <p className={`text-sm ${muted}`}>{data.note}</p>}
        {data.premium && (
          <p className={`text-sm ${muted}`}>
            LeetCode Premium problem. This link opens it on NeetCode, which is free.
          </p>
        )}
      </div>

      {data.difficulty && (
        <span
          className={`w-[76px] shrink-0 rounded-md border px-2.5 py-0.5 text-center text-sm ${LEVEL[data.difficulty]}`}
        >
          {data.difficulty}
        </span>
      )}
      <button type="button" className={quietButton} disabled={busy} onClick={flag}>
        Add to backlog
        <span className="sr-only">: {item.title}</span>
      </button>
    </li>
  );
}

// The problems of one group, under the solution shape they share.
export default function PracticeView({
  stats,
  title,
  run,
  busy,
  onLesson,
  curriculum,
}: {
  // The ready-made course this group belongs to, if any.
  curriculum: string | null;
  stats: GroupStats;
  title: string;
  run: Run;
  busy: boolean;
  onLesson?: () => void;
}) {
  const shapes: { name: string; about: string; items: Item[] }[] = [];
  for (const item of stats.problems) {
    // An imported course has no solution shapes: its items go under their kind.
    const name =
      item.data?.shape ??
      (item.type === "learn" ? "Resources" : item.type === "practice" ? "Practice" : "Problems");
    let shape = shapes.find((s) => s.name === name);
    if (!shape) {
      shape = { name, about: item.data?.shapeAbout ?? "", items: [] };
      shapes.push(shape);
    }
    shape.items.push(item);
  }
  const count = stats.problems.length;
  const readyMade = Boolean(curriculum);

  return (
    <section className="flex flex-col gap-6" aria-labelledby="practice-title">
      <header className="space-y-2">
        <h2 id="practice-title" className="[overflow-wrap:anywhere] text-[32px] font-semibold leading-tight tracking-tight">
          Practice: {title}
        </h2>
        <p className={`text-[17px] leading-relaxed ${muted}`}>
          {readyMade
            ? curriculum === "dsa"
              ? `${count} problems, grouped by the shape of the solution. Solve each on LeetCode, or here where it says so, then mark it done.`
              : `${count} ${count === 1 ? "problem" : "problems"}, each on the site it links to. Solve it there, then mark it done here.`
            : `${count} ${stats.noun}. Open each one, then mark it done here.`}
          {onLesson && (
            <>
              {" "}
              Stuck?{" "}
              <button
                type="button"
                onClick={onLesson}
                className="text-accent underline-offset-4 hover:underline"
              >
                Review the lesson
              </button>
              .
            </>
          )}
        </p>
      </header>

      {shapes.map((shape) => (
        <section key={shape.name} className="overflow-hidden rounded-xl border">
          <div className="px-4 py-3.5 sm:px-[18px]">
            <h3 className="text-[15px] font-semibold">
              {shape.name}, {shape.items.length}{" "}
              {readyMade
                ? shape.items.length === 1 ? "problem" : "problems"
                : shape.items.length === 1 ? "item" : "items"}
            </h3>
            {shape.about && <p className={muted}>{shape.about}</p>}
          </div>
          <ul>
            {shape.items.map((item) => (
              <Row key={item.id} item={item} run={run} busy={busy} />
            ))}
          </ul>
        </section>
      ))}

      {readyMade && (
        <p className={`text-sm ${muted}`}>
          {curriculum === "dsa"
            ? "Problem names, difficulty and links follow the NeetCode 250 list. The short notes are written for Sensei."
            : "The problems belong to the sites they link to. The short notes are written for Sensei."}
        </p>
      )}
    </section>
  );
}
