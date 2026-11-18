import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Sharedots } from "../../packages/sdk/dist/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const out = {
    coordinator: process.env.SHAREDOTS_COORDINATOR ?? "http://127.0.0.1:4000",
    roomId: process.env.SHAREDOTS_ROOM_ID ?? "",
    token: process.env.SHAREDOTS_TOKEN ?? "",
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--coordinator") out.coordinator = argv[++i];
    else if (a === "--room") out.roomId = argv[++i];
    else if (a === "--token") out.token = argv[++i];
  }
  return out;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.roomId || !opts.token) {
    throw new Error("Usage: node run.mjs --coordinator URL --room ID --token SECRET");
  }

  const client = new Sharedots({ coordinator: opts.coordinator, token: opts.token });
  const room = await client.connect(opts.roomId);

  const watPath = resolve(__dirname, "sandbox_demo.wat");
  const modRef = await room.uploadArtifact(watPath, "sandbox_demo.wat", { shared: true });

  const job = await room.submit({
    name: "wasm-sandbox-compute",
    runtime: "wasm",
    execution: { strategy: "remote", workers: 1 },
    resources: { cpu: 1, memory: "128MB", gpu: "none" },
    timeoutSec: 30,
    retry: { maxAttempts: 2 },
    sharedArtifacts: [modRef],
    entrypoint: "sandbox_demo.wat",
  });

  console.log(`[wasm] Submitted sandboxed WASM job ${job.jobId}`);
  const result = await job.result({ pollIntervalMs: 150, timeoutMs: 30_000 });
  const logs = await job.logs();

  const verifiedLine = logs.find((l) => l.line.includes("sum_squares(1..100) verified = 338350"));
  if (!verifiedLine) {
    throw new Error(
      `Expected Wasmtime stdout verification log, got logs: ${JSON.stringify(logs.map((l) => l.line))}`,
    );
  }

  console.log(
    `[wasm] SUCCESS! Sandboxed Wasmtime job ${job.jobId} completed in ${result.durationMs}ms with verified output: "${verifiedLine.line}"`,
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.stack : String(err));
  process.exit(1);
});
