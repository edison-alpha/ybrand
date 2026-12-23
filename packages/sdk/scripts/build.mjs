// Writes the npm package to `dist`: plain JavaScript with types, a README and its own package.json. The app itself uses
// `src` directly, so it never needs this step. Then publish with `npm publish ./dist --access public`.
import { execFileSync } from "node:child_process";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
rmSync(dist, { recursive: true, force: true });

const typescript = dirname(createRequire(import.meta.url).resolve("typescript/package.json"));
execFileSync(process.execPath, [join(typescript, "bin/tsc"), "-p", join(root, "tsconfig.build.json")], {
  stdio: "inherit",
});

const { private: _, scripts: __, ...info } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
info.exports = { ".": { types: "./index.d.ts", default: "./index.js" } };
info.types = "./index.d.ts";
writeFileSync(join(dist, "package.json"), JSON.stringify(info, null, 2) + "\n");
cpSync(join(root, "README.md"), join(dist, "README.md"));
