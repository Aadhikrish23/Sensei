import { dsaGroups, DSA_PROBLEM_COUNT } from "./dsa/index.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { topicModules, type TopicCourse } from "./topic.js";
import { TOPIC_COURSES } from "./courses.js";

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
  // Keys of the groups to learn first; drawn as the graph's arrows.
  after?: string[];
  items: ItemSeed[];
};

export type Curriculum = {
  id: string;
  name: string;
  summary: string;
  // Words a learner may type for this course, lower case.
  aliases: string[];
  goal: string;
  level: string;
  version: number;
  groups: number;
  problems: number;
  modules: () => ModuleSeed[];
};

// 2: groups carry their description and the groups to learn first.
// 3: every group has its lesson and quiz.
// 4: problems that Sensei's own editor has link to it.
export const DSA_VERSION = 4;

// The order NeetCode's roadmap draws: each group and the groups it builds on.
const DSA_AFTER: Record<string, string[]> = {
  "two-pointers": ["arrays-hashing"],
  stack: ["arrays-hashing"],
  "binary-search": ["two-pointers"],
  "sliding-window": ["two-pointers"],
  "linked-list": ["two-pointers"],
  trees: ["binary-search", "linked-list"],
  tries: ["trees"],
  heap: ["trees"],
  backtracking: ["trees"],
  intervals: ["heap"],
  greedy: ["heap"],
  graphs: ["backtracking"],
  "dp-1d": ["backtracking"],
  "advanced-graphs": ["heap", "graphs"],
  "dp-2d": ["graphs", "dp-1d"],
  "bit-manipulation": ["dp-1d"],
  "math-geometry": ["dp-2d", "bit-manipulation"],
};

const dsa: Curriculum = {
  id: "dsa",
  name: "Data structures and algorithms",
  summary:
    "The NeetCode 250 problems in 18 groups, grouped by solution shape, each with a checkpoint mock interview. Every group has a lesson and quiz.",
  aliases: ["dsa", "data structures", "algorithms", "data structures and algorithms", "leetcode", "neetcode", "coding interview"],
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
      after: DSA_AFTER[group.id] ?? [],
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
                ...(problem.practiceId ? { practiceId: problem.practiceId } : {}),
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

const fromTopics = ({ groups, lessons: _lessons, ...rest }: TopicCourse): Curriculum => ({
  ...rest,
  groups: groups.length,
  problems: groups.reduce((n, g) => n + g.practice.length, 0),
  modules: () => topicModules({ groups, lessons: _lessons, ...rest }),
});

export const CURRICULA: Record<string, Curriculum> = Object.fromEntries(
  [dsa, ...TOPIC_COURSES.map(fromTopics)].map((c) => [c.id, c]),
);

export const CURRICULUM_IDS = Object.keys(CURRICULA) as [string, ...string[]];

export const findCurriculum = (id: string | null | undefined) =>
  id && Object.hasOwn(CURRICULA, id) ? CURRICULA[id] : undefined;
