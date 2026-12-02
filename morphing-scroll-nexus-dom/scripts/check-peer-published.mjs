import { spawnSync } from "node:child_process";

const npmScript = process.env.npm_execpath;
const command = npmScript ? process.execPath : "npm";
const args = npmScript
  ? [npmScript, "view", "nexus-dom@^1.0.2", "version", "--json"]
  : ["view", "nexus-dom@^1.0.2", "version", "--json"];
const result = spawnSync(command, args, { encoding: "utf8" });

if (result.status !== 0 || !result.stdout.trim()) {
  throw new Error("Publish nexus-dom 1.0.2 or newer before morphing-scroll-nexus-dom.");
}
console.log("Required nexus-dom peer is published.");
