import { existsSync, readFileSync } from "node:fs";

// Tests wipe their data, so they only ever run against a local "_test" database.
export function testDatabaseUrl() {
  let url = process.env.TEST_DATABASE_URL;

  if (!url && existsSync(".env")) {
    const match = readFileSync(".env", "utf8").match(
      /^\s*DATABASE_URL\s*=\s*"?([^"\r\n]+)/m,
    );
    if (match) {
      const dev = new URL(match[1].trim());
      dev.pathname = "/sensei_test";
      url = dev.toString();
    }
  }

  if (!url) throw new Error("Set TEST_DATABASE_URL to run the tests");

  const parsed = new URL(url);
  if (
    !["localhost", "127.0.0.1"].includes(parsed.hostname) ||
    !parsed.pathname.endsWith("_test")
  ) {
    throw new Error("TEST_DATABASE_URL must be a local database ending in _test");
  }

  return url;
}
