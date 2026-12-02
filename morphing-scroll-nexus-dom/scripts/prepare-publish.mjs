import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";

const source = JSON.parse(await readFile("package.json", "utf8"));
const manifest = {
  name: source.name,
  version: source.version,
  description: source.description,
  license: source.license,
  repository: {
    type: "git",
    url: "git+https://github.com/voodoofugu/morphing-scroll.git",
    directory: "morphing-scroll-nexus-dom",
  },
  type: source.type,
  sideEffects: source.sideEffects,
  engines: source.engines,
  main: source.main,
  module: source.module,
  types: source.types,
  exports: source.exports,
  peerDependencies: source.peerDependencies,
  files: ["dist", "README.md", "CHANGELOG.md", "MIGRATION.md", "PARITY.md", "LICENSE"],
};

await rm("publish", { recursive: true, force: true });
await mkdir("publish");
await cp("dist", "publish/dist", { recursive: true });
await cp("README.md", "publish/README.md");
await cp("CHANGELOG.md", "publish/CHANGELOG.md");
await cp("MIGRATION.md", "publish/MIGRATION.md");
await cp("PARITY.md", "publish/PARITY.md");
await cp("../LICENSE", "publish/LICENSE");
await writeFile("publish/package.json", JSON.stringify(manifest, null, 2) + "\n");
