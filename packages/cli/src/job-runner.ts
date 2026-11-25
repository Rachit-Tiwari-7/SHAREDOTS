import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import readline from "node:readline";
import type { ArtifactRef, JobSpecInput, TaskSpec } from "@sharedots/protocol";
import { Room, Sharedots } from "sharedots";
import { readConfig } from "./daemon-runner.js";

const DEFAULT_COORDINATOR = "https://sharedots.onrender.com";

const EMBEDDED_MONTE_CARLO_PY = `"""Sharedots Monte Carlo Pi Estimation Task"""
import argparse
import json
import os
import random
import sys
import time

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--trials", type=int, default=5000)
    parser.add_argument("--seed", type=int, default=1000)
    parser.add_argument("--partition", type=int, default=0)
    parser.add_argument("--partitions", type=int, default=1)
    args, _ = parser.parse_known_args()

    random.seed(args.seed + args.partition * 42)
    start = time.time()
    inside = 0
    for _ in range(args.trials):
        x = random.random()
        y = random.random()
        if x * x + y * y <= 1.0:
            inside += 1

    duration = time.time() - start
    pi_estimate = 4.0 * inside / max(1, args.trials)

    output = {
        "partition": args.partition,
        "partitions": args.partitions,
        "trials": args.trials,
        "seed": args.seed,
        "inside": inside,
        "pi_estimate": pi_estimate,
        "duration_sec": round(duration, 4),
        "worker_pid": os.getpid(),
    }

    output_path = os.environ.get("SHAREDOTS_OUTPUT_PATH")
    if output_path:
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(output, f, indent=2)

    print(json.dumps(output))

if __name__ == "__main__":
    main()
`;

const EMBEDDED_MATMUL_PY = `"""Sharedots Synthetic Block Matrix Multiplication Task"""
import argparse
import json
import os
import sys
import time

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--size", type=int, default=512)
    parser.add_argument("--partition", type=int, default=0)
    parser.add_argument("--partitions", type=int, default=4)
    args, _ = parser.parse_known_args()

    start = time.time()
    rows = max(1, args.size // args.partitions)
    # Simulate block computation
    checksum = sum((args.partition + 1) * (i + 1) for i in range(rows * 100))
    duration = time.time() - start

    output = {
        "partition": args.partition,
        "partitions": args.partitions,
        "size": args.size,
        "rows": rows,
        "checksum": checksum,
        "duration_sec": round(duration, 4),
        "worker_pid": os.getpid(),
    }

    output_path = os.environ.get("SHAREDOTS_OUTPUT_PATH")
    if output_path:
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(output, f, indent=2)

    print(json.dumps(output))

if __name__ == "__main__":
    main()
`;

export function promptUser(query: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((res) => {
    rl.question(query, (ans) => {
      rl.close();
      res(ans.trim());
    });
  });
}

export interface ScriptRunOptions {
  scriptPath: string;
  coordinator?: string;
  roomId?: string;
  token?: string;
  partitions?: number;
  args?: string[];
  cpu?: number;
  memory?: string;
  gpu?: boolean;
  timeout?: number;
  priority?: number;
}

