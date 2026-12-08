import type { Lesson } from "./lesson.types.js";
import type { Curriculum, ItemSeed, ModuleSeed } from "./index.js";

// A ready-made course built from topics rather than LeetCode problems: each
// group has a lesson and quiz (when written), practice tasks with links, and a
// checkpoint. Group ids must be unique across every curriculum, so prefix them
// with the course id (for example "js-closures"): lessons are found by group id.

export type TopicPractice = {
  // Unique within the curriculum, for example "p:js-counter".
  key: string;
  title: string;
  url: string;
  difficulty: "Easy" | "Medium" | "Hard";
  note: string;
};

export type TopicGroup = {
  id: string;
  name: string;
  about: string;
  after?: string[];
  practice: TopicPractice[];
};

export type TopicCourse = Omit<Curriculum, "groups" | "problems" | "modules" | "id"> & {
  id: string;
  groups: TopicGroup[];
  lessons: Record<string, Lesson>;
};

export const topicModules = (course: TopicCourse): ModuleSeed[] =>
  course.groups.map((group) => ({
    key: group.id,
    title: group.name,
    about: group.about,
    after: group.after ?? [],
    items: [
      ...(Object.hasOwn(course.lessons, group.id)
        ? ([
            { key: "lesson", title: `Lesson: ${group.name}`, type: "lesson", data: { group: group.id } },
            { key: "quiz", title: `Quiz: ${group.name}`, type: "quiz", data: { group: group.id } },
          ] satisfies ItemSeed[])
        : []),
      ...group.practice.map(
        (p): ItemSeed => ({
          key: p.key,
          title: p.title,
          type: "problem",
          resourceUrl: p.url,
          data: { difficulty: p.difficulty, note: p.note },
        }),
      ),
      {
        key: "checkpoint",
        title: `Checkpoint: ${group.name}`,
        type: "checkpoint",
        data: { group: group.id, about: group.about },
      },
    ],
  }));
