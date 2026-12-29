// Builds sensei-<version>.hinapkg, the file `hina module install` takes.
//   node Backend/pack.mjs [output folder]
// Run it on the kind of machine Hina runs on (Linux x64 here), because the
// package carries compiled add-ons. It needs bsdtar (Debian: libarchive-tools).
// Everything is built from a copy, so the checkout is only read.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("../", import.meta.url));
const out = resolve(process.argv[2] ?? join(repo, "dist-package"));
const work = mkdtempSync(join(tmpdir(), "sensei-pack-"));
const stage = join(work, "stage");

// Never copied: secrets, and anything built or installed for another machine.
const skip = (path) => /^(node_modules|dist|uploads|logs|generated|\.env.*)$/.test(basename(path));
for (const folder of ["Backend", "Frontend"]) {
  cpSync(join(repo, folder), join(work, folder), {
    recursive: true,
    filter: (from) => !skip(from) && !from.replaceAll("\\", "/").endsWith("Backend/web"),
  });
}

const run = (folder, command, args) =>
  execFileSync(command, args, {
    cwd: folder,
    stdio: "inherit",
    // The server prints reports with its own browser, so none is downloaded.
    env: { ...process.env, PUPPETEER_SKIP_DOWNLOAD: "1" },
    shell: process.platform === "win32",
  });
const backend = join(work, "Backend");
const frontend = join(work, "Frontend");
run(backend, "npm", ["ci"]);
run(backend, "npx", ["prisma", "generate"]);
run(backend, "npm", ["run", "build"]);
run(frontend, "npm", ["ci"]);
run(frontend, "npm", ["run", "build:hina"]);

mkdirSync(stage);
const take = (from, to) => cpSync(join(backend, from), join(stage, to), { recursive: true });
take("dist", "server");
take("prisma/migrations", "prisma/migrations");
take("content", "content");
take("workers", "workers");
take("web/dist", "web/dist");
take("package.json", "package.json");
take("package-lock.json", "package-lock.json");
// A package may hold no links, and npm would link every command otherwise.
run(stage, "npm", ["ci", "--omit=dev", "--bin-links=false"]);

const manifest = JSON.parse(readFileSync(join(backend, "hina.module.json"), "utf8"));
const built = (entry) => entry.replace(/^src\//, "server/").replace(/\.ts$/, ".js");
manifest.server.entry = built(manifest.server.entry);
manifest.import.entry = built(manifest.import.entry);
writeFileSync(join(stage, "hina.module.json"), JSON.stringify(manifest, null, 2));

for (const entry of [manifest.server.entry, manifest.import.entry, manifest.web.entry]) {
  if (!existsSync(join(stage, entry))) throw new Error(`The package is missing ${entry}`);
}
const links = readdirSync(stage, { recursive: true }).filter((path) => lstatSync(join(stage, path)).isSymbolicLink());
if (links.length) throw new Error(`Links are not allowed in a package: ${links.slice(0, 5).join(", ")}`);

mkdirSync(out, { recursive: true });
const file = join(out, `${manifest.id}-${manifest.version}.hinapkg`);
rmSync(file, { force: true });
run(stage, "bsdtar", ["-c", "-f", file, "--format=zip", "-C", stage, ...readdirSync(stage)]);
rmSync(work, { recursive: true, force: true });
console.log(`Built ${file}`);