export function buildScriptJobSpec(options: {
  scriptName: string;
  artifact: ArtifactRef;
  partitions?: number;
  args?: string[];
  cpu?: number;
  memory?: string;
  gpu?: boolean;
  timeout?: number;
  priority?: number;
}): JobSpecInput {
  const partitions = options.partitions && options.partitions > 0 ? options.partitions : 4;
  const scriptBase = basename(options.scriptName, options.scriptName.includes(".") ? options.scriptName.slice(options.scriptName.lastIndexOf(".")) : "");
  const extraArgs = options.args ?? [];

  const tasks: TaskSpec[] = [];
  for (let i = 0; i < partitions; i++) {
    tasks.push({
      index: i,
      name: `${scriptBase}-task-${i + 1}`,
      entrypoint: options.scriptName,
      args: [...extraArgs, "--partition", String(i), "--partitions", String(partitions)],
      env: {},
      inputs: [options.artifact],
      outputFilename: `output_task_${i}.json`,
      metadata: { partition: i, partitions },
    });
  }

  const isWasm = options.scriptName.endsWith(".wasm");

  return {
    specVersion: 1,
    name: `run-${scriptBase}`,
    runtime: isWasm ? "wasm" : "python",
    execution: {
      strategy: "task-parallel",
      workers: "auto",
      partitions,
    },
    resources: {
      cpu: options.cpu ?? 1,
      memory: options.memory ?? "512MB",
      gpu: options.gpu ? "required" : "optional",
    },
    timeoutSec: options.timeout ?? 300,
    retry: { maxAttempts: 2 },
    priority: options.priority ?? 60,
    sharedArtifacts: [options.artifact],
    tasks,
    aggregation: {
      type: "collect-json",
      outputFilename: "aggregated_output.json",
    },
  };
}

export function buildPresetMonteCarloSpec(options: {
  trials?: number;
  partitions?: number;
  artifact?: ArtifactRef;
}): JobSpecInput {
  const totalTrials = options.trials ?? 20000;
  const partitions = options.partitions ?? 4;
  const trialsPerTask = Math.floor(totalTrials / partitions);

  const tasks: TaskSpec[] = [];
  for (let i = 0; i < partitions; i++) {
    const taskTrials = i === partitions - 1 ? totalTrials - i * trialsPerTask : trialsPerTask;
    tasks.push({
      index: i,
      name: `monte-carlo-batch-${i + 1}`,
      entrypoint: "monte_carlo.py",
      args: ["--trials", String(taskTrials), "--seed", String(1000 + i * 42), "--partition", String(i), "--partitions", String(partitions)],
      env: {},
      inputs: options.artifact ? [options.artifact] : [],
      outputFilename: `trials_${i}.json`,
      metadata: { trials: taskTrials, batchIndex: i },
    });
  }

  return {
    specVersion: 1,
    name: `monte-carlo-sweep-${totalTrials}-trials`,
    runtime: "python",
    execution: {
      strategy: "task-parallel",
      workers: "auto",
      partitions,
    },
    resources: { cpu: 1, memory: "256MB", gpu: "none" },
    timeoutSec: 180,
    retry: { maxAttempts: 2 },
    priority: 50,
    sharedArtifacts: options.artifact ? [options.artifact] : [],
    tasks,
    aggregation: {
      type: "collect-json",
      outputFilename: "simulation_summary.json",
    },
  };
}

export function buildPresetMatrixMultSpec(options: {
  matrixSize?: number;
  partitions?: number;
  artifact?: ArtifactRef;
}): JobSpecInput {
  const size = options.matrixSize ?? 1024;
  const partitions = options.partitions ?? 4;
  const rowsPerPartition = Math.floor(size / partitions);

  const tasks: TaskSpec[] = [];
  for (let i = 0; i < partitions; i++) {
    const rowStart = i * rowsPerPartition;
    const rowEnd = i === partitions - 1 ? size : (i + 1) * rowsPerPartition;
    tasks.push({
      index: i,
      name: `matmul-block-${i + 1}`,
      entrypoint: "matrix_block.py",
      args: ["--size", String(size), "--row-start", String(rowStart), "--row-end", String(rowEnd), "--partition", String(i), "--partitions", String(partitions)],
      env: {},
      inputs: options.artifact ? [options.artifact] : [],
      outputFilename: `block_${i}.json`,
      metadata: { rowStart, rowEnd, size },
    });
  }

  return {
    specVersion: 1,
    name: `distributed-matmul-${size}x${size}`,
    runtime: "python",
    execution: {
      strategy: "task-parallel",
      workers: "auto",
      partitions,
    },
    resources: { cpu: 1, memory: "512MB", gpu: "optional" },
    timeoutSec: 300,
    retry: { maxAttempts: 2 },
    priority: 70,
    sharedArtifacts: options.artifact ? [options.artifact] : [],
    tasks,
    aggregation: {
      type: "collect-json",
      outputFilename: "matrix_result.json",
    },
  };
}

