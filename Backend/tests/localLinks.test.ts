import { afterEach, describe, expect, it } from "vitest";
import { generateSignedUrl } from "../src/services/storage.services.js";

describe("file links on a developer's machine", () => {
  const before = process.env.PORT;
  afterEach(() => {
    if (before === undefined) delete process.env.PORT;
    else process.env.PORT = before;
  });

  it("point at the port the backend runs on", async () => {
    process.env.PORT = "5050";
    expect(await generateSignedUrl("uploads/resumes/a.pdf")).toBe("http://localhost:5050/uploads/resumes/a.pdf");
  });

  it("use port 5000 when none is set", async () => {
    delete process.env.PORT;
    expect(await generateSignedUrl("uploads/resumes/a.pdf")).toBe("http://localhost:5000/uploads/resumes/a.pdf");
  });
});
