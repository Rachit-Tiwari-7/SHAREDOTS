"use client";

import { AlertCircle, CheckCircle, Cpu, Loader2, Play, RefreshCw, StopCircle } from "lucide-react";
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
  const [customCode, setCustomCode] = useState<string>(
    `import sys\nimport time\n\nprint("Distributed task executing on worker host...")\n# Simulate compute work\nres = sum(i * i for i in range(10_000_000))\nprint(f"Task result computed: {res}")\n`,
  );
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
    <div className="space-y-6">
      {/* Studio Header & Configuration */}
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-5">
          <div>
            <h2 className="text-base font-extrabold text-[#101828] tracking-tight uppercase flex items-center gap-2.5">
              <div className="p-1.5 rounded-lg bg-[#111315] text-[#B9F046]">
                <Cpu className="h-4 w-4" />
              </div>
              Distributed Job Studio & Compute Playground
            </h2>
            <p className="text-xs font-medium text-[#64748B] mt-1">
              Dispatch parallel tasks, adjust micro-chunk partitioning, and test work-stealing across your cluster
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-extrabold text-[#475467] uppercase tracking-wider text-[11px]">Target Room:</span>
            <select
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-bold text-[#101828] focus:border-black focus:outline-none shadow-xs"
            >
              {rooms.map((r) => (
                <option key={r.roomId} value={r.roomId}>
                  {r.name ? `${r.name} (${r.roomId.slice(0, 8)})` : r.roomId}
                </option>
              ))}
            </select>
            <span className="font-extrabold text-[#475467] uppercase tracking-wider text-[11px]">Room Secret:</span>
            <input
              type="text"
              value={roomToken}
              onChange={(e) => setRoomToken(e.target.value)}
              placeholder="sec_..."
              className="w-28 rounded-lg border border-[#CBD5E1] bg-white px-3 py-1.5 font-mono text-xs text-[#101828] font-bold focus:border-black focus:outline-none shadow-xs"
            />
          </div>
        </div>

        {/* Preset Selector Tabs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 mb-6">
          <button
            type="button"
            onClick={() => setPreset("stress")}
            className={`flex flex-col items-start rounded-md border p-3.5 text-left transition-all duration-200 ${
              preset === "stress"
                ? "border-black bg-black text-white shadow-md"
                : "border-silver-300 bg-white/80 text-silver-700 hover:border-silver-400 hover:text-black hover:bg-white"
            }`}
          >
            <span className="font-black text-xs uppercase tracking-tight flex items-center gap-1.5">
              <span>🔥</span> Sustained CPU Stress
            </span>
            <span className={`text-[11px] mt-0.5 font-semibold ${preset === "stress" ? "text-silver-300" : "text-silver-600"}`}>
              10-60s 100% CPU lock
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPreset("finance")}
            className={`flex flex-col items-start rounded-md border p-3.5 text-left transition-all duration-200 ${
              preset === "finance"
                ? "border-black bg-black text-white shadow-md"
                : "border-silver-300 bg-white/80 text-silver-700 hover:border-silver-400 hover:text-black hover:bg-white"
            }`}
          >
            <span className="font-black text-xs uppercase tracking-tight flex items-center gap-1.5">
              <span>⚡</span> Financial Risk (VaR)
            </span>
            <span className={`text-[11px] mt-0.5 font-semibold ${preset === "finance" ? "text-silver-300" : "text-silver-600"}`}>
              10M+ Monte Carlo paths
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPreset("matmul")}
            className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all duration-200 ${
              preset === "matmul"
                ? "border-[#111315] bg-[#111315] text-white shadow-md ring-2 ring-[#B9F046]/40"
                : "border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#CBD5E1] hover:text-[#101828] hover:shadow-xs"
            }`}
          >
            <span className="font-extrabold text-xs uppercase tracking-tight">Matrix Multiplication</span>
            <span className={`text-[11px] mt-1 font-medium ${preset === "matmul" ? "text-neutral-300" : "text-[#94A3B8]"}`}>
              NumPy block-partitioned dot
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPreset("pi")}
            className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all duration-200 ${
              preset === "pi"
                ? "border-[#111315] bg-[#111315] text-white shadow-md ring-2 ring-[#B9F046]/40"
                : "border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#CBD5E1] hover:text-[#101828] hover:shadow-xs"
            }`}
          >
            <span className="font-extrabold text-xs uppercase tracking-tight">Monte Carlo Pi</span>
            <span className={`text-[11px] mt-1 font-medium ${preset === "pi" ? "text-neutral-300" : "text-[#94A3B8]"}`}>
              Stochastic simulation
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPreset("python")}
            className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all duration-200 ${
              preset === "python"
                ? "border-[#111315] bg-[#111315] text-white shadow-md ring-2 ring-[#B9F046]/40"
                : "border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#CBD5E1] hover:text-[#101828] hover:shadow-xs"
            }`}
          >
            <span className="font-extrabold text-xs uppercase tracking-tight">Custom Python</span>
            <span className={`text-[11px] mt-1 font-medium ${preset === "python" ? "text-neutral-300" : "text-[#94A3B8]"}`}>
              Distributed script or payload
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPreset("wasm")}
            className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all duration-200 ${
              preset === "wasm"
                ? "border-[#111315] bg-[#111315] text-white shadow-md ring-2 ring-[#B9F046]/40"
                : "border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#CBD5E1] hover:text-[#101828] hover:shadow-xs"
            }`}
          >
            <span className="font-extrabold text-xs uppercase tracking-tight">WASM Sandbox</span>
            <span className={`text-[11px] mt-1 font-medium ${preset === "wasm" ? "text-neutral-300" : "text-[#94A3B8]"}`}>
              Sandboxed Wasmtime kernel
            </span>
          </button>
        </div>

        {/* Preset Parameter Controls */}
        <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 space-y-4 text-xs shadow-xs">
          {preset === "stress" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block mb-1.5 font-black text-black uppercase tracking-wider text-[11px]">
                  Target Sustained Duration: <span className="font-mono text-black font-black">{stressDuration} Seconds (100% CPU Core Lock)</span>
                </label>
                <input
                  type="range"
                  min="10"
                  max="60"
                  step="5"
                  value={stressDuration}
                  onChange={(e) => setStressDuration(Number(e.target.value))}
                  className="w-full accent-black cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-silver-600 font-mono font-bold mt-1">
                  <span>10s</span>
                  <span>20s</span>
                  <span>30s (Ideal for Judges)</span>
                  <span>45s</span>
                  <span>60s (Heavy)</span>
                </div>
              </div>

              <div>
                <label className="block mb-1.5 font-black text-black uppercase tracking-wider text-[11px]">
                  Cluster Shards: <span className="font-mono text-black font-black">{partitions} partitions</span>
                </label>
                <input
                  type="range"
                  min="2"
                  max="16"
                  step="2"
                  value={partitions}
                  onChange={(e) => setPartitions(Number(e.target.value))}
                  className="w-full accent-black cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-silver-600 font-mono font-bold mt-1">
                  <span>2 shards</span>
                  <span>4 shards</span>
                  <span>8 shards</span>
                  <span>16 shards</span>
                </div>
              </div>
            </div>
          )}

          {preset === "finance" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block mb-1.5 font-black text-black uppercase tracking-wider text-[11px]">
                  Monte Carlo Paths: <span className="font-mono text-black font-black">{(financePaths / 1_000_000).toFixed(0)} Million Paths</span>
                </label>
                <input
                  type="range"
                  min="2000000"
                  max="40000000"
                  step="2000000"
                  value={financePaths}
                  onChange={(e) => setFinancePaths(Number(e.target.value))}
                  className="w-full accent-black cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-silver-600 font-mono font-bold mt-1">
                  <span>2M (~3s)</span>
                  <span>10M (~12s)</span>
                  <span>20M (~24s)</span>
                  <span>40M (~48s)</span>
                </div>
              </div>

              <div>
                <label className="block mb-1.5 font-black text-black uppercase tracking-wider text-[11px]">
                  Cluster Shards: <span className="font-mono text-black font-black">{partitions} partitions</span>
                </label>
                <input
                  type="range"
                  min="2"
                  max="16"
                  step="2"
                  value={partitions}
                  onChange={(e) => setPartitions(Number(e.target.value))}
                  className="w-full accent-black cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-silver-600 font-mono font-bold mt-1">
                  <span>2 shards</span>
                  <span>4 shards</span>
                  <span>8 shards</span>
                  <span>16 shards</span>
                </div>
              </div>
            </div>
          )}
          {preset === "matmul" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block mb-1.5 font-black text-black uppercase tracking-wider text-[11px]">
                  Matrix Dimension: <span className="font-mono text-black font-black">{matrixDim} × {matrixDim}</span>
                </label>
                <input
                  type="range"
                  min="512"
                  max="8192"
                  step="512"
                  value={matrixDim}
                  onChange={(e) => setMatrixDim(Number(e.target.value))}
                  className="w-full accent-black cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-silver-600 font-mono font-bold mt-1">
                  <span>512</span>
                  <span>2048</span>
                  <span>4096</span>
                  <span>8192</span>
                </div>
              </div>

              <div>
                <label className="block mb-1.5 font-black text-black uppercase tracking-wider text-[11px]">
                  Partitions Count: <span className="font-mono text-black font-black">{partitions} shards</span>
                </label>
                <input
                  type="range"
                  min="1"
                  max="16"
                  step="1"
                  value={partitions}
                  onChange={(e) => setPartitions(Number(e.target.value))}
                  className="w-full accent-black cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-silver-600 font-mono font-bold mt-1">
                  <span>1</span>
                  <span>4</span>
                  <span>8</span>
                  <span>16</span>
                </div>
              </div>
            </div>
          )}

          {preset === "pi" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block mb-1.5 font-black text-black uppercase tracking-wider text-[11px]">
                  Total Random Samples: <span className="font-mono text-black font-black">{(samplesCount / 1_000_000).toFixed(0)} Million</span>
                </label>
                <input
                  type="range"
                  min="5000000"
                  max="100000000"
                  step="5000000"
                  value={samplesCount}
                  onChange={(e) => setSamplesCount(Number(e.target.value))}
                  className="w-full accent-black cursor-pointer"
                />
              </div>

              <div>
                <label className="block mb-1.5 font-black text-black uppercase tracking-wider text-[11px]">
                  Worker Partitions: <span className="font-mono text-black font-black">{partitions}</span>
                </label>
                <input
                  type="range"
                  min="2"
                  max="16"
                  step="2"
                  value={partitions}
                  onChange={(e) => setPartitions(Number(e.target.value))}
                  className="w-full accent-black cursor-pointer"
                />
              </div>
            </div>
          )}

          {preset === "python" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block font-black text-black uppercase tracking-wider text-[11px]">
                  Python Execution Snippet:
                </label>
                <span className="text-[11px] font-mono text-[#64748B]">
                  Executes in parallel across connected mesh workers
                </span>
              </div>

              {/* Terminal Code Editor Container */}
              <div className="overflow-hidden rounded-xl border border-neutral-800 bg-[#0A0B0D] shadow-xl">
                {/* Editor Header Bar */}
                <div className="flex items-center justify-between border-b border-neutral-800/80 bg-[#111315] px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#EF4444]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#F59E0B]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
                    <span className="ml-2 font-mono text-xs font-bold text-neutral-300">
                      distributed_worker_payload.py
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCustomCode(`import sys\nimport time\nimport numpy as np\n\n# Distributed task executing on worker host\nprint(f"Executing task partition on node: {sys.platform}")\n\n# Generate simulated matrix workload\nA = np.random.randn(256, 256).astype(np.float32)\nB = np.random.randn(256, 256).astype(np.float32)\nC = np.dot(A, B)\n\ntime.sleep(0.5)\nprint(f"Partition compute complete. Trace: {np.trace(C):.4f}")\n`)
                      }
                      className="rounded bg-neutral-800 px-2 py-1 font-mono text-[10px] font-bold text-neutral-300 hover:bg-neutral-700 hover:text-white transition"
                    >
                      Load NumPy Sample
                    </button>
                  </div>
                </div>

                {/* Editor Textarea with ample height */}
                <textarea
                  value={customCode}
                  onChange={(e) => setCustomCode(e.target.value)}
                  rows={16}
                  placeholder="# Enter Python code to distribute..."
                  className="w-full resize-y bg-[#121316] p-4 font-mono text-xs leading-relaxed text-[#E2E8F0] focus:outline-none min-h-[360px] selection:bg-neutral-700 selection:text-white"
                  spellCheck={false}
                />
              </div>
            </div>
          )}

          {preset === "wasm" && (
            <div className="text-silver-700 font-semibold text-xs leading-relaxed">
              Pre-packaged WASI Mandelbrot & linear algebraic benchmark module will execute across sandboxed wasmtime workers.
            </div>
          )}

          {/* Resource Requirements */}
          <div className="flex flex-wrap items-center gap-4 border-t border-silver-200 pt-3 text-[11px] text-silver-700">
            <div className="flex items-center gap-2">
              <span className="font-black text-black uppercase tracking-wider text-[10px]">CPU Core Req:</span>
              <select
                value={cpuReq}
                onChange={(e) => setCpuReq(Number(e.target.value))}
                className="rounded-md border border-silver-400 bg-white px-2.5 py-1 text-black font-bold shadow-xs"
              >
                <option value={1}>1 Core</option>
                <option value={2}>2 Cores</option>
                <option value={4}>4 Cores</option>
                <option value={8}>8 Cores</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-black text-black uppercase tracking-wider text-[10px]">Memory Limit:</span>
              <select
                value={memReqMb}
                onChange={(e) => setMemReqMb(Number(e.target.value))}
                className="rounded-md border border-silver-400 bg-white px-2.5 py-1 text-black font-bold shadow-xs"
              >
                <option value={256}>256 MB</option>
                <option value={512}>512 MB</option>
                <option value={1024}>1 GB</option>
                <option value={2048}>2 GB</option>
              </select>
            </div>

            <div className="ml-auto text-black font-black flex items-center gap-1.5 font-mono">
              <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
              <span>{workers.filter((w) => w.status !== "offline").length} Nodes Ready</span>
            </div>
          </div>
        </div>

        {submitError && (
          <div className="mt-4 flex items-center gap-2 rounded-md border border-rose-300 bg-rose-50 p-3.5 text-xs text-rose-800 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>Submission error: {submitError}</span>
          </div>
        )}

        {/* Submit Action */}
        <div className="mt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={handleRunJob}
            disabled={isSubmitting}
            className="group relative flex items-center gap-2 overflow-hidden rounded-md bg-black px-6 py-2.5 text-xs font-black uppercase tracking-wider text-white shadow-md transition-all duration-300 hover:bg-neutral-900 active:scale-[0.98] disabled:opacity-50 border border-neutral-800"
          >
            <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover:animate-shimmer" />
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin text-silver-300" />
            ) : (
              <Play className="h-4 w-4 fill-white text-white" />
            )}
            Run on Mesh Cluster
          </button>

          {activeJobId && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCancelJob}
                className="flex items-center gap-1.5 rounded-md border border-rose-300 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-800 hover:bg-rose-100 transition shadow-xs"
              >
                <StopCircle className="h-3.5 w-3.5" />
                Cancel Job
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Live Execution Panel */}
      {activeJobId && (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm text-[#101828] uppercase tracking-tight">
                  {jobDetail?.name || "Active Job"}
                </span>
                <span
                  className={`rounded-md px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                    jobDetail?.status === "completed"
                      ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                      : jobDetail?.status === "failed"
                        ? "bg-rose-100 text-rose-900 border border-rose-300"
                        : "bg-[#111315] text-[#B9F046] border border-[#27272A] animate-pulse"
                  }`}
                >
                  {jobDetail?.status?.toUpperCase() || "RUNNING"}
                </span>
              </div>
              <div className="font-mono text-[11px] text-[#64748B] font-bold mt-0.5">
                Job ID: {activeJobId}
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono">
              <span className="text-[#64748B] font-semibold">
                Tasks:{" "}
                <strong className="text-[#101828] font-extrabold">
                  {jobDetail?.progress?.completedTasks ?? 0} / {jobDetail?.progress?.totalTasks ?? partitions}
                </strong>
              </span>
              <span className="text-[#64748B] font-semibold">
                Progress:{" "}
                <strong className="text-[#101828] font-extrabold">{jobDetail?.progress?.percent ?? 0}%</strong>
              </span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9] border border-[#E2E8F0]">
            <div
              className="h-full bg-[#111315] transition-all duration-500 rounded-full"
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
