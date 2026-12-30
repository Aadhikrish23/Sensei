// Which installed libraries the package needs, and their licences.
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";

const read = (folder) => JSON.parse(readFileSync(join(folder, "package.json"), "utf8"));

// Where Node would find `name`, looking from `folder` up to the root.
const find = (root, folder, name) => {
  for (let at = folder; ; at = dirname(at)) {
    const candidate = join(at, "node_modules", name);
    if (existsSync(join(candidate, "package.json"))) return candidate;
    if (relative(root, at) === "") return null;
  }
};

// Every library the named ones load, following dependencies and the peers that
// are not optional.
const reached = (root, roots, skip) => {
  const found = new Set();
  const visit = (from, name) => {
    if (skip.includes(name)) return;
    const folder = find(root, from, name);
    if (!folder || found.has(folder)) return;
    found.add(folder);
    const { dependencies, optionalDependencies, peerDependencies, peerDependenciesMeta } = read(folder);
    const peers = Object.keys(peerDependencies ?? {}).filter((peer) => !peerDependenciesMeta?.[peer]?.optional);
    for (const next of [...Object.keys({ ...dependencies, ...optionalDependencies }), ...peers]) visit(folder, next);
  };
  for (const name of roots) visit(root, name);
  return found;
};

const inside = (folder) => {
  const modules = join(folder, "node_modules");
  if (!existsSync(modules)) return [];
  return readdirSync(modules)
    .flatMap((name) => (name.startsWith("@") ? readdirSync(join(modules, name)).map((n) => `${name}/${n}`) : [name]))
    .map((name) => join(modules, name))
    .filter((path) => existsSync(join(path, "package.json")));
};

// The installed library folders nothing needs, outermost only, relative to root.
export const unused = (root, roots, skip = []) => {
  const needed = reached(root, roots, skip);
  const walk = (folder) =>
    inside(folder).flatMap((each) =>
      needed.has(each) ? walk(each) : [relative(root, each).replaceAll("\\", "/")],
    );
  return walk(root);
};

// One file per library: what its package says, and the texts it ships.
export const licences = (root, roots, out) => {
  mkdirSync(out, { recursive: true });
  for (const folder of reached(root, roots, [])) {
    const { name, version, license, repository } = read(folder);
    const texts = readdirSync(folder, { withFileTypes: true })
      .filter((f) => f.isFile() && /^(licen[cs]e|copying|notice|third_?party_?notices)/i.test(f.name))
      .map((f) => `\n----- ${f.name} -----\n${readFileSync(join(folder, f.name), "utf8")}`);
    const from = typeof repository === "string" ? repository : repository?.url;
    appendFileSync(
      join(out, `${name.replace("/", "+")}.txt`),
      `${name} ${version}\nLicence: ${license ?? "not stated"}\n${from ? `Source: ${from}\n` : ""}${texts.join("")}\n`,
    );
  }
};