export function buildPresetWasmSpec(options: {
  fuelLimit?: number;
  partitions?: number;
  artifact?: ArtifactRef;
}): JobSpecInput {
  const partitions = options.partitions ?? 2;
  const fuel = options.fuelLimit ?? 1000000;

  const tasks: TaskSpec[] = [];
  for (let i = 0; i < partitions; i++) {
    tasks.push({
      index: i,
      name: `wasm-task-${i + 1}`,
      entrypoint: "compute.wasm",
      args: ["--fuel", String(fuel), "--partition", String(i), "--partitions", String(partitions)],
      env: {},
      inputs: options.artifact ? [options.artifact] : [],
      outputFilename: `wasm_out_${i}.bin`,
      metadata: { fuel, partition: i },
    });
  }

  return {
    specVersion: 1,
    name: `wasm-sandboxed-compute-${partitions}-tasks`,
    runtime: "wasm",
    execution: {
      strategy: "task-parallel",
      workers: "auto",
      partitions,
    },
    resources: { cpu: 1, memory: "256MB", gpu: "none" },
    timeoutSec: 120,
    retry: { maxAttempts: 2 },
    priority: 40,
    sharedArtifacts: options.artifact ? [options.artifact] : [],
    tasks,
    aggregation: {
      type: "none",
    },
  };
}

export async function resolveOrConnectRoom(options: {
  coordinator?: string;
  roomId?: string;
  token?: string;
}): Promise<{ client: Sharedots; room: Room; coordinator: string; roomId: string; token: string }> {
  const cfg = readConfig();
  const coordinator = (options.coordinator ?? process.env.SHAREDOTS_COORDINATOR ?? cfg?.coordinator ?? DEFAULT_COORDINATOR).replace(/\/$/, "");
  let roomId = options.roomId ?? process.env.SHAREDOTS_ROOM_ID ?? cfg?.roomId;
  let token = options.token ?? process.env.SHAREDOTS_TOKEN ?? (options.roomId && options.roomId !== cfg?.roomId ? undefined : cfg?.token);

  const client = new Sharedots({ coordinator, token });

  if (!roomId || !token) {
    process.stdout.write(`No active room configured. Creating ephemeral compute room on ${coordinator}... `);
    const created = await client.createRoom(`run-${Date.now().toString(36)}`);
    roomId = created.roomId;
    token = created.secret;
    console.log(`\x1b[32m✔ Created (${roomId})\x1b[0m`);
  }

  const room = await client.connect(roomId, token);
  return { client, room, coordinator, roomId, token };
}

