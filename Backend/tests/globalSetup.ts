import { execSync } from "node:child_process";
import { testDatabaseUrl } from "./testDatabase.js";

export default function setup() {
  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: testDatabaseUrl() },
  });
}
