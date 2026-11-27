import { spawn } from "node:child_process";
import process from "node:process";

const SUITES = [
  {
    name: "ts",
    label: "TypeScript (Vitest)",
    command: process.platform === "win32" ? "pnpm.cmd" : "pnpm",
    args: ["test"],
  },
  {
    name: "py",
    label: "Python (pytest)",
    command: process.platform === "win32" ? "pnpm.cmd" : "pnpm",
    args: ["test:python"],
  },
  {
    name: "rs",
    label: "Rust (cargo test)",
    command: "cargo",
    args: ["test", "--manifest-path", "Cargo.toml"],
    env: {
      CARGO_BUILD_JOBS: process.env.CARGO_BUILD_JOBS || "2",
    },
  },
];

function runSuite(suite) {
  return new Promise((resolve) => {
    const start = Date.now();
    const child = spawn(suite.command, suite.args, {
      stdio: ["ignore", "pipe", "pipe"],
      shell: process.platform === "win32" && suite.command.endsWith(".cmd"),
      env: {
        ...process.env,
        ...(suite.env || {}),
      },
    });

    const prefixLines = (chunk, target) => {
      const text = chunk.toString("utf8");
      for (const line of text.split(/\r?\n/)) {
        if (line.length > 0) {
          target.write(`[${suite.name}] ${line}\n`);
        }
      }
    };

    child.stdout.on("data", (chunk) => prefixLines(chunk, process.stdout));
    child.stderr.on("data", (chunk) => prefixLines(chunk, process.stderr));

    child.on("close", (code, signal) => {
      const durationMs = Date.now() - start;
      resolve({
        ...suite,
        code: code ?? (signal ? 1 : 0),
        durationMs,
      });
    });

    child.on("error", (err) => {
      process.stderr.write(`[${suite.name}] Failed to start: ${err.message}\n`);
      resolve({
        ...suite,
        code: 1,
        durationMs: Date.now() - start,
      });
    });
  });
}

const totalStart = Date.now();
console.log(
  `Running ${SUITES.length} test suites in parallel: ${SUITES.map((s) => s.label).join(", ")}...`,
);

const results = await Promise.all(SUITES.map(runSuite));
const totalSec = ((Date.now() - totalStart) / 1000).toFixed(2);

console.log("\n=== Parallel Test Summary ===");
for (const r of results) {
  const status = r.code === 0 ? "PASS" : `FAIL (exit ${r.code})`;
  console.log(`- ${r.label}: ${status} in ${(r.durationMs / 1000).toFixed(2)}s`);
}
console.log(`Total wall-clock time: ${totalSec}s`);

const failed = results.some((r) => r.code !== 0);
process.exit(failed ? 1 : 0);
