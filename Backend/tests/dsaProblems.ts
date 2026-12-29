import { CURRICULA } from "../src/data/curricula/index.js";

// Each DSA problem as [slug, title, difficulty, neetcode link, group].
export const dsaProblems = () =>
  CURRICULA.dsa.modules().flatMap((module) =>
    module.items
      .filter((item) => item.type === "problem")
      .map(
        (item) =>
          [item.key.slice(2), item.title, String(item.data?.difficulty), String(item.data?.neetcode), module.key] as const,
      ),
  );
