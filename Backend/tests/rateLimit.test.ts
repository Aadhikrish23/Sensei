import { afterAll, describe, expect, it } from "vitest";
import request from "supertest";

const { default: app } = await import("../src/app.js");

// The limits are off in tests; switch them on for these.
const was = process.env.NODE_ENV;
process.env.NODE_ENV = "dev";
afterAll(() => {
  process.env.NODE_ENV = was;
});

describe("the global rate limit", () => {
  it("lets one person study for 15 minutes, and still stops a flood", async () => {
    // About 300 requests is what opening every group of one course takes.
    const ask = () => request(app).get("/api/courses").set("X-Forwarded-For", "203.0.113.7");
    for (let i = 0; i < 1000; i++) expect((await ask()).status, `request ${i + 1}`).toBe(401);
    expect((await ask()).status).toBe(429);
  }, 60000);
});
