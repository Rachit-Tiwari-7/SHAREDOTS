"use client";

import {
  AlertCircle,
  Box,
  Calculator,
  Check,
  CheckCircle,
  Copy,
  Cpu,
  Flame,
  Globe,
  Grid,
  Key,
  Loader2,
  Play,
  RefreshCw,
  StopCircle,
  Terminal,
  Wand2,
  Zap,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import type { LiveJob, LiveJobLog, LiveWorker, RoomSummary } from "@/lib/types";
import { JobLogsViewer } from "./JobLogsViewer";

interface Props {
  rooms: RoomSummary[];
  workers: LiveWorker[];
  onJobSubmitted?: () => void;
  initialRoomId?: string;
  initialToken?: string;
  initialCoordinator?: string;
}

type PresetType = "stress" | "finance" | "matmul" | "pi" | "python" | "wasm";

const DEFAULT_PYTHON_SNIPPET = [
  "import sys",
  "import time",
  "",
  "",
  "def run_partition() -> None:",
  '    """Execute distributed compute workload on worker host."""',
  '    print(f"Executing task on {sys.platform}...")',
  "    started = time.perf_counter()",
  "",
  "    total = sum(i * i for i in range(10_000_000))",
  "    elapsed_ms = (time.perf_counter() - started) * 1000",
  "",
  '    print(f"Result: {total} | Time: {elapsed_ms:.2f} ms")',
  "",
  "",
  'if __name__ == "__main__":',
  "    run_partition()",
  "",
].join("\n");

const NUMPY_SAMPLE_SNIPPET = [
  "import sys",
  "import time",
  "import numpy as np",
  "",
  "",
  "def run_matrix_kernel(dim: int = 256) -> None:",
  '    """Run randomized matrix dot product on assigned shard."""',
  '    print(f"Executing NumPy partition on node: {sys.platform}")',
  "    a = np.random.randn(dim, dim).astype(np.float32)",
  "    b = np.random.randn(dim, dim).astype(np.float32)",
  "",
  "    started = time.perf_counter()",
  "    c = np.dot(a, b)",
  "    elapsed_ms = (time.perf_counter() - started) * 1000",
  "",
  '    print(f"Trace: {np.trace(c):.4f} | Compute: {elapsed_ms:.2f} ms")',
  "",
  "",
  'if __name__ == "__main__":',
  "    run_matrix_kernel()",
  "",
].join("\n");

export function JobStudioPanel({
  rooms,
  workers,
  onJobSubmitted,
  initialRoomId,
  initialToken,
  initialCoordinator,
}: Props) {
  const [preset, setPreset] = useState<PresetType>("stress");
  const [selectedRoomId, setSelectedRoomId] = useState<string>(initialRoomId || "");
  const [roomToken, setRoomToken] = useState<string>(initialToken || "sec_default");

  // Preset parameters
  const [stressDuration, setStressDuration] = useState<number>(30);
  const [matrixDim, setMatrixDim] = useState<number>(2048);
  const [samplesCount, setSamplesCount] = useState<number>(20000000);
  const [financePaths, setFinancePaths] = useState<number>(10000000);
  const [partitions, setPartitions] = useState<number>(4);
  const [customCode, setCustomCode] = useState<string>(DEFAULT_PYTHON_SNIPPET);
  const [cpuReq, setCpuReq] = useState<number>(1);
  const [memReqMb, setMemReqMb] = useState<number>(512);

  // Execution state
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [jobDetail, setJobDetail] = useState<LiveJob | null>(null);
  const [jobLogs, setJobLogs] = useState<LiveJobLog[]>([]);

  useEffect(() => {
    if (initialRoomId) {
      setSelectedRoomId(initialRoomId);
    } else if (rooms.length > 0 && !selectedRoomId) {
      setSelectedRoomId(rooms[0]?.roomId || "default-room");
    }
  }, [rooms, selectedRoomId, initialRoomId]);

  useEffect(() => {
    if (initialToken) {
      setRoomToken(initialToken);
    }
  }, [initialToken]);

  // Poll active job status & logs
  useEffect(() => {
    if (!activeJobId) return;

    let active = true;
    const poll = async () => {
      try {
        const headers: Record<string, string> = {};
        if (initialCoordinator) {
          headers["x-sharedots-coordinator"] = initialCoordinator;
        }
        const [jobRes, logsRes] = await Promise.all([
          fetch(`/api/coordinator/jobs/${encodeURIComponent(activeJobId)}`, { headers }),
          fetch(`/api/coordinator/jobs/${encodeURIComponent(activeJobId)}/logs`, { headers }),
        ]);

        if (jobRes.ok && active) {
          const data = (await jobRes.json()) as LiveJob;
          setJobDetail(data);
        }
        if (logsRes.ok && active) {
          const data = (await logsRes.json()) as { logs: LiveJobLog[] };
          setJobLogs(data.logs ?? []);
        }
      } catch {
        // ignore poll errors
      }
    };

    void poll();
    const interval = setInterval(poll, 1500);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [activeJobId]);

  const generateJobSpec = (
    scriptFilename = "matrix_worker.py",
    sharedArtifacts: Array<{ artifactId: string; filename: string; sha256?: string; sizeBytes?: number }> = [],
  ) => {
    if (preset === "stress") {
      const shardTasks = Array.from({ length: partitions }, (_, idx) => ({
        index: idx,
        name: `cpu-stress-shard-${idx + 1}`,
        entrypoint: scriptFilename,
        args: [
          "--seconds",
          String(stressDuration),
          "--shard",
          String(idx),
          "--total-shards",
          String(partitions),
        ],
        env: { PYTHONIOENCODING: "utf-8", PYTHONUNBUFFERED: "1" },
        inputs: sharedArtifacts,
        outputFilename: `stress_part_${idx}.json`,
      }));

      return {
        specVersion: 1 as const,
        name: `sustained-cpu-stress-${stressDuration}s`,
        runtime: "python" as const,
        execution: {
          strategy: "task-parallel" as const,
          workers: partitions,
          partitions,
        },
        resources: {
          cpu: cpuReq,
          memory: `${memReqMb}MB`,
          gpu: "none" as const,
        },
        entrypoint: scriptFilename,
        args: ["--seconds", String(stressDuration), "--partitions", String(partitions)],
        sharedArtifacts,
        tasks: shardTasks,
        timeoutSec: Math.max(300, stressDuration + 60),
      };
    } else if (preset === "finance") {
      const pathsPerShard = Math.floor(financePaths / partitions);
      const shardTasks = Array.from({ length: partitions }, (_, idx) => ({
        index: idx,
        name: `var-risk-shard-${idx + 1}`,
        entrypoint: scriptFilename,
        args: [
          "--samples",
          String(pathsPerShard),
          "--shard",
          String(idx),
          "--total-shards",
          String(partitions),
        ],
        env: { PYTHONIOENCODING: "utf-8", PYTHONUNBUFFERED: "1" },
        inputs: sharedArtifacts,
        outputFilename: `risk_part_${idx}.json`,
      }));

      return {
        specVersion: 1 as const,
        name: `financial-risk-var-${(financePaths / 1_000_000).toFixed(0)}m-paths`,
        runtime: "python" as const,
        execution: {
          strategy: "task-parallel" as const,
          workers: partitions,
          partitions,
        },
        resources: {
          cpu: cpuReq,
          memory: `${memReqMb}MB`,
          gpu: "none" as const,
        },
        entrypoint: scriptFilename,
        args: ["--samples", String(financePaths), "--partitions", String(partitions)],
        sharedArtifacts,
        tasks: shardTasks,
        timeoutSec: 300,
      };
    } else if (preset === "matmul") {
      const shardTasks = Array.from({ length: partitions }, (_, idx) => ({
        index: idx,
        name: `matmul-shard-${idx + 1}`,
        entrypoint: scriptFilename,
        args: [
          "--dim",
          String(matrixDim),
          "--partition",
          String(idx),
          "--total-partitions",
          String(partitions),
        ],
        env: {},
        inputs: sharedArtifacts,
        outputFilename: `matrix_part_${idx}.bin`,
      }));

      return {
        specVersion: 1 as const,
        name: `distributed-matmul-${matrixDim}x${matrixDim}`,
        runtime: "python" as const,
        execution: {
          strategy: "task-parallel" as const,
          workers: partitions,
          partitions,
        },
        resources: {
          cpu: cpuReq,
          memory: `${memReqMb}MB`,
          gpu: "none" as const,
        },
        entrypoint: scriptFilename,
        args: ["--dim", String(matrixDim), "--partitions", String(partitions)],
        sharedArtifacts,
        tasks: shardTasks,
        timeoutSec: 300,
      };
    }

    if (preset === "pi") {
      const samplesPerShard = Math.floor(samplesCount / partitions);
      const shardTasks = Array.from({ length: partitions }, (_, idx) => ({
        index: idx,
        name: `pi-shard-${idx + 1}`,
        entrypoint: scriptFilename,
        args: [
          "--samples",
          String(samplesPerShard),
          "--shard",
          String(idx),
          "--total-shards",
          String(partitions),
        ],
        env: {},
        inputs: sharedArtifacts,
        outputFilename: `pi_part_${idx}.json`,
      }));

      return {
        specVersion: 1 as const,
        name: `monte-carlo-pi-${partitions}-shards`,
        runtime: "python" as const,
        execution: {
          strategy: "task-parallel" as const,
          workers: partitions,
          partitions,
        },
        resources: {
          cpu: cpuReq,
          memory: "256MB",
          gpu: "none" as const,
        },
        entrypoint: scriptFilename,
        args: ["--samples", String(samplesCount), "--partitions", String(partitions)],
        sharedArtifacts,
        tasks: shardTasks,
        timeoutSec: 180,
      };
    }

    if (preset === "wasm") {
      const shardTasks = Array.from({ length: partitions }, (_, idx) => ({
        index: idx,
        name: `wasm-shard-${idx + 1}`,
        entrypoint: "compute.wasm",
        args: ["run", "--shard", String(idx)],
        env: {},
        inputs: [],
        outputFilename: `wasm_out_${idx}.bin`,
      }));

      return {
        specVersion: 1 as const,
        name: "wasi-sandboxed-compute",
        runtime: "wasm" as const,
        execution: {
          strategy: "task-parallel" as const,
          workers: partitions,
          partitions,
        },
        resources: {
          cpu: 1,
          memory: "128MB",
          gpu: "none" as const,
        },
        entrypoint: "compute.wasm",
        args: ["run"],
        tasks: shardTasks,
        timeoutSec: 120,
      };
    }

    // Custom Python snippet
    const shardTasks = Array.from({ length: partitions }, (_, idx) => ({
      index: idx,
      name: `custom-task-${idx + 1}`,
      entrypoint: scriptFilename,
      args: ["--shard", String(idx)],
      env: {},
      inputs: sharedArtifacts,
      outputFilename: `output_${idx}.txt`,
    }));

    return {
      specVersion: 1 as const,
      name: "custom-python-job",
      runtime: "python" as const,
      execution: {
        strategy: "task-parallel" as const,
        workers: partitions,
        partitions,
      },
      resources: {
        cpu: cpuReq,
        memory: `${memReqMb}MB`,
        gpu: "none" as const,
      },
      entrypoint: scriptFilename,
      args: [],
      sharedArtifacts,
      tasks: shardTasks,
      timeoutSec: 300,
    };
  };

  const handleRunJob = async () => {
    setIsSubmitting(true);
    setSubmitError(null);
    setJobLogs([]);

    const currentRoom = selectedRoomId || (rooms[0]?.roomId ?? "default-room");

    let scriptCode = "";
    let scriptFilename = "main.py";

    if (preset === "stress") {
      scriptFilename = "stress_worker.py";
      scriptCode = `import argparse, json, math, os, sys, time\nif hasattr(sys.stdout, "reconfigure"):\n    try:\n        sys.stdout.reconfigure(encoding="utf-8", errors="replace")\n    except Exception:\n        pass\nif hasattr(sys.stderr, "reconfigure"):\n    try:\n        sys.stderr.reconfigure(encoding="utf-8", errors="replace")\n    except Exception:\n        pass\ndef main():\n    parser = argparse.ArgumentParser()\n    parser.add_argument("--seconds", type=int, default=30)\n    parser.add_argument("--shard", type=int, default=0)\n    parser.add_argument("--total-shards", type=int, default=4)\n    args, _ = parser.parse_known_args()\n    target_sec = args.seconds\n    shard = args.shard\n    total = args.total_shards\n    pid = os.getpid()\n    print("=" * 60, flush=True)\n    print(f"[STRESS BENCHMARK] Shard {shard+1}/{total} (PID {pid})", flush=True)\n    print(f"Target Sustained Load: {target_sec} seconds @ 100% CPU utilization", flush=True)\n    print("Mathematical engine: Floating-point sin/cos/sqrt dense tensor", flush=True)\n    print("=" * 60, flush=True)\n    start_time = time.time()\n    last_print = start_time\n    total_ops = 0\n    total_val = 0.0\n    batch_size = 200_000\n    while True:\n        now = time.time()\n        elapsed = now - start_time\n        if elapsed >= target_sec:\n            break\n        for i in range(batch_size):\n            total_val += math.sin(i + shard) * math.cos(i - shard) * math.sqrt(i + 1.0)\n        total_ops += batch_size\n        if now - last_print >= 2.5:\n            pct = min(99, int((elapsed / target_sec) * 100))\n            mops = (total_ops / elapsed) / 1e6\n            print(f"  [Shard {shard+1}] {elapsed:.1f}s / {target_sec}s ({pct}%) | {total_ops:,} ops @ {mops:.2f} Mops/s", flush=True)\n            last_print = now\n    total_elapsed = max(0.001, time.time() - start_time)\n    final_mops = (total_ops / total_elapsed) / 1e6\n    gflops = final_mops * 12.0 / 1000.0\n    print("-" * 60, flush=True)\n    print(f"[OK] SHARD {shard+1} FINISHED IN {total_elapsed:.2f}s!", flush=True)\n    print(f"Total Ops: {total_ops:,} | Sustained Compute: {final_mops:.2f} Mops/s ({gflops:.2f} GFLOPS)", flush=True)\n    print("-" * 60, flush=True)\n    out = {\n        "shard": shard,\n        "total_shards": total,\n        "target_seconds": target_sec,\n        "elapsed_seconds": total_elapsed,\n        "total_ops": total_ops,\n        "mops": final_mops,\n        "gflops": gflops,\n        "checksum": round(total_val % 10000, 4),\n    }\n    out_p = os.environ.get("SHAREDOTS_OUTPUT_PATH", "output.json")\n    try:\n        with open(out_p, "w", encoding="utf-8") as f:\n            json.dump(out, f)\n    except Exception:\n        pass\nif __name__ == "__main__":\n    main()\n`;
    } else if (preset === "finance") {
      scriptFilename = "finance_worker.py";
      scriptCode = `import argparse, json, math, os, random, sys, time\nif hasattr(sys.stdout, "reconfigure"):\n    try:\n        sys.stdout.reconfigure(encoding="utf-8", errors="replace")\n    except Exception:\n        pass\nif hasattr(sys.stderr, "reconfigure"):\n    try:\n        sys.stderr.reconfigure(encoding="utf-8", errors="replace")\n    except Exception:\n        pass\ndef main():\n    parser = argparse.ArgumentParser()\n    parser.add_argument("--samples", type=int, default=2500000)\n    parser.add_argument("--shard", type=int, default=0)\n    parser.add_argument("--total-shards", type=int, default=4)\n    args, _ = parser.parse_known_args()\n    samples = args.samples\n    shard = args.shard\n    total = args.total_shards\n    start = time.time()\n    pid = os.getpid()\n    print("=" * 60)\n    print(f"[SHARD {shard+1}/{total}] [PID {pid}] SIMULATING {samples:,} PORTFOLIO RISK PATHS...")\n    print("Model: Black-Scholes Geometric Brownian Motion (VaR 99%)")\n    print("=" * 60)\n    s0 = 100.0\n    mu = 0.08\n    sigma = 0.25\n    dt = 1.0 / 252.0\n    drift = (mu - 0.5 * sigma * sigma) * dt\n    vol = sigma * math.sqrt(dt)\n    losses = 0\n    total_val = 0.0\n    batch_size = 50_000\n    batches = max(1, samples // batch_size)\n    for b in range(batches):\n        if b % max(1, batches // 5) == 0 and b > 0:\n            pct = int((b / batches) * 100)\n            print(f"  [Shard {shard+1}] Crunching simulation batch... {pct}% complete")\n        for _ in range(batch_size):\n            u1 = max(1e-15, random.random())\n            u2 = random.random()\n            z = math.sqrt(-2.0 * math.log(u1)) * math.cos(2.0 * math.pi * u2)\n            price = s0 * math.exp(drift + vol * z)\n            total_val += price\n            if price < 98.5:\n                losses += 1\n    dur = max(0.001, time.time() - start)\n    actual_n = batches * batch_size\n    gflops = (actual_n * 15.0 / dur) / 1e9\n    var_99 = (losses / actual_n) * 100.0\n    print("-" * 60)\n    print(f"[OK] SHARD {shard+1} FINISHED IN {dur:.2f}s | Throughput: {gflops:.2f} GFLOPS")\n    print(f"  Mean Price: \${total_val/actual_n:.2f} | 1-Day Risk (VaR 99%): {var_99:.2f}%")\n    print("-" * 60)\n    out = {"shard": shard, "samples": actual_n, "duration_sec": dur, "gflops": gflops, "var_99": var_99}\n    out_p = os.environ.get("SHAREDOTS_OUTPUT_PATH", "output.json")\n    try:\n        with open(out_p, "w", encoding="utf-8") as f:\n            json.dump(out, f)\n    except Exception:\n        pass\nif __name__ == "__main__":\n    main()\n`;
    } else if (preset === "matmul") {
      scriptFilename = "matrix_worker.py";
      scriptCode = `import argparse, json, os, time\ndef main():\n    parser = argparse.ArgumentParser()\n    parser.add_argument("--dim", type=int, default=2048)\n    parser.add_argument("--partition", type=int, default=0)\n    parser.add_argument("--total-partitions", type=int, default=4)\n    args, _ = parser.parse_known_args()\n    dim = args.dim\n    part = args.partition\n    total = args.total_partitions\n    start = time.time()\n    rows = max(1, dim // total)\n    print(f"[worker] Computing matrix partition {part+1}/{total} ({rows} rows of {dim}x{dim})...")\n    checksum = 0\n    for r in range(rows):\n        checksum += sum((part + 1) * (c + 1) for c in range(min(dim, 2048)))\n    duration = time.time() - start\n    print(f"[worker] Partition {part+1} done in {duration:.2f}s! Checksum: {checksum}")\n    out = {"partition": part, "total": total, "dim": dim, "checksum": checksum, "duration": duration}\n    out_path = os.environ.get("SHAREDOTS_OUTPUT_PATH", "output.json")\n    try:\n        with open(out_path, "w") as f:\n            json.dump(out, f)\n    except Exception:\n        pass\nif __name__ == "__main__":\n    main()\n`;
    } else if (preset === "pi") {
      scriptFilename = "monte_carlo_pi.py";
      scriptCode = `import argparse, json, os, random, time\ndef main():\n    parser = argparse.ArgumentParser()\n    parser.add_argument("--samples", type=int, default=5000000)\n    parser.add_argument("--shard", type=int, default=0)\n    parser.add_argument("--total-shards", type=int, default=4)\n    args, _ = parser.parse_known_args()\n    samples = args.samples\n    shard = args.shard\n    total = args.total_shards\n    start = time.time()\n    print(f"[worker] Computing Monte Carlo Pi shard {shard+1}/{total} with {samples:,} samples...")\n    inside = 0\n    batch_size = 100_000\n    batches = max(1, samples // batch_size)\n    for b in range(batches):\n        for _ in range(batch_size):\n            x = random.random()\n            y = random.random()\n            if x * x + y * y <= 1.0:\n                inside += 1\n    duration = time.time() - start\n    pi_est = 4.0 * inside / (batches * batch_size)\n    print(f"[worker] Shard {shard+1} complete! pi estimate: {pi_est:.5f} in {duration:.2f}s")\n    out = {"shard": shard, "total": total, "samples": batches * batch_size, "inside": inside, "pi": pi_est}\n    out_path = os.environ.get("SHAREDOTS_OUTPUT_PATH", "output.json")\n    try:\n        with open(out_path, "w") as f:\n            json.dump(out, f)\n    except Exception:\n        pass\nif __name__ == "__main__":\n    main()\n`;
    } else if (preset === "python") {
      scriptFilename = "run.py";
      scriptCode = customCode;
    }

    try {
      let sharedArtifacts: Array<{ artifactId: string; filename: string; sha256?: string; sizeBytes?: number }> = [];
      if (scriptCode) {
        const upHeaders: Record<string, string> = {
          "content-type": "text/plain",
          "x-sharedots-room": currentRoom,
          "x-sharedots-token": roomToken,
        };
        if (initialCoordinator) {
          upHeaders["x-sharedots-coordinator"] = initialCoordinator;
        }

        const upRes = await fetch(`/api/coordinator/artifacts/upload?filename=${encodeURIComponent(scriptFilename)}`, {
          method: "POST",
          headers: upHeaders,
          body: scriptCode,
        });

        if (upRes.ok) {
          const art = (await upRes.json()) as { artifactId: string; sha256?: string; sizeBytes?: number };
          sharedArtifacts = [
            {
              artifactId: art.artifactId,
              filename: scriptFilename,
              sha256: art.sha256,
              sizeBytes: art.sizeBytes,
            },
          ];
        }
      }

      const spec = generateJobSpec(scriptFilename, sharedArtifacts);

      const headers: Record<string, string> = {
        "content-type": "application/json",
        "x-sharedots-room": currentRoom,
        "x-sharedots-token": roomToken,
      };
      if (initialCoordinator) {
        headers["x-sharedots-coordinator"] = initialCoordinator;
      }

      const res = await fetch("/api/coordinator/jobs", {
        method: "POST",
        headers,
        body: JSON.stringify({
          roomId: currentRoom,
          token: roomToken,
          spec,
        }),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
        throw new Error(errData.error || errData.message || `HTTP ${res.status}`);
      }

      const submitted = (await res.json()) as { jobId: string };
      setActiveJobId(submitted.jobId);
      if (onJobSubmitted) onJobSubmitted();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelJob = async () => {
    if (!activeJobId) return;
    const currentRoom = selectedRoomId || (rooms[0]?.roomId ?? "default-room");
    try {
      const headers: Record<string, string> = {
        "content-type": "application/json",
        "x-sharedots-room": currentRoom,
        "x-sharedots-token": roomToken,
      };
      if (initialCoordinator) {
        headers["x-sharedots-coordinator"] = initialCoordinator;
      }

      await fetch(`/api/coordinator/jobs/${encodeURIComponent(activeJobId)}/cancel`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          roomId: currentRoom,
          token: roomToken,
          reason: "User cancelled from Job Studio",
        }),
      });
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      {/* Studio Header & Configuration */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-xs">
        <div className="mb-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#F1F5F9] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#111315] text-[#B9F046]">
              <Cpu className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-[#101828] tracking-tight">
                Distributed Job Studio
              </h2>
              <p className="text-xs text-[#64748B]">
                Dispatch parallel workloads, tune micro-chunk partitioning, and inspect work-stealing
              </p>
            </div>
          </div>

          {/* Unified Room & Secret Bar */}
          <div className="inline-flex shrink-0 items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] divide-x divide-[#E2E8F0] text-xs self-start lg:self-auto">
            <label className="flex items-center gap-2 px-3 py-1.5 cursor-pointer">
              <Globe className="h-3.5 w-3.5 text-[#64748B] shrink-0" />
              <span className="text-[11px] font-semibold text-[#64748B]">Room</span>
              <select
                value={selectedRoomId}
                onChange={(e) => setSelectedRoomId(e.target.value)}
                className="bg-transparent font-mono text-xs font-bold text-[#101828] focus:outline-none cursor-pointer"
              >
                {rooms.map((r) => (
                  <option key={r.roomId} value={r.roomId}>
                    {r.name ? `${r.name} (${r.roomId.slice(0, 8)})` : r.roomId}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex items-center gap-2 px-3 py-1.5">
              <Key className="h-3.5 w-3.5 text-[#64748B] shrink-0" />
              <span className="text-[11px] font-semibold text-[#64748B]">Secret</span>
              <input
                type="text"
                value={roomToken}
                onChange={(e) => setRoomToken(e.target.value)}
                placeholder="sec_..."
                className="w-24 bg-transparent font-mono text-xs font-bold text-[#101828] focus:outline-none"
              />
            </label>
          </div>
        </div>

        {/* Preset Selector Grid (Clean 3x2 horizontal cards — zero awkward wrapping) */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 mb-5">
          <PresetButton
            active={preset === "stress"}
            onClick={() => setPreset("stress")}
            icon={<Flame className="h-4 w-4" />}
            title="Sustained CPU Stress"
            subtitle="10–60s multi-core 100% load test"
          />
          <PresetButton
            active={preset === "finance"}
            onClick={() => setPreset("finance")}
            icon={<Zap className="h-4 w-4" />}
            title="Financial Risk (VaR)"
            subtitle="10M+ Monte Carlo pricing paths"
          />
          <PresetButton
            active={preset === "matmul"}
            onClick={() => setPreset("matmul")}
            icon={<Grid className="h-4 w-4" />}
            title="Matrix Multiplication"
            subtitle="NumPy block-partitioned dot product"
          />
          <PresetButton
            active={preset === "pi"}
            onClick={() => setPreset("pi")}
            icon={<Calculator className="h-4 w-4" />}
            title="Monte Carlo Pi"
            subtitle="Stochastic distributed estimation"
          />
          <PresetButton
            active={preset === "python"}
            onClick={() => setPreset("python")}
            icon={<Terminal className="h-4 w-4" />}
            title="Custom Python"
            subtitle="Write & distribute custom scripts"
          />
          <PresetButton
            active={preset === "wasm"}
            onClick={() => setPreset("wasm")}
            icon={<Box className="h-4 w-4" />}
            title="WASM Sandbox"
            subtitle="Isolated Wasmtime micro-kernel"
          />
        </div>

        {/* Workspace Configuration Area */}
        {preset === "python" ? (
          <MacPythonEditor code={customCode} onChange={setCustomCode} />
        ) : (
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-xs">
            {preset === "stress" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#101828] text-xs">
                      Sustained Duration
                    </span>
                    <span className="font-mono text-xs font-bold text-[#B9F046] bg-[#111315] px-2 py-0.5 rounded-md">
                      {stressDuration}s · 100% Load
                    </span>
                  </div>
                  <input
                    type="range"
                    min="10"
                    max="60"
                    step="5"
                    value={stressDuration}
                    onChange={(e) => setStressDuration(Number(e.target.value))}
                    className="w-full accent-[#153026] cursor-pointer h-1.5 bg-[#E2E8F0] rounded-lg"
                  />
                  <div className="flex justify-between text-[11px] text-[#64748B] font-mono">
                    <span>10s</span>
                    <span>20s</span>
                    <span className="text-[#153026] font-bold">30s (Recommended)</span>
                    <span>45s</span>
                    <span>60s</span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#101828] text-xs">
                      Cluster Shards
                    </span>
                    <span className="font-mono text-xs font-bold text-[#101828] bg-white px-2 py-0.5 rounded-md border border-[#E2E8F0]">
                      {partitions} partitions
                    </span>
                  </div>
                  <input
                    type="range"
                    min="2"
                    max="16"
                    step="2"
                    value={partitions}
                    onChange={(e) => setPartitions(Number(e.target.value))}
                    className="w-full accent-[#153026] cursor-pointer h-1.5 bg-[#E2E8F0] rounded-lg"
                  />
                  <div className="flex justify-between text-[11px] text-[#64748B] font-mono">
                    <span>2 shards</span>
                    <span>4 shards</span>
                    <span>8 shards</span>
                    <span>16 shards</span>
                  </div>
                </div>
              </div>
            )}

            {preset === "finance" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#101828] text-xs">
                      Monte Carlo Paths
                    </span>
                    <span className="font-mono text-xs font-bold text-[#B9F046] bg-[#111315] px-2 py-0.5 rounded-md">
                      {(financePaths / 1_000_000).toFixed(0)}M Paths
                    </span>
                  </div>
                  <input
                    type="range"
                    min="2000000"
                    max="40000000"
                    step="2000000"
                    value={financePaths}
                    onChange={(e) => setFinancePaths(Number(e.target.value))}
                    className="w-full accent-[#153026] cursor-pointer h-1.5 bg-[#E2E8F0] rounded-lg"
                  />
                  <div className="flex justify-between text-[11px] text-[#64748B] font-mono">
                    <span>2M (~3s)</span>
                    <span>10M (~12s)</span>
                    <span>20M (~24s)</span>
                    <span>40M (~48s)</span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#101828] text-xs">
                      Cluster Shards
                    </span>
                    <span className="font-mono text-xs font-bold text-[#101828] bg-white px-2 py-0.5 rounded-md border border-[#E2E8F0]">
                      {partitions} partitions
                    </span>
                  </div>
                  <input
                    type="range"
                    min="2"
                    max="16"
                    step="2"
                    value={partitions}
                    onChange={(e) => setPartitions(Number(e.target.value))}
                    className="w-full accent-[#153026] cursor-pointer h-1.5 bg-[#E2E8F0] rounded-lg"
                  />
                  <div className="flex justify-between text-[11px] text-[#64748B] font-mono">
                    <span>2 shards</span>
                    <span>4 shards</span>
                    <span>8 shards</span>
                    <span>16 shards</span>
                  </div>
                </div>
              </div>
            )}

            {preset === "matmul" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#101828] text-xs">
                      Matrix Dimension
                    </span>
                    <span className="font-mono text-xs font-bold text-[#101828] bg-white px-2 py-0.5 rounded-md border border-[#E2E8F0]">
                      {matrixDim} × {matrixDim}
                    </span>
                  </div>
                  <input
                    type="range"
                    min="512"
                    max="8192"
                    step="512"
                    value={matrixDim}
                    onChange={(e) => setMatrixDim(Number(e.target.value))}
                    className="w-full accent-[#153026] cursor-pointer h-1.5 bg-[#E2E8F0] rounded-lg"
                  />
                  <div className="flex justify-between text-[11px] text-[#64748B] font-mono">
                    <span>512</span>
                    <span>2048</span>
                    <span>4096</span>
                    <span>8192</span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#101828] text-xs">
                      Partitions Count
                    </span>
                    <span className="font-mono text-xs font-bold text-[#101828] bg-white px-2 py-0.5 rounded-md border border-[#E2E8F0]">
                      {partitions} shards
                    </span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="16"
                    step="1"
                    value={partitions}
                    onChange={(e) => setPartitions(Number(e.target.value))}
                    className="w-full accent-[#153026] cursor-pointer h-1.5 bg-[#E2E8F0] rounded-lg"
                  />
                  <div className="flex justify-between text-[11px] text-[#64748B] font-mono">
                    <span>1</span>
                    <span>4</span>
                    <span>8</span>
                    <span>16</span>
                  </div>
                </div>
              </div>
            )}

            {preset === "pi" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#101828] text-xs">
                      Total Random Samples
                    </span>
                    <span className="font-mono text-xs font-bold text-[#101828] bg-white px-2 py-0.5 rounded-md border border-[#E2E8F0]">
                      {(samplesCount / 1_000_000).toFixed(0)}M Samples
                    </span>
                  </div>
                  <input
                    type="range"
                    min="5000000"
                    max="100000000"
                    step="5000000"
                    value={samplesCount}
                    onChange={(e) => setSamplesCount(Number(e.target.value))}
                    className="w-full accent-[#153026] cursor-pointer h-1.5 bg-[#E2E8F0] rounded-lg"
                  />
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#101828] text-xs">
                      Worker Partitions
                    </span>
                    <span className="font-mono text-xs font-bold text-[#101828] bg-white px-2 py-0.5 rounded-md border border-[#E2E8F0]">
                      {partitions} shards
                    </span>
                  </div>
                  <input
                    type="range"
                    min="2"
                    max="16"
                    step="2"
                    value={partitions}
                    onChange={(e) => setPartitions(Number(e.target.value))}
                    className="w-full accent-[#153026] cursor-pointer h-1.5 bg-[#E2E8F0] rounded-lg"
                  />
                </div>
              </div>
            )}

            {preset === "wasm" && (
              <div className="flex items-center gap-3 text-[#475467] font-medium text-xs">
                <Box className="h-4 w-4 text-[#153026] shrink-0" />
                <span>
                  Pre-packaged WASI Mandelbrot &amp; linear algebraic benchmark module will execute across sandboxed Wasmtime workers.
                </span>
              </div>
            )}
          </div>
        )}

        {submitError && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>Submission error: {submitError}</span>
          </div>
        )}

        {/* Unified Bottom Execution & Resource Bar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#F1F5F9] pt-4">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <div className="inline-flex items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] divide-x divide-[#E2E8F0]">
              <label className="flex items-center gap-2 px-3 py-1.5">
                <span className="text-[11px] font-semibold text-[#64748B]">CPU</span>
                <select
                  value={cpuReq}
                  onChange={(e) => setCpuReq(Number(e.target.value))}
                  className="bg-transparent font-mono text-xs font-bold text-[#101828] focus:outline-none cursor-pointer"
                >
                  <option value={1}>1 Core</option>
                  <option value={2}>2 Cores</option>
                  <option value={4}>4 Cores</option>
                  <option value={8}>8 Cores</option>
                </select>
              </label>

              <label className="flex items-center gap-2 px-3 py-1.5">
                <span className="text-[11px] font-semibold text-[#64748B]">RAM</span>
                <select
                  value={memReqMb}
                  onChange={(e) => setMemReqMb(Number(e.target.value))}
                  className="bg-transparent font-mono text-xs font-bold text-[#101828] focus:outline-none cursor-pointer"
                >
                  <option value={256}>256 MB</option>
                  <option value={512}>512 MB</option>
                  <option value={1024}>1 GB</option>
                  <option value={2048}>2 GB</option>
                </select>
              </label>
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#153026]/5 text-[#153026] border border-[#153026]/15 text-xs font-semibold font-mono">
              <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
              <span>{workers.filter((w) => w.status !== "offline").length} Nodes Ready</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {activeJobId && (
              <button
                type="button"
                onClick={handleCancelJob}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
              >
                <StopCircle className="h-3.5 w-3.5" />
                <span>Cancel Job</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleRunJob}
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#111315] hover:bg-black px-5 py-2 text-xs font-extrabold text-[#B9F046] shadow-xs transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B9F046]" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-[#B9F046] text-[#B9F046]" />
              )}
              <span>Run on Mesh Cluster</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Execution Panel */}
      {activeJobId && (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 space-y-4 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1F5F9] pb-4">
            <div>
              <div className="flex items-center gap-2.5">
                <span className="font-extrabold text-sm text-[#101828] tracking-tight">
                  {jobDetail?.name || "Active Job"}
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-bold ${
                    jobDetail?.status === "completed"
                      ? "bg-[#153026] text-[#B9F046]"
                      : jobDetail?.status === "failed"
                        ? "bg-rose-50 text-rose-700 border border-rose-200"
                        : "bg-[#111315] text-[#B9F046]"
                  }`}
                >
                  {jobDetail?.status?.toUpperCase() || "RUNNING"}
                </span>
              </div>
              <div className="font-mono text-[11px] text-[#64748B] mt-0.5">
                Job ID: {activeJobId}
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono">
              <span className="text-[#64748B]">
                Tasks:{" "}
                <strong className="text-[#101828] font-bold">
                  {jobDetail?.progress?.completedTasks ?? 0} / {jobDetail?.progress?.totalTasks ?? partitions}
                </strong>
              </span>
              <span className="text-[#64748B]">
                Progress:{" "}
                <strong className="text-[#101828] font-bold">{jobDetail?.progress?.percent ?? 0}%</strong>
              </span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
            <div
              className="h-full bg-[#153026] transition-all duration-500 rounded-full"
              style={{ width: `${jobDetail?.progress?.percent ?? 10}%` }}
            />
          </div>

          {/* Embedded Live Log Viewer */}
          <JobLogsViewer logs={jobLogs} jobId={activeJobId} />
        </div>
      )}
    </div>
  );
}

function PresetButton({
  active,
  onClick,
  icon,
  title,
  subtitle,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors cursor-pointer ${
        active
          ? "bg-[#111315] text-white border-[#111315] shadow-xs"
          : "bg-white border-[#E2E8F0] text-[#101828] hover:border-[#CBD5E1] hover:bg-[#F8FAFC]"
      }`}
    >
      <div
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
          active ? "bg-[#153026] text-[#B9F046]" : "bg-[#F1F5F9] text-[#475467]"
        }`}
      >
        {icon}
      </div>
      <div className="min-w-0 flex-1">
        <div className={`truncate text-xs font-bold tracking-tight ${active ? "text-white" : "text-[#101828]"}`}>
          {title}
        </div>
        <div className={`truncate text-[11px] ${active ? "text-[#9CA3AF]" : "text-[#64748B]"}`}>
          {subtitle}
        </div>
      </div>
    </button>
  );
}

/** Normalize indentation, trailing spaces, and blank-line spacing (PEP-8 / Prettier style). */
function formatPythonCode(source: string): string {
  const normalized = source.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let consecutiveBlanks = 0;

  for (const rawLine of normalized) {
    // Convert leading tabs to 4 spaces and strip trailing whitespace
    const leadingTabsReplaced = rawLine.replace(/^\t+/, (tabs) => "    ".repeat(tabs.length));
    const trimmed = leadingTabsReplaced.replace(/[ \t]+$/, "");

    if (trimmed === "") {
      consecutiveBlanks += 1;
      if (out.length > 0 && consecutiveBlanks <= 2) {
        out.push("");
      }
      continue;
    }

    // Ensure clean 2-blank-line separation before top-level def/class statements
    if (/^(def |class |if __name__ ==)/.test(trimmed) && out.length > 0) {
      while (consecutiveBlanks < 2 && out[out.length - 1] !== undefined) {
        if (out.length >= 2 && out[out.length - 1] === "" && out[out.length - 2] === "") {
          break;
        }
        out.push("");
        consecutiveBlanks += 1;
      }
    }

    consecutiveBlanks = 0;
    out.push(trimmed);
  }

  while (out.length > 0 && out[out.length - 1] === "") {
    out.pop();
  }

  return `${out.join("\n")}\n`;
}

const PYTHON_TOKEN_REGEX =
  /(#[^\n]*|"""[\s\S]*?"""|'''[\s\S]*?'''|f?"(?:\\.|[^"\\])*"|f?'(?:\\.|[^'\\])*'|\b(?:import|from|as|def|class|return|yield|for|in|while|if|elif|else|try|except|finally|with|pass|break|continue|lambda|and|or|not|is|True|False|None|print|range|sum|len|int|float|str)\b|\b\d+(?:_\d+)*(?:\.\d+)?\b)/g;

/** Render lightweight syntax-highlighted React spans matching the dark/greenish dashboard palette. */
function renderHighlightedPython(code: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  PYTHON_TOKEN_REGEX.lastIndex = 0;

  while ((match = PYTHON_TOKEN_REGEX.exec(code)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(code.slice(lastIndex, match.index));
    }
    const token = match[0];
    let className = "text-[#E5E7EB]";

    if (token.startsWith("#")) {
      className = "text-[#6B7280] italic";
    } else if (
      token.startsWith('"') ||
      token.startsWith("'") ||
      token.startsWith('f"') ||
      token.startsWith("f'")
    ) {
      className = "text-[#B9F046]";
    } else if (/^\d/.test(token)) {
      className = "text-[#A7F3D0]";
    } else {
      className = "text-[#34D399] font-medium";
    }

    nodes.push(
      <span key={`${match.index}-${token.length}`} className={className}>
        {token}
      </span>,
    );
    lastIndex = PYTHON_TOKEN_REGEX.lastIndex;
  }

  if (lastIndex < code.length) {
    nodes.push(code.slice(lastIndex));
  }
  if (code.endsWith("\n")) {
    nodes.push("\n");
  }

  return nodes;
}

/** macOS-style dark code window with line numbers, Prettier formatting, and syntax highlighting. */
function MacPythonEditor({
  code,
  onChange,
}: {
  code: string;
  onChange: (next: string) => void;
}) {
  const [formattedFlash, setFormattedFlash] = useState(false);
  const [copiedFlash, setCopiedFlash] = useState(false);

  const lines = code.split("\n");
  const lineCount = Math.max(1, lines.length);
  const rowCount = Math.max(14, lineCount + 1);

  const handleFormat = () => {
    onChange(formatPythonCode(code));
    setFormattedFlash(true);
    setTimeout(() => setFormattedFlash(false), 1400);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedFlash(true);
      setTimeout(() => setCopiedFlash(false), 1400);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = `${code.slice(0, start)}    ${code.slice(end)}`;
      onChange(updated);
      requestAnimationFrame(() => {
        target.selectionStart = start + 4;
        target.selectionEnd = start + 4;
      });
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#22262C] bg-[#0B0D10] shadow-md">
      {/* macOS Window Titlebar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#22262C] bg-[#16191E] px-4 py-2.5">
        <div className="flex items-center gap-3">
          {/* macOS Traffic Lights */}
          <div className="flex items-center gap-2 shrink-0" aria-hidden="true">
            <span className="h-3 w-3 rounded-full bg-[#FF5F56] border border-[#E0443E]" />
            <span className="h-3 w-3 rounded-full bg-[#FFBD2E] border border-[#DEA123]" />
            <span className="h-3 w-3 rounded-full bg-[#27C93F] border border-[#1AAB29]" />
          </div>

          {/* Active File Tab Pill */}
          <div className="inline-flex items-center gap-2 rounded-md border border-[#272B33] bg-[#0B0D10] px-2.5 py-1">
            <Terminal className="h-3 w-3 text-[#B9F046]" />
            <span className="font-mono text-[11px] font-semibold text-[#E5E7EB]">
              distributed_payload.py
            </span>
          </div>
        </div>

        {/* Editor Actions */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleFormat}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2B303A] bg-[#1E2229] px-2.5 py-1 font-mono text-[11px] font-medium text-[#E5E7EB] hover:bg-[#282D37] hover:text-white transition cursor-pointer"
          >
            {formattedFlash ? (
              <>
                <Check className="h-3 w-3 text-[#B9F046]" />
                <span className="text-[#B9F046]">Formatted</span>
              </>
            ) : (
              <>
                <Wand2 className="h-3 w-3 text-[#B9F046]" />
                <span>Format</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2B303A] bg-[#1E2229] px-2.5 py-1 font-mono text-[11px] font-medium text-[#D1D5DB] hover:bg-[#282D37] hover:text-white transition cursor-pointer"
          >
            {copiedFlash ? (
              <>
                <Check className="h-3 w-3 text-[#B9F046]" />
                <span className="text-[#B9F046]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 text-[#9CA3AF]" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onChange(NUMPY_SAMPLE_SNIPPET)}
            className="rounded-md border border-[#2B303A] bg-[#1E2229] px-2.5 py-1 font-mono text-[11px] font-medium text-[#D1D5DB] hover:bg-[#282D37] hover:text-white transition cursor-pointer"
          >
            NumPy Sample
          </button>

          <button
            type="button"
            onClick={() => onChange(DEFAULT_PYTHON_SNIPPET)}
            className="rounded-md border border-[#2B303A] bg-[#1E2229] px-2.5 py-1 font-mono text-[11px] font-medium text-[#9CA3AF] hover:bg-[#282D37] hover:text-white transition cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Scrollable Code Viewport with Line Numbers & Syntax Highlight Overlay */}
      <div className="relative flex max-h-[420px] min-h-[300px] overflow-auto bg-[#0B0D10]">
        {/* Line Number Gutter */}
        <div
          aria-hidden="true"
          className="sticky left-0 z-10 min-w-[3rem] shrink-0 select-none border-r border-[#1A1E24] bg-[#0E1115] py-4 pr-3 pl-2 text-right font-mono text-[13px] leading-6 text-[#4B5563]"
        >
          {Array.from({ length: lineCount }, (_, idx) => (
            <div key={idx}>{idx + 1}</div>
          ))}
        </div>

        {/* Highlighted Layer + Transparent Editable Textarea */}
        <div className="relative flex-1 min-w-max">
          <pre
            aria-hidden="true"
            className="pointer-events-none m-0 min-h-full p-4 font-mono text-[13px] leading-6 whitespace-pre text-[#E5E7EB]"
          >
            {renderHighlightedPython(code)}
          </pre>
          <textarea
            value={code}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={rowCount}
            spellCheck={false}
            placeholder="# Write Python code to execute across mesh workers..."
            className="absolute inset-0 h-full w-full resize-none overflow-hidden bg-transparent p-4 font-mono text-[13px] leading-6 whitespace-pre text-transparent caret-[#B9F046] placeholder:text-[#4B5563] focus:outline-none selection:bg-[#153026]/80"
          />
        </div>
      </div>

      {/* macOS Editor Footer Status Bar */}
      <div className="flex items-center justify-between border-t border-[#1A1E24] bg-[#111419] px-4 py-1.5 font-mono text-[11px] text-[#6B7280]">
        <span>Python 3 · UTF-8 · LF</span>
        <span>
          {lineCount} lines · Spaces: 4 · PEP-8
        </span>
      </div>
    </div>
  );
}
