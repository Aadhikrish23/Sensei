import { dsaGroups, DSA_PROBLEM_COUNT } from "./dsa/index.js";
import type { Prisma } from "@prisma/client";

// Ready-made courses. Unlike a drafted roadmap these are written once, checked
// in tests, and the same for everyone. Raise `version` when the content grows:
// courses already started get the new modules and items added, and nothing
// the learner has done is changed or removed.

export type ItemSeed = {
  key: string;
  title: string;
  type: "lesson" | "quiz" | "problem" | "checkpoint";
  resourceUrl?: string | null;
  data?: Prisma.InputJsonObject;
};

export type ModuleSeed = {
  key: string;
  title: string;
  about: string;
  items: ItemSeed[];
};

export type CurriculumId = "dsa";

export type Curriculum = {
  id: CurriculumId;
  name: string;
  summary: string;
  goal: string;
  level: string;
  version: number;
  groups: number;
  problems: number;
  modules: () => ModuleSeed[];
};

export const DSA_VERSION = 1;

const dsa: Curriculum = {
  id: "dsa",
  name: "Data structures and algorithms",
  summary:
    "The NeetCode 250 problems in 18 groups, grouped by solution shape, each with a checkpoint mock interview. Lessons and quizzes are being added group by group.",
  goal: "Pass data structures and algorithms interviews",
  level: "Beginner",
  version: DSA_VERSION,
  groups: 18,
  problems: DSA_PROBLEM_COUNT,
  modules: () =>
    dsaGroups().map((group) => ({
      key: group.id,
      title: group.name,
      about: group.about,
      items: [
        ...(group.hasLesson
          ? ([
              {
                key: "lesson",
                title: `Lesson: ${group.name}`,
                type: "lesson",
                data: { group: group.id },
              },
              {
                key: "quiz",
                title: `Quiz: ${group.name}`,
                type: "quiz",
                data: { group: group.id },
              },
            ] satisfies ItemSeed[])
          : []),
        ...group.shapes.flatMap((shape) =>
          shape.problems.map(
            (problem): ItemSeed => ({
              key: `p:${problem.slug}`,
              title: problem.title,
              type: "problem",
              resourceUrl: problem.leetcode,
              data: {
                difficulty: problem.difficulty,
                shape: shape.name,
                shapeAbout: shape.about,
                note: problem.note,
                premium: problem.premium,
                neetcode: problem.neetcode,
              },
            }),
          ),
        ),
        {
          key: "checkpoint",
          title: `Checkpoint: ${group.name}`,
          type: "checkpoint",
          // The group's own blurb rides on its last item, which every group has.
          data: { group: group.id, about: group.about },
        },
      ],
    })),
};

export const CURRICULA: Record<CurriculumId, Curriculum> = { dsa };

export const findCurriculum = (id: string | null | undefined) =>
  id && id in CURRICULA ? CURRICULA[id as CurriculumId] : undefined;
