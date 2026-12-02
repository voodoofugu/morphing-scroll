import resolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import typescript from "@rollup/plugin-typescript";
import terser from "@rollup/plugin-terser";

const external = (id) => id === "nexus-dom" || id.startsWith("nexus-dom/");
const plugins = [
  resolve({ extensions: [".mjs", ".js", ".json", ".ts", ".tsx"] }),
  commonjs(),
  typescript({ tsconfig: "./tsconfig.bundle.json", filterRoot: false }),
  terser({
    ecma: 2020,
    format: { comments: false },
  }),
];

export default [
  {
    input: "./src/index.ts",
    output: { file: "./dist/esm/index.js", format: "esm", generatedCode: "es2015" },
    external,
    plugins,
  },
  {
    input: "./src/index.ts",
    output: { file: "./dist/cjs/index.js", format: "cjs", exports: "named", generatedCode: "es2015" },
    external,
    plugins,
  },
];
