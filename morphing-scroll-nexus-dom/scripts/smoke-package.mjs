import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

const require = createRequire(import.meta.url);
const cjs = require("../publish/dist/cjs/index.js");
const esm = await import(pathToFileURL(resolve("publish/dist/esm/index.js")).href);
const names = ["MorphScroll", "ResizeTracker", "IntersectionTracker"];

for (const name of names) {
  if (typeof cjs[name] !== "function" || typeof esm[name] !== "function") {
    throw new Error(`Missing ${name} in the staged ESM/CJS package.`);
  }
}
console.log("Staged ESM/CJS exports are available.");
