import { spawnSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const directory = await mkdtemp(join(tmpdir(), "morphing-scroll-nexus-package-"));
const host = join(directory, "host");
const npm = process.env.npm_execpath ?? "npm";

const run = (command, args, cwd) => {
  const npmScript = command === "npm" && npm !== "npm";
  const executable = npmScript ? process.execPath : command;
  const commandArgs = npmScript ? [npm, ...args] : args;
  const result = spawnSync(executable, commandArgs, {
    cwd,
    encoding: "utf8",
    stdio: "pipe",
  });
  if (result.status !== 0) {
    throw new Error(`${command} ${args.join(" ")} failed:\n${result.stdout}${result.stderr}`);
  }
  return result.stdout.trim();
};

try {
  await mkdir(host);
  await writeFile(join(host, "package.json"), '{"private":true,"type":"module"}\n');
  const filename = run("npm", ["pack", "./publish", "--pack-destination", directory, "--silent"], process.cwd());
  run("npm", [
    "install",
    "--no-save",
    "--ignore-scripts",
    join(directory, filename),
    resolve("../../nexus-dom"),
  ], host);

  const manifest = JSON.parse(await readFile(join(host, "node_modules/morphing-scroll-nexus-dom/package.json"), "utf8"));
  if (manifest.dependencies?.["nexus-dom"] || manifest.devDependencies?.["nexus-dom"]) {
    throw new Error("The published package must not install or bundle its own nexus-dom.");
  }
  if (manifest.dependencies?.react || manifest.peerDependencies?.react ||
      manifest.dependencies?.["react-dom"] || manifest.peerDependencies?.["react-dom"]) {
    throw new Error("The published package must not require React.");
  }
  await writeFile(join(host, "esm.mjs"), `
import { MorphScroll, ResizeTracker, IntersectionTracker } from "morphing-scroll-nexus-dom";
for (const value of [MorphScroll, ResizeTracker, IntersectionTracker]) {
  if (typeof value !== "function") throw new Error("Missing ESM export.");
}
`);
  await writeFile(join(host, "cjs.cjs"), `
const { MorphScroll, ResizeTracker, IntersectionTracker } = require("morphing-scroll-nexus-dom");
for (const value of [MorphScroll, ResizeTracker, IntersectionTracker]) {
  if (typeof value !== "function") throw new Error("Missing CJS export.");
}
`);
  run(process.execPath, ["esm.mjs"], host);
  run(process.execPath, ["cjs.cjs"], host);
  console.log("Tarball installs with the local nexus-dom peer and loads in ESM/CJS.");
} finally {
  await rm(directory, { recursive: true, force: true });
}