export async function runScript(options: ScriptRunOptions): Promise<void> {
  const absPath = resolve(options.scriptPath);
  if (!existsSync(absPath)) {
    throw new Error(`Script file not found at ${absPath}`);
  }

  console.log(`\n\x1b[1m\x1b[36m⚡ SHAREDOTS SCRIPT RUNNER\x1b[0m\n`);
  console.log(`Script:       ${absPath}`);
  const partitions = options.partitions ?? 4;
  console.log(`Partitions:   ${partitions}`);

  const { room, coordinator, roomId } = await resolveOrConnectRoom({
    coordinator: options.coordinator,
    roomId: options.roomId,
    token: options.token,
  });

  console.log(`Coordinator:  ${coordinator}`);
  console.log(`Room ID:      ${roomId}`);

  // Upload script artifact
  const scriptName = basename(absPath);
  process.stdout.write(`Packaging script '${scriptName}' as input artifact... `);
  const artifact = await room.uploadArtifact(absPath, scriptName, { shared: true });
  console.log(`\x1b[32m✔ Uploaded (${artifact.artifactId}, ${artifact.sizeBytes} bytes)\x1b[0m`);

  // Build JobSpec
  const spec = buildScriptJobSpec({
    scriptName,
    artifact,
    partitions,
    args: options.args,
    cpu: options.cpu,
    memory: options.memory,
    gpu: options.gpu,
    timeout: options.timeout,
    priority: options.priority,
  });

  console.log(`Submitting distributed job '${spec.name}'...`);
  const job = await room.submit(spec);
  console.log(`\x1b[32m✔ Dispatched job ${job.jobId}\x1b[0m\n`);

  // Stream progress
  job.on("progress", (p) => {
    const percent = Math.min(100, Math.max(0, p.percent));
    const completed = p.completedTasks ?? 0;
    const total = p.totalTasks ?? partitions;
    const barLen = 24;
    const filled = Math.round((percent / 100) * barLen);
    const bar = "█".repeat(filled) + "░".repeat(Math.max(0, barLen - filled));
    process.stdout.write(`\r  [${bar}] ${percent}% (${completed}/${total} tasks finished)`);
  });

  const result = await job.result();
  console.log(`\n\n\x1b[32m✔ Job ${result.jobId} completed successfully! Status: ${result.status.toUpperCase()}\x1b[0m`);

  if (result.resultArtifactId) {
    console.log(`Result Artifact ID: ${result.resultArtifactId}`);
    try {
      const outBuffer = await room.downloadArtifact(result.resultArtifactId);
      console.log(`\n\x1b[1m--- Aggregated Task Output ---\x1b[0m`);
      console.log(outBuffer.toString("utf8"));
    } catch {
      // Artifact preview unavailable
    }
  }
}

