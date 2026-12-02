import { cp, mkdir, readdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

const declarations = "dist/types/morphing-scroll-nexus-dom/src";
const files = (await readdir(declarations)).filter((file) => file.endsWith(".d.ts"));

for (const format of ["esm", "cjs"]) {
  const directory = join("dist", format);
  await mkdir(directory, { recursive: true });
  for (const file of files) {
    await cp(join(declarations, file), join(directory, file));
  }
  await writeFile(
    join(directory, "package.json"),
    JSON.stringify({ type: format === "esm" ? "module" : "commonjs" }) + "\n",
  );
}

await rm("dist/types", { recursive: true, force: true });
