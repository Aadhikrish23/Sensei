// What the Hina build puts beside plugin.js: the two sandbox pages with all they
// load, and the editor. Runs in Node, at build time.
import { cpSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { frameScript } from "../lib/sandbox/sources";
import { servedPreview } from "../lib/sandbox/preview";

const root = fileURLToPath(new URL("../../", import.meta.url));
const PYTHON = ["pyodide.js", "pyodide.asm.js", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"];
const LIBRARIES = {
  "react.js": "sandbox-libs/node_modules/react/umd/react.development.js",
  "react-dom.js": "sandbox-libs/node_modules/react-dom/umd/react-dom.development.js",
  "babel.js": "node_modules/@babel/standalone/babel.min.js",
};

export function writeSandbox(out: string) {
  const sandbox = join(out, "sandbox");
  mkdirSync(join(sandbox, "pyodide"), { recursive: true });
  writeFileSync(
    join(sandbox, "run.html"),
    `<!doctype html>\n<meta charset="utf-8">\n<script>${frameScript('new URL("pyodide/", location.href).href')}</script>`,
  );
  writeFileSync(join(sandbox, "preview.html"), servedPreview());
  for (const file of PYTHON) cpSync(join(root, "node_modules/pyodide", file), join(sandbox, "pyodide", file));
  for (const [name, from] of Object.entries(LIBRARIES)) cpSync(join(root, from), join(sandbox, name));
  const editor = join(root, "node_modules/monaco-editor/min/vs");
  cpSync(editor, join(out, "monaco/vs"), { recursive: true });
  // Their names carry a hash; the screens ask for them by these.
  mkdirSync(join(out, "monaco/workers"), { recursive: true });
  const built = readdirSync(join(editor, "assets"));
  for (const name of ["editor", "ts", "json", "css", "html"]) {
    const file = built.find((f) => f.startsWith(`${name}.worker-`));
    if (!file) throw new Error(`The editor has no ${name} worker`);
    cpSync(join(editor, "assets", file), join(out, "monaco/workers", `${name}.js`));
  }
}
