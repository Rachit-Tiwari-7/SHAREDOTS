import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Sharedots } from "../../packages/sdk/dist/index.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "../..");

function findPython() {
  const candidates = [
    ...(process.env.SHAREDOTS_PYTHON ? [[process.env.SHAREDOTS_PYTHON, []]] : []),
    ["python3", []],
    ["python", []],
    ...(process.platform === "win32" ? [["py", ["-3"]]] : []),
  ];
  for (const [bin, prefix] of candidates) {
    const res = spawnSync(bin, [...prefix, "-c", "import sys, numpy; print(sys.executable)"], {
      encoding: "utf8",
    });
    if (res.status === 0 && res.stdout.trim()) {
      return res.stdout.trim();
    }
  }
  throw new Error("Python 3 with numpy is required to run matrix-multiplication");
}

function parseArgs(argv) {
  const out = {
    coordinator: process.env.SHAREDOTS_COORDINATOR ?? "http://127.0.0.1:4000",
    roomId: process.env.SHAREDOTS_ROOM_ID ?? "",
    token: process.env.SHAREDOTS_TOKEN ?? "",
    size: 2048,
    partitions: 0,
    benchOutDir: resolve(repoRoot, "scripts/bench/results"),
    requireMultiWorker: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--coordinator") out.coordinator = argv[++i];
    else if (a === "--room") out.roomId = argv[++i];
    else if (a === "--token") out.token = argv[++i];
    else if (a === "--size") out.size = Number.parseInt(argv[++i], 10);
    else if (a === "--partitions") out.partitions = Number.parseInt(argv[++i], 10);
    else if (a === "--bench-dir") out.benchOutDir = resolve(argv[++i]);
    else if (a === "--require-multi-worker") out.requireMultiWorker = true;
  }
  return out;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.roomId || !opts.token) {
    throw new Error("Provide --room <ROOM_ID> and --token <ROOM_SECRET> (or env vars)");
  }

  const pythonBin = findPython();
  const client = new Sharedots({ coordinator: opts.coordinator, token: opts.token });
  const room = await client.connect(opts.roomId);

  const workers = (await room.listWorkers()).filter((w) => w.status !== "offline");
  if (workers.length === 0) {
    throw new Error(`No online workers found in room ${opts.roomId}`);
  }
  const partitions = opts.partitions > 0 ? opts.partitions : Math.max(4, workers.length * 2);

  console.log(
    `[matmul] Preparing ${opts.size}x${opts.size} float32 matrices across ${partitions} row blocks (${workers.length} online workers)...`,
  );

  const workDir = mkdtempSync(join(tmpdir(), "sharedots-matmul-"));
  try {
    const prepScript = resolve(__dirname, "prepare_and_verify.py");
    const genRes = spawnSync(
      pythonBin,
      [
        prepScript,
        "generate",
        "--size",
        String(opts.size),
        "--partitions",
        String(partitions),
        "--out-dir",
        workDir,
      ],
      { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 },
    );
    if (genRes.status !== 0) {
      throw new Error(`Matrix generation failed: ${genRes.stderr || genRes.stdout}`);
    }
    const plan = JSON.parse(genRes.stdout.trim());
    console.log(
      `[matmul] Local single-process NumPy baseline: ${plan.singleMachineMs.toFixed(2)} ms`,
    );

    const distStart = performance.now();

    // Upload matrix_block.py and B.npy ONCE as shared content-addressed artifacts
    const blockScriptPath = resolve(repoRoot, "engines/python/scripts/matrix_block.py");
    const scriptArtifact = await room.uploadArtifact(blockScriptPath, "matrix_block.py", {
      shared: true,
    });
    const bArtifact = await room.uploadArtifact(plan.bPath, "B.npy", { shared: true });

    // Upload each row block A_i as a per-task artifact
    const tasks = [];
    for (const block of plan.blocks) {
      const aArtifact = await room.uploadArtifact(block.path, "A_block.npy", { shared: false });
      tasks.push({
        index: block.index,
        name: `matmul-rows-${block.rowStart}-${block.rowEnd}`,
        entrypoint: "matrix_block.py",
        args: [],
        env: {},
        inputs: [aArtifact],
        outputFilename: `C_block_${block.index}.npy`,
        metadata: {
          rowStart: block.rowStart,
          rowEnd: block.rowEnd,
          rows: block.rows,
        },
      });
    }

    const job = await room.submit({
      name: `matrix-multiplication-${opts.size}x${opts.size}`,
      runtime: "python",
      execution: {
        strategy: "task-parallel",
        workers: "auto",
        partitions,
      },
      resources: {
        cpu: 2,
        memory: "1GB",
        gpu: "optional",
      },
      timeoutSec: 300,
      retry: { maxAttempts: 3 },
      sharedArtifacts: [scriptArtifact, bArtifact],
      tasks,
      aggregation: {
        type: "concat-npy-rows",
        outputFilename: "C_result.npy",
      },
    });

    console.log(`[matmul] Submitted job ${job.jobId} (${tasks.length} tasks)`);
    job.on("progress", (p) => {
      console.log(
        `[matmul] Progress: ${p.percent}% (${p.completedTasks ?? 0}/${p.totalTasks ?? tasks.length})`,
      );
    });

    const result = await job.result({ pollIntervalMs: 200, timeoutMs: 300_000 });
    const distWallClockMs = performance.now() - distStart;

    if (!result.resultArtifactId) {
      throw new Error("Job completed without aggregated resultArtifactId");
    }

    const resultBuf = await room.downloadArtifact(result.resultArtifactId);
    const distResultPath = join(workDir, "C_dist.npy");
    writeFileSync(distResultPath, resultBuf);

    // Verify numerical accuracy against local NumPy reference using np.allclose
    const verRes = spawnSync(
      pythonBin,
      [prepScript, "verify", "--ref", plan.refPath, "--dist", distResultPath],
      { encoding: "utf8" },
    );
    if (verRes.status !== 0) {
      throw new Error(`Numerical accuracy verification FAILED: ${verRes.stdout} ${verRes.stderr}`);
    }
    const verification = JSON.parse(verRes.stdout.trim());
    console.log(
      `[matmul] Verified np.allclose=OK shape=${JSON.stringify(verification.shape)} maxAbsError=${verification.maxAbsError.toExponential(3)}`,
    );

    const participatingWorkers = Object.keys(result.metrics.perWorker);
    if (opts.requireMultiWorker && participatingWorkers.length < 2) {
      throw new Error(
        `Expected tasks to execute across >= 2 workers, but only ${participatingWorkers.length} worker(s) participated: ${participatingWorkers.join(", ")}`,
      );
    }

    const speedup = plan.singleMachineMs / Math.max(1, distWallClockMs);
    const workerCount = Math.max(1, participatingWorkers.length);
    const parallelEfficiency = speedup / workerCount;

    const benchReport = {
      timestamp: new Date().toISOString(),
      workload: "matrix-multiplication-float32",
      jobId: job.jobId,
      matrixSize: opts.size,
      partitions,
      workerCount,
      participatingWorkers,
      singleMachineMs: Number(plan.singleMachineMs.toFixed(2)),
      distributedWallClockMs: Number(distWallClockMs.toFixed(2)),
      coordinatorJobDurationMs: result.durationMs,
      transferOverheadMs: result.metrics.transferOverheadMs,
      computeTotalMs: result.metrics.totalComputeMs,
      speedup: Number(speedup.toFixed(3)),
      parallelEfficiency: Number(parallelEfficiency.toFixed(3)),
      verifiedAccurate: verification.ok,
      verification,
      perWorker: result.metrics.perWorker,
      notes:
        "Honest measurement including artifact upload/download, SHA-256 verification, subprocess spawn, and row-block aggregation. On a single physical host running multiple worker daemons, HTTP/disk transfer and shared-CPU contention can make small/medium matrices slower than in-memory local NumPy; multi-machine clusters amortize transfer on larger workloads.",
    };

    mkdirSync(opts.benchOutDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const reportPath = join(opts.benchOutDir, `${stamp}-matmul-${opts.size}.json`);
    writeFileSync(reportPath, `${JSON.stringify(benchReport, null, 2)}\n`, "utf8");

    console.log(`[matmul] Benchmark report written to ${reportPath}`);
    console.log(JSON.stringify(benchReport, null, 2));
  } finally {
    if (existsSync(workDir)) {
      rmSync(workDir, { recursive: true, force: true });
    }
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.stack : String(err));
  process.exit(1);
});
