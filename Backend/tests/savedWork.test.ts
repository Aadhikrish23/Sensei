import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// What the browser keeps, and the password rules it shows.
import {
  clearAnswer,
  clearSaved,
  readAnswer,
  readRun,
  runningInterviews,
  saveAnswer,
  saveRun,
} from "../../Frontend/src/utils/saved";
import { passwordProblem } from "../../Frontend/src/utils/password";
import authValidation from "../src/validations/auth.validation.js";

// Enough of localStorage: its keys are its own properties, as in a browser.
class Storage {
  [key: string]: unknown;
  getItem(key: string) {
    return Object.hasOwn(this, key) ? this[key] : null;
  }
  setItem(key: string, value: string) {
    this[key] = value;
  }
  removeItem(key: string) {
    delete this[key];
  }
}

beforeEach(() => vi.stubGlobal("localStorage", new Storage()));
afterEach(() => vi.unstubAllGlobals());

const HOUR = 60 * 60 * 1000;

describe("work kept in the browser", () => {
  it("brings back a running interview for a day", () => {
    const run = { startedAt: 1000, language: "python", code: { python: "x" } };
    saveRun("coding", "two-sum", run);
    expect(readRun("coding", "two-sum", HOUR)).toEqual(run);
    expect(readRun("react", "two-sum", HOUR)).toBeNull();
    expect(readRun("coding", "two-sum", 25 * HOUR)).toBeNull();
    saveRun("coding", "two-sum", null);
    expect(readRun("coding", "two-sum", HOUR)).toBeNull();
  });

  it("lists the interviews under way, the latest first", () => {
    const run = { startedAt: 1000, language: "python", code: {}, title: "Two sum", minutes: 20 };
    saveRun("coding", "two-sum", run);
    saveRun("react", "counter", { ...run, startedAt: 2000 });
    localStorage.setItem("sensei-run:coding:broken", "{");
    expect(runningInterviews(HOUR).map((r) => [r.kind, r.id])).toEqual([["react", "counter"], ["coding", "two-sum"]]);
    expect(runningInterviews(25 * HOUR)).toEqual([]);
    vi.stubGlobal("localStorage", undefined);
    expect(runningInterviews(HOUR)).toEqual([]);
  });

  it("ignores what it cannot read", () => {
    localStorage.setItem("sensei-run:coding:a", "{broken");
    localStorage.setItem("sensei-run:coding:b", '{"startedAt":"soon"}');
    expect(readRun("coding", "a")).toBeNull();
    expect(readRun("coding", "b")).toBeNull();
    vi.stubGlobal("localStorage", undefined);
    expect(readRun("coding", "a")).toBeNull();
    saveAnswer("s", 1, "text");
  });

  it("gives an answer back only to its own question", () => {
    saveAnswer("s", 2, "3: because");
    expect(readAnswer("s", 2)).toBe("3: because");
    expect(readAnswer("s", 3)).toBe("");
    expect(readAnswer("other", 2)).toBe("");
    clearAnswer("s");
    expect(readAnswer("s", 2)).toBe("");
  });

  it("goes with the account, and leaves the settings", () => {
    saveAnswer("s", 1, "x");
    saveRun("react", "a", { startedAt: 1, language: "react", code: {} });
    localStorage.setItem("sensei-code:two-sum:python", "x");
    localStorage.setItem("sensei.roadmapView", "graph");
    clearSaved();
    expect(Object.keys(localStorage)).toEqual(["sensei.roadmapView"]);
  });
});

describe("the password rules on the page", () => {
  it("agree with the server's", () => {
    for (const password of ["", "Ab1!", "password", "Password", "Password1", "Password1!", "PASSWORD1!", `Aa1!${"x".repeat(69)}`]) {
      const server = authValidation.signupSchema.safeParse({ email: "a@example.test", password });
      expect(passwordProblem(password) === "", password).toBe(server.success);
    }
  });
});
