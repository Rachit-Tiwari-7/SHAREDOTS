import { existsSync, writeFileSync } from "node:fs";
import { basename, resolve } from "node:path";
import {
  MONTE_CARLO_SCRIPT,
  buildPresetMatrixMultSpec,
  buildPresetMlTrainSpec,
  buildPresetMonteCarloSpec,
  buildPresetStressTestSpec,
  buildPresetWasmSpec,
  buildScriptJobSpec,
  ensurePresetScriptFile,
} from "@sharedots/presets";
import type { ArtifactRef, JobSpecInput } from "@sharedots/protocol";
import { promptUser, renderProgressBar, resolveOrConnectRoom } from "./submit.js";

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
      console.log(`  [4] WASM (WebAssembly compute execution)`);
      console.log(`  [5] All-Core CPU + GPU Stress Test (Max utilization benchmark)`);
      console.log(`  [6] Distributed ML Training (PyTorch with NumPy fallback)\n`);
      presetChoice = await promptUser(`Select preset [1-6] (default 1): `);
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
    let size = 1024;
    if (process.stdin.isTTY) {
      const sAns = await promptUser(`Matrix dimension N (default 1024): `);
      size = parseInt(sAns, 10) || 1024;
    }
    const matmulPath = ensurePresetScriptFile("matrix_block.py");
    const artifact = await room.uploadArtifact(matmulPath, "matrix_block.py", { shared: true });
    spec = buildPresetMatrixMultSpec({ matrixSize: size, partitions, artifact });
  } else if (presetChoice === "3") {
    let scriptPath = "monte_carlo.py";
    if (process.stdin.isTTY) {
      const sAns = await promptUser(`Script file path (default monte_carlo.py): `);
      if (sAns) scriptPath = sAns;
    }
    const resolvedScript = resolve(scriptPath);
    if (!existsSync(resolvedScript)) {
      writeFileSync(resolvedScript, MONTE_CARLO_SCRIPT, "utf8");
      console.log(`Created sample script at ${resolvedScript}`);
    }
    const artifact = await room.uploadArtifact(resolvedScript, basename(resolvedScript), {
      shared: true,
    });
    spec = buildScriptJobSpec({
      scriptName: basename(resolvedScript),
      artifact,
      partitions,
    });
  } else if (presetChoice === "4") {
    let fuel = 1_000_000;
    if (process.stdin.isTTY) {
      const fAns = await promptUser(`Fuel limit per task (default 1000000): `);
      fuel = parseInt(fAns, 10) || 1_000_000;
    }
    const wasmPath = existsSync(resolve("compute.wasm")) ? resolve("compute.wasm") : undefined;
    let artifact: ArtifactRef | undefined;
    if (wasmPath) {
      artifact = await room.uploadArtifact(wasmPath, "compute.wasm", { shared: true });
    }
    spec = buildPresetWasmSpec({ fuelLimit: fuel, partitions, artifact });
  } else if (presetChoice === "5") {
    let durationSec = 30;
    if (process.stdin.isTTY) {
      const dAns = await promptUser(`Stress duration in seconds (default 30): `);
      durationSec = parseInt(dAns, 10) || 30;
    }
    const stressPath = ensurePresetScriptFile("stress_test.py");
    const artifact = await room.uploadArtifact(stressPath, "stress_test.py", { shared: true });
    spec = buildPresetStressTestSpec({ durationSec, partitions, artifact });
  } else if (presetChoice === "6") {
    let epochs = 15;
    if (process.stdin.isTTY) {
      const eAns = await promptUser(`Training epochs (default 15): `);
      epochs = parseInt(eAns, 10) || 15;
    }
    const mlPath = ensurePresetScriptFile("ml_train.py");
    const artifact = await room.uploadArtifact(mlPath, "ml_train.py", { shared: true });
    spec = buildPresetMlTrainSpec({ epochs, partitions, artifact });
  } else {
    let trials = 20000;
    if (process.stdin.isTTY) {
      const tAns = await promptUser(`Total simulation trials (default 20000): `);
      trials = parseInt(tAns, 10) || 20000;
    }
    const mcPath = ensurePresetScriptFile("monte_carlo.py");
    const artifact = await room.uploadArtifact(mcPath, "monte_carlo.py", { shared: true });
    spec = buildPresetMonteCarloSpec({ trials, partitions, artifact });
  }

  console.log(`Submitting preset job '${spec.name}'...`);
  const job = await room.submit(spec);
  console.log(`\x1b[32m✔ Dispatched job ${job.jobId}\x1b[0m\n`);

  job.on("progress", (p) => {
    renderProgressBar(p.percent, p.completedTasks ?? 0, p.totalTasks ?? partitions);
  });

  const result = await job.result();
  console.log(
    `\n\n\x1b[32m✔ Job ${result.jobId} completed successfully! Status: ${result.status.toUpperCase()}\x1b[0m`,
  );

  if (result.resultArtifactId) {
    console.log(`Result Artifact ID: ${result.resultArtifactId}`);
    try {
      const outBuffer = await room.downloadArtifact(result.resultArtifactId);
      const rawText = outBuffer.toString("utf8");
      if (rawText.includes("PyTorch not installed") || rawText.includes("reverted to NumPy fallback")) {
        console.log(`\n\x1b[33m[Notice] PyTorch not installed on worker — reverted to NumPy fallback.\x1b[0m`);
      }
      console.log(`\n\x1b[1m--- Simulation Results ---\x1b[0m`);
      console.log(rawText);
    } catch {
      // preview unavailable
    }
  }
}
