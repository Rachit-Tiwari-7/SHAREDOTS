#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const matmulRunner = resolve(__dirname, "../../examples/matrix-multiplication/run.mjs");

const res = spawnSync(process.execPath, [matmulRunner, ...process.argv.slice(2)], {
  stdio: "inherit",
});
process.exit(res.status ?? 0);
