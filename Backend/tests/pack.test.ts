// What goes into the Hina package: nothing the module never loads, and the
// licences of what it does carry.
import { afterAll, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { licences, unused } from "../pack-lib.mjs";

const root = mkdtempSync(join(tmpdir(), "sensei-pack-test-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const file = (path: string, text: string) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
};
const pkg = (path: string, extra: object = {}) =>
  file(`${path}/package.json`, JSON.stringify({ name: path.split("node_modules/").at(-1), version: "1.0.0", ...extra }));

pkg("node_modules/client", {
  dependencies: { helper: "1" },
  peerDependencies: { cli: "1", needed: "1" },
  peerDependenciesMeta: { cli: { optional: true } },
});
pkg("node_modules/client/node_modules/helper", { optionalDependencies: { "@scope/native": "1" } });
pkg("node_modules/@scope/native");
pkg("node_modules/needed");
pkg("node_modules/cli", { dependencies: { "cli-only": "1" } });
pkg("node_modules/cli-only");
pkg("node_modules/compiler", { license: "MIT" });
file("node_modules/client/LICENSE", "client licence text");

describe("the package", () => {
  it("leaves out what only build tools and optional peers bring", () => {
    expect(unused(root, ["client", "compiler"], ["compiler"]).sort()).toEqual(
      ["node_modules/cli", "node_modules/cli-only", "node_modules/compiler"],
    );
  });

  it("writes down the licence of each library, with its text where there is one", () => {
    const out = join(root, "licenses");
    licences(root, ["client", "compiler"], out);
    expect(readdirSync(out).sort()).toEqual(["@scope+native.txt", "client.txt", "compiler.txt", "helper.txt", "needed.txt"]);
    expect(readFileSync(join(out, "client.txt"), "utf8")).toContain("client licence text");
    expect(readFileSync(join(out, "compiler.txt"), "utf8")).toContain("MIT");
  });
});
