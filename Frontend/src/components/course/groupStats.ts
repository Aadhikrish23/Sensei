import type { CourseModule, Item } from "../../api/course.api";

// What a page needs to know about one group of a ready-made course.
export interface GroupStats {
  lesson?: Item;
  quiz?: Item;
  checkpoint?: Item;
  problems: Item[];
  done: number;
  about: string;
  status: "Not started" | "In progress" | "Done";
  // Problems to finish before the checkpoint opens.
  unlockAt: number;
}

export const stepOf = (module: CourseModule): GroupStats => {
  const byType = (type: Item["type"]) => module.items.find((i) => i.type === type);
  const problems = module.items.filter((i) => i.type === "problem");
  const done = problems.filter((i) => i.status === "DONE").length;
  const started = module.items.some(
    (i) => i.type !== "checkpoint" && i.status !== "NOT_STARTED",
  );
  const checkpoint = byType("checkpoint");

  return {
    lesson: byType("lesson"),
    quiz: byType("quiz"),
    checkpoint,
    problems,
    done,
    about: checkpoint?.data?.about ?? "",
    status:
      problems.length > 0 && done === problems.length
        ? "Done"
        : started
          ? "In progress"
          : "Not started",
    unlockAt: Math.min(8, Math.ceil(problems.length / 2)),
  };
};

export type Step = "lesson" | "quiz" | "practice" | "checkpoint";

// Where to send someone who wants to carry on with a group.
export const nextStep = (stats: GroupStats): Step => {
  // Once problems are under way, the lesson and quiz are not in the way.
  if (stats.problems.some((i) => i.status !== "NOT_STARTED")) return "practice";
  if (stats.lesson && stats.lesson.status !== "DONE") return "lesson";
  if (stats.quiz && stats.quiz.status !== "DONE") return "quiz";
  return "practice";
};

export const STEP_LABEL: Record<Step, string> = {
  lesson: "Lesson",
  quiz: "Quiz",
  practice: "Practice",
  checkpoint: "Checkpoint",
};
