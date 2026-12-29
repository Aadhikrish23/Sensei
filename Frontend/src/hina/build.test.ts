// @vitest-environment node
import { describe, expect, it } from "vitest";
import config from "../../vite.hina.config";

describe("the Hina build", () => {
  // An external name is left for Hina before the alias is looked at, and
  // Sensei's links would then miss their prefix.
  it("sends react-router-dom through Sensei's shim, not straight to Hina", () => {
    const { external } = config.build!.rollupOptions!;
    expect(external).not.toContain("react-router-dom");
  });
});
