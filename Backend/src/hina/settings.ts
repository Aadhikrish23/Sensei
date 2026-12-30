// What the module assumes when the owner has set nothing, so that installing it
// needs nothing typed.
import { existsSync } from "node:fs";

// Where AI-Service/deploy/install.sh leaves the service listening.
const AI_SERVICE = "http://127.0.0.1:8101";

// The package carries no browser, so reports use one the machine has.
const BROWSERS = [
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/usr/bin/google-chrome",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
];

export const moduleSettings = (
  config: Readonly<Record<string, string | undefined>>,
  exists: (path: string) => boolean = existsSync,
): Record<string, string | undefined> => ({
  ...config,
  AI_SERVICES_URL: config.AI_SERVICES_URL || AI_SERVICE,
  REPORT_BROWSER_PATH: config.REPORT_BROWSER_PATH || BROWSERS.find((path) => exists(path)),
});