export async function runInteractiveJobRunner(options: {
  coordinator?: string;
  roomId?: string;
  token?: string;
  preset?: string;
  partitions?: number;
}): Promise<void> {
  console.log(`\n\x1b[1m\x1b[36m⚡ SHAREDOTS INTERACTIVE JOB RUNNER STUDIO\x1b[0m\n`);

  let presetChoice = options.preset;
  if (!presetChoice) {
    if (process.stdin.isTTY) {
      console.log(`Select a compute workload preset:`);
      console.log(`  [1] Monte Carlo Pi (Distributed stochastic sweep)`);
      console.log(`  [2] Matrix Multiplication (Distributed block matrix mult)`);
      console.log(`  [3] Custom Python (Execute custom Python script)`);
      console.log(`  [4] WASM (WebAssembly compute execution)\n`);
      presetChoice = await promptUser(`Select preset [1-4] (default 1): `);
    } else {
      presetChoice = "1";
    }
  }

  let partitions = options.partitions;
  if (!partitions) {
    if (process.stdin.isTTY) {
      const pAns = await promptUser(`Partitions count [1-16] (default 4): `);
      partitions = parseInt(pAns, 10) || 4;
    } else {
      partitions = 4;
    }
  }

  const { room, coordinator, roomId } = await resolveOrConnectRoom({
    coordinator: options.coordinator,
    roomId: options.roomId,
    token: options.token,
  });

  console.log(`\nCoordinator: ${coordinator}`);
  console.log(`Room ID:     ${roomId}`);
  console.log(`Partitions:  ${partitions}\n`);

  let spec: JobSpecInput;

  if (presetChoice === "2") {
    // Matrix Multiplication
    let size = 1024;
    if (process.stdin.isTTY) {
      const sAns = await promptUser(`Matrix dimension N (default 1024): `);
      size = parseInt(sAns, 10) || 1024;
    }
    const matmulPath = existsSync(resolve("matrix_block.py"))
      ? resolve("matrix_block.py")
      : join(os.tmpdir(), "sharedots_matrix_block.py");
    if (!existsSync(matmulPath)) {
      writeFileSync(matmulPath, EMBEDDED_MATMUL_PY, "utf8");
    }
    const artifact = await room.uploadArtifact(matmulPath, "matrix_block.py", { shared: true });
    spec = buildPresetMatrixMultSpec({ matrixSize: size, partitions, artifact });
  } else if (presetChoice === "3") {
    // Custom Python
    let scriptPath = "monte_carlo.py";
    if (process.stdin.isTTY) {
      const sAns = await promptUser(`Script file path (default monte_carlo.py): `);
      if (sAns) scriptPath = sAns;
    }
    const resolvedScript = resolve(scriptPath);
    if (!existsSync(resolvedScript)) {
      writeFileSync(resolvedScript, EMBEDDED_MONTE_CARLO_PY, "utf8");
      console.log(`Created sample script at ${resolvedScript}`);
    }
    const artifact = await room.uploadArtifact(resolvedScript, basename(resolvedScript), { shared: true });
    spec = buildScriptJobSpec({
      scriptName: basename(resolvedScript),
      artifact,
      partitions,
    });
  } else if (presetChoice === "4") {
    // WASM
    let fuel = 1000000;
    if (process.stdin.isTTY) {
      const fAns = await promptUser(`Fuel limit per task (default 1000000): `);
      fuel = parseInt(fAns, 10) || 1000000;
    }
    const wasmPath = existsSync(resolve("compute.wasm")) ? resolve("compute.wasm") : undefined;
    let artifact: ArtifactRef | undefined;
    if (wasmPath) {
      artifact = await room.uploadArtifact(wasmPath, "compute.wasm", { shared: true });
    }
    spec = buildPresetWasmSpec({ fuelLimit: fuel, partitions, artifact });
  } else {
    // Monte Carlo Pi (Default)
    let trials = 20000;
    if (process.stdin.isTTY) {
      const tAns = await promptUser(`Total simulation trials (default 20000): `);
      trials = parseInt(tAns, 10) || 20000;
    }
    const mcPath = existsSync(resolve("monte_carlo.py"))
      ? resolve("monte_carlo.py")
      : join(os.tmpdir(), "sharedots_monte_carlo.py");
    if (!existsSync(mcPath)) {
      writeFileSync(mcPath, EMBEDDED_MONTE_CARLO_PY, "utf8");
    }
    const artifact = await room.uploadArtifact(mcPath, "monte_carlo.py", { shared: true });
    spec = buildPresetMonteCarloSpec({ trials, partitions, artifact });
  }

  console.log(`Submitting preset job '${spec.name}'...`);
  const job = await room.submit(spec);
  console.log(`\x1b[32m✔ Dispatched job ${job.jobId}\x1b[0m\n`);

  job.on("progress", (p) => {
    const percent = Math.min(100, Math.max(0, p.percent));
    const completed = p.completedTasks ?? 0;
    const total = p.totalTasks ?? partitions;
    const barLen = 24;
    const filled = Math.round((percent / 100) * barLen);
    const bar = "█".repeat(filled) + "░".repeat(Math.max(0, barLen - filled));
    process.stdout.write(`\r  [${bar}] ${percent}% (${completed}/${total} tasks finished)`);
  });

  const result = await job.result();
  console.log(`\n\n\x1b[32m✔ Job ${result.jobId} completed successfully! Status: ${result.status.toUpperCase()}\x1b[0m`);

  if (result.resultArtifactId) {
    console.log(`Result Artifact ID: ${result.resultArtifactId}`);
    try {
      const outBuffer = await room.downloadArtifact(result.resultArtifactId);
      console.log(`\n\x1b[1m--- Simulation Results ---\x1b[0m`);
      console.log(outBuffer.toString("utf8"));
    } catch {
      // preview unavailable
    }
  }
}

