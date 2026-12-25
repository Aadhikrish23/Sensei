import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
// What the browser keeps, and the password rules it shows.
import {
  clearAnswer,
  clearSaved,
  clearWork,
  hasUnsentWork,
  readAnswer,
  readDraft,
  readLanguage,
  readRun,
  runningInterviews,
  saveAnswer,
  saveDraft,
  saveLanguage,
  saveRun,
  setOwner,
} from "../../Frontend/src/utils/saved";
import { sessionEnded } from "../../Frontend/src/utils/sessionEnded";
import { accountLeft, oneAtATime } from "../../Frontend/src/utils/otherTabs";
import { indentLines } from "../../Frontend/src/lib/indentLines";
import { passwordProblem } from "../../Frontend/src/utils/password";
import jwt from "jsonwebtoken";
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

beforeEach(() => {
  vi.stubGlobal("localStorage", new Storage());
  setOwner("asha");
});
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
    localStorage.setItem("sensei-work:asha:run:coding:broken", "{");
    expect(runningInterviews(HOUR).map((r) => [r.kind, r.id])).toEqual([["react", "counter"], ["coding", "two-sum"]]);
    expect(runningInterviews(25 * HOUR)).toEqual([]);
    vi.stubGlobal("localStorage", undefined);
    expect(runningInterviews(HOUR)).toEqual([]);
  });

  it("ignores what it cannot read", () => {
    localStorage.setItem("sensei-work:asha:run:coding:a", "{broken");
    localStorage.setItem("sensei-work:asha:run:coding:b", '{"startedAt":"soon"}');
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
    saveDraft("code:two-sum:python", "x");
    saveLanguage("python");
    localStorage.setItem("sensei.roadmapView", "graph");
    clearSaved();
    expect(Object.keys(localStorage)).toEqual(["sensei.roadmapView"]);
  });
});

describe("work kept in a shared browser", () => {
  const run = { startedAt: Date.now(), language: "python", code: { python: "mine" }, title: "Two sum", minutes: 20 };
  const work = () => {
    saveRun("coding", "two-sum", run);
    saveDraft("code:two-sum:python", "mine");
    saveDraft("react:counter", "mine");
    saveAnswer("s", 1, "mine");
    saveLanguage("python");
  };
  const seen = () => [
    readRun("coding", "two-sum"),
    runningInterviews().length,
    readDraft("code:two-sum:python"),
    readDraft("react:counter"),
    readAnswer("s", 1),
    readLanguage(),
    hasUnsentWork(),
  ];
  const nothing = [null, 0, null, null, "", "javascript", false];

  it("is not shown to the next account, and waits for its own", () => {
    work();
    const mine = seen();
    // The session ran out: nobody is signed in, then somebody else is.
    setOwner(null);
    expect(seen()).toEqual(nothing);
    setOwner("ben");
    expect(seen()).toEqual(nothing);
    saveRun("coding", "two-sum", null);
    clearWork();
    clearSaved();
    setOwner("asha");
    expect(seen()).toEqual(mine);
    expect(mine[0]).toEqual(run);
  });

  it("is not kept while nobody is signed in", () => {
    setOwner(null);
    work();
    expect(Object.keys(localStorage)).toEqual([]);
  });

  it("goes at sign-out, except the choice of language", () => {
    work();
    clearWork();
    expect(seen()).toEqual([null, 0, null, null, "", "python", false]);
    expect(Object.keys(localStorage)).toHaveLength(1);
  });

  it("removes what earlier versions kept without a name", () => {
    localStorage.setItem("sensei-run:coding:two-sum", JSON.stringify(run));
    localStorage.setItem("sensei-code:two-sum:python", "x");
    localStorage.setItem("sensei-language", "python");
    localStorage.setItem("sensei-accent", "en-IN");
    setOwner("ben");
    expect(seen()).toEqual(nothing);
    expect(Object.keys(localStorage)).toEqual(["sensei-accent"]);
  });
});

describe("a session that could not be renewed", () => {
  it("has ended only when the server says so", () => {
    for (const status of [401, 403]) expect(sessionEnded({ response: { status } }), String(status)).toBe(true);
    for (const status of [408, 429, 500, 503]) expect(sessionEnded({ response: { status } }), String(status)).toBe(false);
    expect(sessionEnded(new Error("Network Error"))).toBe(false);
  });
});

describe("a page open in another tab", () => {
  const tokenOf = (id: string) => jwt.sign({ id, email: "é@example.test" }, "secret", { expiresIn: "15m" });

  it("is left when its account signs out or another signs in, and only then", () => {
    expect(accountLeft("asha", null)).toBe(true);
    expect(accountLeft("asha", tokenOf("ben"))).toBe(true);
    // The same person: another tab renewed the session.
    expect(accountLeft("asha", tokenOf("asha"))).toBe(false);
    // Nobody is signed in here, so there is nothing to leave and no reload.
    expect(accountLeft(null, null)).toBe(false);
    expect(accountLeft(null, tokenOf("ben"))).toBe(false);
    // A token that cannot be read proves nothing. Reloading for it could repeat.
    expect(accountLeft("asha", "unreadable")).toBe(false);
  });

  it("waits its turn to use the session cookie, where the browser can", async () => {
    const request = vi.fn((_name: string, task: () => Promise<unknown>) => task());
    vi.stubGlobal("navigator", { locks: { request } });
    expect(await oneAtATime(async () => 1)).toBe(1);
    expect(request).toHaveBeenCalledTimes(1);
    vi.stubGlobal("navigator", {});
    expect(await oneAtATime(async () => 2)).toBe(2);
  });
});

describe("Tab in the plain editor", () => {
  // The selection is written into the text as [ and ].
  const press = (marked: string, back = false) => {
    const start = marked.indexOf("[");
    const end = marked.indexOf("]") - 1;
    const value = marked.replace(/[[\]]/g, "");
    const change = indentLines(value, start, end, "  ", back);
    if (!change) return marked;
    const after = value.slice(0, change.from) + change.text + value.slice(change.to);
    return `${after.slice(0, change.start)}[${after.slice(change.start, change.end)}]${after.slice(change.end)}`;
  };

  it("indents and takes it back", () => {
    expect(press("a\n[]b")).toBe("a\n  []b");
    expect(press("a\n  []b", true)).toBe("a\n[]b");
    expect(press("a\n []b", true)).toBe("a\n[]b");
    expect(press("a[]", true)).toBe("a[]");
    expect(press("x\na[a\n\nb]b\ny")).toBe("x\n  a[a\n\n  b]b\ny");
    expect(press("  a[a\n   b]b", true)).toBe("a[a\n b]b");
    // The last line is not part of a selection that ends at its start.
    expect(press("[a\n]b")).toBe("  [a\n]b");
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
