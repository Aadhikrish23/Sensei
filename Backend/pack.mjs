// Builds sensei-<version>-<platform>-<arch>.hinapkg, which Hina installs.
//   node Backend/pack.mjs [output folder]
// Run it on the kind of machine Hina runs on, because the package carries
// compiled add-ons. It needs bsdtar (Debian: libarchive-tools; Windows has one).
// Everything is built from a copy, so the checkout is only read.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { licences, unused } from "./pack-lib.mjs";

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

// Listed as dependencies but only used to build, or by the standalone start.
const modules = join(stage, "node_modules");
const roots = Object.keys(JSON.parse(readFileSync(join(stage, "package.json"), "utf8")).dependencies);
for (const folder of unused(stage, roots, ["typescript"])) {
  rmSync(join(stage, folder), { recursive: true, force: true });
}
// The database is Postgres, and Linux here means glibc: the rest is dead weight.
const client = join(modules, "@prisma/client/runtime");
for (const name of readdirSync(client)) {
  if (/mysql|sqlite|sqlserver|cockroachdb/.test(name)) rmSync(join(client, name), { force: true });
}
rmSync(join(modules, "@napi-rs/canvas-linux-x64-musl"), { recursive: true, force: true });

// Sensei's own licence, and those of the libraries built into the screens (the
// server's libraries keep theirs in node_modules).
cpSync(join(repo, "LICENSE"), join(stage, "LICENSE"));
const web = JSON.parse(readFileSync(join(frontend, "package.json"), "utf8"));
const shipped = ["monaco-editor", "pyodide", "@babel/standalone"];
licences(frontend, [...Object.keys(web.dependencies), ...shipped], join(stage, "licenses"));
licences(join(frontend, "sandbox-libs"), ["react", "react-dom"], join(stage, "licenses"));
writeFileSync(
  join(stage, "licenses", "python.txt"),
  "Pyodide carries CPython and its standard library, under the PSF Licence:\nhttps://docs.python.org/3/license.html\n",
);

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
const platform = `${process.platform}-${process.arch}`;
const file = join(out, `${manifest.id}-${manifest.version}-${platform}.hinapkg`);
rmSync(file, { force: true });
// Windows ships bsdtar as tar.exe; the tar on a Git path cannot write zips.
const bsdtar = process.platform === "win32" ? join(process.env.SystemRoot, "System32", "tar.exe") : "bsdtar";
execFileSync(bsdtar, ["-c", "-f", file, "--format=zip", "-C", stage, ...readdirSync(stage)], { stdio: "inherit" });
rmSync(work, { recursive: true, force: true });
console.log(`Built ${file}`);
