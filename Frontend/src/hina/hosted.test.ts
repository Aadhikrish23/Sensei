import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

vi.stubGlobal("localStorage", { getItem: () => null, setItem() {}, removeItem() {} });

describe("inside Hina", () => {
  // Study time is only sent for someone signed in; in Hina there is no Sensei token.
  it("counts the person as signed in", async () => {
    const { hostedBy, signedIn } = await import("../api/axios");
    expect(signedIn()).toBe(false);
    hostedBy("/m/sensei", async () => ({}) as never);
    expect(signedIn()).toBe(true);
  });

  // Hina styles bare elements; these put them back before Sensei's classes apply.
  it("undoes Hina's element styles under Sensei", () => {
    const css = readFileSync("src/hina/reset.css", "utf8");
    expect(css).toMatch(/:where\(p\)\s*{[^}]*max-width:\s*none/);
    expect(css).toMatch(/:where\(label\)\s*{[^}]*margin-bottom:\s*0/);
    expect(css).toMatch(/:where\(input\)\s*{[^}]*width:\s*auto/);
    expect(css).toMatch(/:where\(button:disabled\)\s*{[^}]*opacity:\s*1/);
    expect(readFileSync("src/hina/plugin.tsx", "utf8")).toContain('import "./reset.css"');
  });
});
