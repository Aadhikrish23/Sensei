import { describe, expect, it } from "vitest";
// What the editor shows (page) and what it saves back to (server).
import { blocksToText, fileToCsv, parseCsv, rowsToFile, type CurriculumFile } from "../../Frontend/src/lib/curriculumFile";
import { textToBlocks } from "../src/data/curricula/lessonText.js";
import { LESSONS } from "../src/data/curricula/lessons.js";
import type { Block } from "../src/data/curricula/lesson.types.js";

const roundTrip = (blocks: Block[]) => textToBlocks(blocksToText(blocks));

describe("a quiz in a CSV file", () => {
  const quiz = (options: string[], answer: number): CurriculumFile => ({
    course: { name: "C" },
    groups: [{ title: "G", items: [{ type: "quiz", title: "Quiz: G", questions: [{ q: "Q?", options, answer, why: "W" }] }] }],
  });
  const back = (csv: string) => rowsToFile(parseCsv(csv), { name: "C" }).groups;

  it("comes back the same, whatever its options hold", () => {
    for (const options of [
      ["string & number", "string | number", "string"],
      ["x || 5", "x ?? 5", "|", "||"],
      ["a\\", "\\|", "\\\\|b", "\\d+\\s", "C:\\dir\\"],
      ["=1|2", "'x", "a, \"b\""],
    ]) {
      const file = quiz(options, 2);
      expect(back(fileToCsv(file)), options.join("  ")).toEqual(file.groups);
    }
  });

  it("reads files from before options could hold a |", () => {
    const old = (cell: string) => back(`group,type,title,answer,content\nG,question,Q?,1,${cell}\n`)[0].items[0];
    expect(old("a | b|c")).toMatchObject({ questions: [{ options: ["a", "b", "c"] }] });
    expect(old("\\n | C:\\ | \\\\x")).toMatchObject({ questions: [{ options: ["\\n", "C:\\", "\\\\x"] }] });
  });
});

describe("lesson text", () => {
  it("keeps every ready-made lesson through an edit, worked examples aside", () => {
    for (const [id, lesson] of Object.entries(LESSONS)) {
      const written = lesson.blocks.filter((b) => b.t !== "trace");
      expect(roundTrip(written), id).toEqual(written);
    }
  });

  it("keeps pipes, empty cells and a table next to a list", () => {
    const blocks: Block[] = [
      { t: "list", items: ["one"] },
      { t: "table", caption: "Ops", head: ["Op", "Means"], rows: [["a | b", ""], ["\\|", "x"]] },
      { t: "cards", items: [{ title: "A", text: "first :: still first" }, { title: "B", text: "second" }] },
    ];
    expect(roundTrip(blocks)).toEqual(blocks);
  });

  it("leaves ordinary lines with pipes or colons as paragraphs", () => {
    expect(textToBlocks("a | b\n\n:: not a card")).toEqual([
      { t: "p", text: "a | b" },
      { t: "p", text: ":: not a card" },
    ]);
  });
});
