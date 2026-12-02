import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

const directory = await mkdtemp(join(tmpdir(), "morphing-scroll-nexus-types-"));
try {
  const modules = join(directory, "node_modules");
  await mkdir(modules);
  await symlink(resolve("publish"), join(modules, "morphing-scroll-nexus-dom"), "dir");
  await symlink(resolve("node_modules/nexus-dom"), join(modules, "nexus-dom"), "dir");

  const source = `import { MorphScroll, type MorphScrollProps } from "morphing-scroll-nexus-dom";
import type { LiveValue } from "nexus-dom";
const props: MorphScrollProps = { size: [200, 100], objects: { size: [200, 40] } };
void MorphScroll(props);
declare const items: LiveValue<readonly { id: number; title: string }[]>;
void MorphScroll({
  size: [200, 100],
  objects: { size: [200, 40] },
  items,
  renderItem: (item) => item.map((value) => value.title),
});
`;
  await writeFile(join(directory, "esm.mts"), source);
  await writeFile(join(directory, "cjs.cts"), source);

  const compiler = resolve("node_modules/typescript/bin/tsc");
  const result = spawnSync(process.execPath, [
    compiler,
    "--noEmit",
    "--strict",
    "--skipLibCheck",
    "--target", "ES2020",
    "--module", "NodeNext",
    "--moduleResolution", "NodeNext",
    join(directory, "esm.mts"),
    join(directory, "cjs.cts"),
  ], { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(result.stdout + result.stderr);
  }
  console.log("Staged ESM/CJS declarations resolve.");
} finally {
  await rm(directory, { recursive: true, force: true });
}
