import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts", "src/node-worker.ts"],
  format: ["esm"],
  target: "node20",
  clean: true,
  bundle: true,
  dts: false,
  splitting: false,
  sourcemap: false,
  minify: false,
  shims: true,
  external: ["qrcode-terminal", "ws"],
  noExternal: [
    "@sharedots/presets",
    "@sharedots/protocol",
    "@sharedots/tui",
    "sharedots",
    "chalk",
    "ink",
    "ink-text-input",
    "ink-select-input",
    "ink-spinner",
    "react",
    "msgpackr",
    "zod",
  ],
  banner: {
    js: `import { createRequire as __createRequire } from 'node:module';
const require = __createRequire(import.meta.url);
`,
  },
  esbuildPlugins: [
    {
      name: "stub-react-devtools",
      setup(build) {
        build.onResolve({ filter: /^react-devtools-core$/ }, () => {
          return { path: "react-devtools-core", namespace: "empty-stub" };
        });
        build.onLoad({ filter: /.*/, namespace: "empty-stub" }, () => {
          return { contents: "export default undefined;", loader: "js" };
        });
      },
    },
  ],
});
