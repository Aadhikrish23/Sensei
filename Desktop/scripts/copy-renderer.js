// Puts the built website inside the app.
import { cpSync, existsSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const from = path.resolve(here, "../../Frontend/dist");
const to = path.resolve(here, "../renderer");

if (!existsSync(path.join(from, "index.html"))) {
  throw new Error("Build the website first: npm run build in Frontend");
}
rmSync(to, { recursive: true, force: true });
cpSync(from, to, { recursive: true });
console.log("Website copied into Desktop/renderer");
