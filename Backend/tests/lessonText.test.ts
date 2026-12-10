import { describe, expect, it } from "vitest";
// What the editor shows (page) and what it saves back to (server).
import { blocksToText } from "../../Frontend/src/lib/curriculumFile";
import { textToBlocks } from "../src/data/curricula/lessonText.js";
import { LESSONS } from "../src/data/curricula/lessons.js";
import type { Block } from "../src/data/curricula/lesson.types.js";

const roundTrip = (blocks: Block[]) => textToBlocks(blocksToText(blocks));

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
