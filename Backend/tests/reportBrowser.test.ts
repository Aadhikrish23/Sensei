// Which browser prints the interview report: the one that came with puppeteer,
// or the server's own.
import { describe, expect, it, vi } from "vitest";

const launch = vi.fn(async (_options: { executablePath?: string }) => ({
  newPage: async () => ({
    setJavaScriptEnabled: async () => {},
    setRequestInterception: async () => {},
    on: () => {},
    setContent: async () => {},
    pdf: async () => new Uint8Array(),
  }),
  close: async () => {},
}));
vi.mock("puppeteer", () => ({ default: { launch } }));

const { generateInterviewReportPDF } = await import("../src/services/reportPdf.service.js");
const { useSettings } = await import("../src/lib/settings.js");

const print = () =>
  generateInterviewReportPDF(
    { strengths: [], weaknesses: [], improvement_plan: [] },
    {},
    [],
    { category: "DSA", startedAt: new Date() },
  );

describe("the browser that prints reports", () => {
  it("is puppeteer's own unless a path is set", async () => {
    useSettings({});
    await print();
    expect(launch.mock.lastCall![0].executablePath).toBeUndefined();
  });

  it("is the server's when REPORT_BROWSER_PATH names one", async () => {
    useSettings({ REPORT_BROWSER_PATH: "/usr/bin/chromium" });
    await print();
    expect(launch.mock.lastCall![0].executablePath).toBe("/usr/bin/chromium");
  });
});
