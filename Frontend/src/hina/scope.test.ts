import { describe, expect, it } from "vitest";
import { scope } from "./scopeCss";

describe("styles stay inside Sensei", () => {
  it.each([
    ["html", "#sensei-root"],
    [":root", "#sensei-root"],
    ["body", "#sensei-root"],
    [".flex", "#sensei-root .flex"],
    ["*", "#sensei-root *"],
    ["::selection", "#sensei-root ::selection"],
    ["html .dark", "#sensei-root .dark"],
  ])("%s", (selector, scoped) => expect(scope(selector)).toBe(scoped));
});