export function constructDashboardUrl(options: {
  coordinator?: string;
  roomId?: string;
  token?: string;
  port?: string;
  hosted?: boolean;
}): { localUrl: string; hostedUrl: string; effectiveUrl: string } {
  const cfg = readConfig();
  const coordinator = (options.coordinator ?? process.env.SHAREDOTS_COORDINATOR ?? cfg?.coordinator ?? DEFAULT_COORDINATOR).replace(/\/$/, "");
  const roomId = options.roomId ?? process.env.SHAREDOTS_ROOM_ID ?? cfg?.roomId ?? "default-room";
  const token = options.token ?? process.env.SHAREDOTS_TOKEN ?? (options.roomId && options.roomId !== cfg?.roomId ? undefined : cfg?.token) ?? "sec_default";
  const port = options.port ?? "3000";

  const qs = new URLSearchParams({
    room: roomId,
    token,
    coordinator,
  }).toString();

  const dashboardHost = (process.env.SHAREDOTS_DASHBOARD_URL || "https://sharedots.vercel.app").replace(/\/$/, "");
  const localUrl = `http://localhost:${port}/dashboard?${qs}`;
  const hostedUrl = `${dashboardHost}/dashboard?${qs}`;
  const effectiveUrl = options.hosted ? hostedUrl : localUrl;

  return { localUrl, hostedUrl, effectiveUrl };
}

export async function openDashboardBridge(options: {
  coordinator?: string;
  roomId?: string;
  token?: string;
  port?: string;
  hosted?: boolean;
  openBrowser?: boolean;
}): Promise<string> {
  const cfg = readConfig();
  const coordinator = (options.coordinator ?? process.env.SHAREDOTS_COORDINATOR ?? cfg?.coordinator ?? DEFAULT_COORDINATOR).replace(/\/$/, "");
  const roomId = options.roomId ?? process.env.SHAREDOTS_ROOM_ID ?? cfg?.roomId ?? "default-room";
  const token = options.token ?? process.env.SHAREDOTS_TOKEN ?? (options.roomId && options.roomId !== cfg?.roomId ? undefined : cfg?.token) ?? "sec_default";
  const port = options.port ?? "3000";

  const { localUrl, hostedUrl } = constructDashboardUrl({
    coordinator,
    roomId,
    token,
    port,
    hosted: options.hosted,
  });

  let isLocalRunning = false;
  try {
    const res = await fetch(`http://localhost:${port}`, { signal: AbortSignal.timeout(1000) });
    if (res.ok || res.status < 500) {
      isLocalRunning = true;
    }
  } catch {
    isLocalRunning = false;
  }

  const targetUrl = isLocalRunning ? localUrl : hostedUrl;

  console.log(`\n\x1b[1m\x1b[36m⚡ SHAREDOTS WEB DASHBOARD CONTROL BRIDGE\x1b[0m\n`);
  console.log(`  Room ID:     ${roomId}`);
  console.log(`  Token:       ${token}`);
  console.log(`  Coordinator: ${coordinator}`);
  console.log(`  Target URL:  ${targetUrl}\n`);

  if (!isLocalRunning) {
    if (options.hosted) {
      console.log(`\x1b[32m✔ Connecting to hosted cloud dashboard directly.\x1b[0m\n`);
    } else {
      console.log(`\x1b[33mNotice: Local dashboard is not running on port ${port}.\x1b[0m`);
      console.log(`\x1b[32m✔ Automatically routing browser to hosted cloud dashboard.\x1b[0m`);
      console.log(`To run the dashboard locally instead: \x1b[36mpnpm dashboard:dev\x1b[0m\n`);
    }
  }

  if (options.openBrowser !== false) {
    console.log(`Opening browser...`);
    try {
      if (process.platform === "win32") {
        const winUrl = targetUrl.replace(/&/g, "^&");
        spawnSync("cmd.exe", ["/c", "start", "", winUrl], { stdio: "ignore" });
      } else if (process.platform === "darwin") {
        spawnSync("open", [targetUrl], { stdio: "ignore" });
      } else {
        spawnSync("xdg-open", [targetUrl], { stdio: "ignore" });
      }
      console.log(`\x1b[32m✔ Browser opened to dashboard.\x1b[0m\n`);
    } catch (err) {
      console.log(`Could not open browser automatically (${err instanceof Error ? err.message : String(err)}).`);
    }
  }

  return targetUrl;
}
