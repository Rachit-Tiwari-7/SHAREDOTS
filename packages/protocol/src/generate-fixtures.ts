import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { computeRequestSignature, encodeEnvelope, signTaskManifest } from "./codec.js";
import { createEnvelope } from "./messages.js";
import type { TaskManifest } from "./types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixturesDir = resolve(__dirname, "../fixtures");
mkdirSync(fixturesDir, { recursive: true });

const GOLDEN_TS = 1730000000000;
const GOLDEN_SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

const registerEnv = createEnvelope(
  "worker.register",
  "worker-golden-01",
  {
    roomId: "room-golden-01",
    daemonVersion: "0.1.0",
    capabilities: {
      workerId: "worker-golden-01",
      hostname: "compute-node-a",
      operatingSystem: "linux",
      architecture: "x86_64",
      cpu: {
        model: "AMD Ryzen 9 7950X",
        cores: 16,
        utilization: 12.5,
      },
      memory: {
        total: 34359738368,
        available: 25769803776,
        utilization: 25.0,
      },
      gpus: [
        {
          vendor: "NVIDIA",
          model: "RTX 4090",
          memoryTotal: 25769803776,
          memoryAvailable: 24000000000,
          utilization: 4.0,
          supportedBackends: ["cuda"],
        },
      ],
      supportedRuntimes: ["python"],
      status: "online",
      limits: {
        cpuLimitPercent: 75,
        memoryLimitBytes: 17179869184,
        gpuEnabled: true,
      },
    },
  },
  { id: "msg-reg-001", ts: GOLDEN_TS },
);

const heartbeatEnv = createEnvelope(
  "worker.heartbeat",
  "worker-golden-01",
  {
    workerId: "worker-golden-01",
    roomId: "room-golden-01",
    status: "busy",
    cpuUtilization: 48.25,
    memoryAvailable: 20000000000,
    memoryUtilization: 41.8,
    gpuUtilizations: [35.0],
    activeTaskIds: ["task-001"],
  },
  { id: "msg-hb-001", ts: GOLDEN_TS + 5000 },
);

const manifest: TaskManifest = {
  jobId: "job-golden-01",
  taskId: "task-golden-01",
  roomId: "room-golden-01",
  attempt: 1,
  runtime: "python",
  entrypoint: "matrix_block.py",
  args: ["--block", "0"],
  env: { SHAREDOTS_MODE: "matmul" },
  inputs: [
    {
      artifactId: "art-b",
      filename: "B.npy",
      sha256: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      sizeBytes: 16777344,
      shared: true,
    },
    {
      artifactId: "art-a0",
      filename: "A_block.npy",
      sha256: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
      sizeBytes: 4194432,
      shared: false,
    },
  ],
  outputFilename: "C_block.npy",
  timeoutSec: 300,
  resources: {
    cpu: 2,
    memoryBytes: 2147483648,
    gpu: "optional",
  },
  metadata: { rowStart: 0, rowEnd: 512 },
};

const manifestSig = signTaskManifest(GOLDEN_SECRET, manifest);

const taskAssignEnv = createEnvelope(
  "task.assign",
  "coordinator",
  {
    manifest,
    signature: manifestSig,
  },
  { id: "msg-assign-001", ts: GOLDEN_TS + 10000 },
);

const taskCompletedEnv = createEnvelope(
  "task.completed",
  "worker-golden-01",
  {
    jobId: "job-golden-01",
    taskId: "task-golden-01",
    workerId: "worker-golden-01",
    attempt: 1,
    durationMs: 421,
    downloadMs: 55,
    computeMs: 310,
    uploadMs: 56,
    exitCode: 0,
    output: {
      artifactId: "art-c0",
      filename: "C_block.npy",
      sha256: "cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc",
      sizeBytes: 4194432,
      shared: false,
    },
  },
  { id: "msg-comp-001", ts: GOLDEN_TS + 10500 },
);

const ackEnv = createEnvelope(
  "ack",
  "coordinator",
  {
    refId: "msg-reg-001",
    ok: true,
    message: "registered",
  },
  { id: "msg-ack-001", ts: GOLDEN_TS + 100 },
);

const errorEnv = createEnvelope(
  "error",
  "coordinator",
  {
    code: "NOT_IMPLEMENTED",
    message: "wasm runtime is not implemented yet",
    refId: "msg-submit-001",
  },
  { id: "msg-err-001", ts: GOLDEN_TS + 200 },
);

const fixtures = [
  { name: "envelope-register", envelope: registerEnv },
  { name: "envelope-heartbeat", envelope: heartbeatEnv },
  { name: "envelope-task-assign", envelope: taskAssignEnv },
  { name: "envelope-task-completed", envelope: taskCompletedEnv },
  { name: "envelope-ack", envelope: ackEnv },
  { name: "envelope-error", envelope: errorEnv },
];

for (const item of fixtures) {
  const bytes = encodeEnvelope(item.envelope);
  writeFileSync(resolve(fixturesDir, `${item.name}.msgpack`), bytes);
  writeFileSync(
    resolve(fixturesDir, `${item.name}.json`),
    `${JSON.stringify(item.envelope, null, 2)}\n`,
    "utf8",
  );
}

const cryptoVectors = {
  secret: GOLDEN_SECRET,
  requestAuth: {
    method: "GET",
    path: "/ws",
    timestampSec: 1730000000,
    roomId: "room-golden-01",
    signature: computeRequestSignature(
      GOLDEN_SECRET,
      "GET",
      "/ws",
      1730000000,
      "room-golden-01",
    ),
  },
  manifestAuth: {
    manifest,
    signature: manifestSig,
  },
};

writeFileSync(
  resolve(fixturesDir, "crypto-vectors.json"),
  `${JSON.stringify(cryptoVectors, null, 2)}\n`,
  "utf8",
);

console.log(`Generated ${fixtures.length} MessagePack golden fixtures and crypto-vectors.json in ${fixturesDir}`);
