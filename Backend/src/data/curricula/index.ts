import type { Prisma } from "../../generated/prisma/client.js";

// Ready-made courses, from content/courses. Unlike a drafted roadmap these are
// written once, checked in tests, and the same for everyone. Raise `version`
// when the content grows: courses already started get the new modules and items
// added, and nothing the learner has done is changed or removed.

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

// Filled when content is loaded.
export const CURRICULA: Record<string, Curriculum> = {};

export const findCurriculum = (id: string | null | undefined) =>
  id && Object.hasOwn(CURRICULA, id) ? CURRICULA[id] : undefined;
