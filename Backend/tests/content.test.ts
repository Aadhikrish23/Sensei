import { beforeAll, describe, expect, it } from "vitest";

const { readContentFiles, useContent, checkContent } = await import("../src/content/index.js");
const { seedContent, loadContent } = await import("../src/content/db.js");
const { default: prisma } = await import("../src/lib/prisma.js");
const { CURRICULA } = await import("../src/data/curricula/index.js");
const { PROBLEMS } = await import("../src/data/problems.js");

const files = readContentFiles();
const rows = () => prisma.content.count();
const total =
  files.courses.length + files.problems.length + files.tasks.length + files.languages.length;

describe("built-in content", () => {
  beforeAll(() => prisma.content.deleteMany());

  it("is seeded once however often the seeder runs", async () => {
    await seedContent(files);
    await seedContent(files);
    expect(await rows()).toBe(total);
  });

  it("is what the app serves after loading from the database", async () => {
    useContent({ courses: [], problems: [], tasks: [], languages: [] });
    expect(PROBLEMS).toHaveLength(0);
    await loadContent();
    expect(PROBLEMS.map((p) => p.id)).toEqual(files.problems.map((p) => p.id));
    expect(Object.keys(CURRICULA)).toEqual(files.courses.map((c) => c.id));
    expect(CURRICULA.dsa.problems).toBe(250);
    // DSA problems Sensei's editor has are still linked to it.
    const items = CURRICULA.dsa.modules().flatMap((m) => m.items);
    expect(items.find((i) => i.key === "p:two-sum")?.data?.practiceId).toBe("two-sum");
  });

  it("follows the files when something is taken out", async () => {
    await seedContent({ ...files, problems: files.problems.slice(1) });
    expect(await rows()).toBe(total - 1);
    await seedContent(files);
  });

  it("refuses a lesson item with no lesson, and repeated ids", () => {
    const [first, ...rest] = files.courses;
    expect(() => checkContent({ ...files, courses: [{ ...first, lessons: {} }, ...rest] })).toThrow(/lesson/i);
    expect(() => checkContent({ ...files, problems: [...files.problems, files.problems[0]] })).toThrow(/two-sum/);
  });
});
