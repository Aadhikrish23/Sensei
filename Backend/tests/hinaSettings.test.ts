// What the module assumes when the owner has set nothing.
import { describe, expect, it } from "vitest";
import { moduleSettings } from "../src/hina/settings.js";

const none = () => false;

describe("settings inside Hina", () => {
  it("looks for the AI service where the installer puts it", () => {
    expect(moduleSettings({}, none).AI_SERVICES_URL).toBe("http://127.0.0.1:8101");
    expect(moduleSettings({ AI_SERVICES_URL: "http://ai:1" }, none).AI_SERVICES_URL).toBe("http://ai:1");
  });

  it("finds a browser for reports unless one is named", () => {
    const only = (path: string) => (candidate: string) => candidate === path;
    expect(moduleSettings({}, only("/usr/bin/chromium")).REPORT_BROWSER_PATH).toBe("/usr/bin/chromium");
    const edge = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
    expect(moduleSettings({}, only(edge)).REPORT_BROWSER_PATH).toBe(edge);
    expect(moduleSettings({ REPORT_BROWSER_PATH: "/opt/b" }, only("/usr/bin/chromium")).REPORT_BROWSER_PATH).toBe("/opt/b");
    expect(moduleSettings({}, none).REPORT_BROWSER_PATH).toBeUndefined();
  });
});
