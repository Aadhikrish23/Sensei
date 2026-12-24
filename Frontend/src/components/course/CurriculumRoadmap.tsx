import { lazy, Suspense, useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import type { Course } from "../../api/course.api";
import ProgressBar from "../ui/ProgressBar";
import { button, itemLink, link, muted, primaryLink, buttonLink, sectionTitle, text } from "../ui/styles";
import { nextStep, STEP_LABEL, stepOf } from "./groupStats";
import Skeleton from "../ui/Skeleton";

// The graph library is only fetched when someone opens the graph.
const RoadmapGraph = lazy(() => import("./RoadmapGraph"));
const VIEW_KEY = "sensei.roadmapView";

// Where to compare a ready-made course with the public roadmap of the same name.
const COMPARE: Record<string, string> = {
  dsa: "https://roadmap.sh/datastructures-and-algorithms",
};

const chip = (status: string) =>
  status === "Not started"
    ? "border-control text-muted"
    : "border-accent text-accent";

// The ready-made course: a card to carry on from, then every group in order.
export default function CurriculumRoadmap({
  course,
  testMe,
  busy,
}: {
  course: Course;
  testMe: () => void;
  busy: boolean;
}) {
  const [view, setView] = useState<"list" | "graph">(() =>
    localStorage.getItem(VIEW_KEY) === "graph" ? "graph" : "list",
  );
  const choose = (next: "list" | "graph") => {
    setView(next);
    localStorage.setItem(VIEW_KEY, next);
  };
  const groups = course.modules.map((module) => ({
    module,
    stats: stepOf(module),
  }));
  const current = groups.find((g) => g.stats.status !== "Done");
  const { done, total } = course.progress;
  const compare = COMPARE[course.curriculum ?? ""];
  const readyMade = Boolean(course.curriculum);
  // Counted as the server counts them: problems, or all the work in an imported course.
  const studied = course.modules.some((m) => m.items.some((i) => i.status !== "NOT_STARTED"));
  const unit = readyMade || groups.every((g) => g.stats.noun === "problems") ? "problems" : "items";

  return (
    <>
      <section className="flex flex-col gap-4 rounded-xl border bg-surface px-5 py-5 sm:px-6">
        <div>
          <h2 className="[overflow-wrap:anywhere] text-[22px] font-semibold tracking-tight">
            {current ? `Continue: ${current.module.title}` : "Every group is done"}
          </h2>
          <p className={`mt-1 ${muted}`}>
            {current
              ? `Next up is the ${STEP_LABEL[nextStep(current.stats)].toLowerCase()}. ${current.stats.workDone} of ${current.stats.work.length} ${current.stats.noun} done in this group.`
              : "Go back to any group to practise it again."}
          </p>
        </div>
        <div className="max-w-xl space-y-2">
          <p className={`flex justify-between ${muted}`}>
            <span>Whole course</span>
            <span className="tabular-nums">
              {done} of {total} {unit}
            </span>
          </p>
          <ProgressBar label="Course progress" value={done} max={total || 1} />
        </div>
        <div className="flex flex-wrap gap-2.5">
          {current && (
            <>
              <Link
                to={`groups/${current.module.id}?step=${nextStep(current.stats)}`}
                className={primaryLink}
              >
                Continue {nextStep(current.stats) === "practice" ? "practising" : nextStep(current.stats)}
              </Link>
              {nextStep(current.stats) !== "practice" && (
                <Link
                  to={`groups/${current.module.id}?step=practice`}
                  className={buttonLink}
                >
                  Skip to practice
                </Link>
              )}
            </>
          )}
          <button
            type="button"
            className={button}
            disabled={busy}
            onClick={testMe}
          >
            {busy ? "Working..." : "Test me"}
          </button>
          {compare && (
            <a
              href={compare}
              target="_blank"
              rel="noopener noreferrer"
              className={`${buttonLink} gap-1.5`}
            >
              Compare with the roadmap.sh version
              <ExternalLink size={14} aria-hidden="true" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          )}
        </div>
        <p className={`text-sm ${muted}`}>
          {studied
            ? "Test me is a 15-minute mock on the items you have started or finished."
            : "Know this already? Test me is a 15-minute mock on the whole course. Once you start, it asks only about what you have studied."}
        </p>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className={muted}>
          {view === "graph" ? "Arrows show what to learn first. Select a group to open it." : ""}
        </p>
        <div role="group" aria-label="Roadmap view" className="flex overflow-hidden rounded-lg border border-control">
          {(["list", "graph"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => choose(v)}
              className={`min-h-11 px-4 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent ${view === v ? "bg-raised font-semibold text-fg" : "text-muted hover:text-fg"}`}
            >
              {v === "list" ? "List" : "Graph"}
            </button>
          ))}
        </div>
      </div>

      {view === "graph" ? (
        <Suspense fallback={<Skeleton label="Loading graph" lines={6} />}>
          <RoadmapGraph modules={course.modules} />
        </Suspense>
      ) : (
      <section aria-labelledby="groups" className="overflow-hidden rounded-xl border">
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-3.5 sm:px-[18px]">
          <h2 id="groups" className={sectionTitle}>
            {groups.length} {groups.length === 1 ? "group" : "groups, in the order to learn them"}
          </h2>
          {readyMade && (
            <p className={muted}>Each group: problems and a checkpoint, and a lesson and quiz where written.</p>
          )}
        </div>
        <ol>
          {groups.map(({ module, stats }, index) => {
            const count = `${stats.workDone} of ${stats.work.length} ${stats.noun}`;
            return (
              <li
                key={module.id}
                className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t px-4 py-3.5 sm:px-[18px]"
              >
                <span
                  aria-hidden="true"
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm tabular-nums ${
                    stats.status === "Done" ? "border-accent bg-accent font-semibold text-on-accent" : "border-control text-muted"
                  }`}
                >
                  {stats.status === "Done" ? "✓" : index + 1}
                </span>
                <div className="min-w-0 flex-[3_1_260px]">
                  <p className="[overflow-wrap:anywhere] font-medium">
                    <Link
                      to={`groups/${module.id}?step=${nextStep(stats)}`}
                      className={`${itemLink} inline-flex items-center [@media(pointer:coarse)]:min-h-11`}
                    >
                      {module.title}
                    </Link>
                  </p>
                  {stats.about && <p className={`text-sm [overflow-wrap:anywhere] ${muted}`}>{stats.about}</p>}
                </div>
                <div className="min-w-0 flex-[2_1_180px] space-y-1.5">
                  <span className={`block text-sm tabular-nums ${muted}`}>{count}</span>
                  <ProgressBar
                    label={`${module.title}: ${count}`}
                    value={stats.workDone}
                    max={stats.work.length || 1}
                  />
                </div>
                <span
                  className={`w-[104px] shrink-0 rounded-md border px-2.5 py-0.5 text-center text-sm ${chip(stats.status)}`}
                >
                  {stats.status}
                </span>
              </li>
            );
          })}
        </ol>
      </section>
      )}

      {readyMade && course.curriculum !== "dsa" && (
        <p className={`text-sm ${muted}`}>
          The problems belong to the sites they link to. Lessons and hints are written for Sensei.
        </p>
      )}
      {course.curriculum === "dsa" && (
      <p className={`text-sm ${muted}`}>
        Problem names, difficulty and links follow the NeetCode 250 list. Lessons
        and hints are written for Sensei.{" "}
        <a
          className={link}
          href="https://neetcode.io/practice"
          target="_blank"
          rel="noopener noreferrer"
        >
          NeetCode
        </a>{" "}
        <span className={text}>has the video walkthroughs.</span>
      </p>
      )}
    </>
  );
}
