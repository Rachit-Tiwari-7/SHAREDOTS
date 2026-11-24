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

type PresetType = "matmul" | "pi" | "python" | "wasm";

export function JobStudioPanel({
  rooms,
  workers,
  onJobSubmitted,
  initialRoomId,
  initialToken,
  initialCoordinator,
}: Props) {
  const [preset, setPreset] = useState<PresetType>("matmul");
  const [selectedRoomId, setSelectedRoomId] = useState<string>(initialRoomId || "");
  const [roomToken, setRoomToken] = useState<string>(initialToken || "sec_default");

  // Preset parameters
  const [matrixDim, setMatrixDim] = useState<number>(2048);
  const [samplesCount, setSamplesCount] = useState<number>(20000000);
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
    if (preset === "matmul") {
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

    if (preset === "matmul") {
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
      <div className="machined-silver-card rounded-lg p-6 shadow-sm border border-silver-300">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-silver-200 pb-4">
          <div>
            <h2 className="text-base font-black text-black tracking-tight uppercase flex items-center gap-2">
              <Cpu className="h-5 w-5 text-black" />
              Distributed Job Studio & Compute Playground
            </h2>
            <p className="text-xs font-semibold text-silver-700">
              Dispatch parallel tasks, adjust micro-chunk partitioning, and test work-stealing across your cluster
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span className="font-black text-black uppercase tracking-wider text-[11px]">Target Room:</span>
            <select
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="rounded-md border border-silver-400 bg-white px-3 py-1.5 text-xs font-bold text-black focus:border-black focus:outline-none shadow-xs"
            >
              {rooms.map((r) => (
                <option key={r.roomId} value={r.roomId}>
                  {r.name ? `${r.name} (${r.roomId.slice(0, 8)})` : r.roomId}
                </option>
              ))}
            </select>
            <span className="font-black text-black uppercase tracking-wider text-[11px]">Room Secret:</span>
            <input
              type="text"
              value={roomToken}
              onChange={(e) => setRoomToken(e.target.value)}
              placeholder="sec_..."
              className="w-28 rounded-md border border-silver-400 bg-white px-2.5 py-1.5 font-mono text-[11px] text-black font-bold focus:border-black focus:outline-none shadow-xs"
            />
          </div>
        </div>

        {/* Preset Selector Tabs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 mb-6">
          <button
            type="button"
            onClick={() => setPreset("matmul")}
            className={`flex flex-col items-start rounded-md border p-3.5 text-left transition-all duration-200 ${
              preset === "matmul"
                ? "border-black bg-black text-white shadow-md"
                : "border-silver-300 bg-white/80 text-silver-700 hover:border-silver-400 hover:text-black hover:bg-white"
            }`}
          >
            <span className="font-black text-xs uppercase tracking-tight">Matrix Multiplication</span>
            <span className={`text-[11px] mt-0.5 font-semibold ${preset === "matmul" ? "text-silver-300" : "text-silver-600"}`}>
              NumPy block-partitioned dot
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPreset("pi")}
            className={`flex flex-col items-start rounded-md border p-3.5 text-left transition-all duration-200 ${
              preset === "pi"
                ? "border-black bg-black text-white shadow-md"
                : "border-silver-300 bg-white/80 text-silver-700 hover:border-silver-400 hover:text-black hover:bg-white"
            }`}
          >
            <span className="font-black text-xs uppercase tracking-tight">Monte Carlo Pi</span>
            <span className={`text-[11px] mt-0.5 font-semibold ${preset === "pi" ? "text-silver-300" : "text-silver-600"}`}>
              Stochastic simulation
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPreset("python")}
            className={`flex flex-col items-start rounded-md border p-3.5 text-left transition-all duration-200 ${
              preset === "python"
                ? "border-black bg-black text-white shadow-md"
                : "border-silver-300 bg-white/80 text-silver-700 hover:border-silver-400 hover:text-black hover:bg-white"
            }`}
          >
            <span className="font-black text-xs uppercase tracking-tight">Custom Python</span>
            <span className={`text-[11px] mt-0.5 font-semibold ${preset === "python" ? "text-silver-300" : "text-silver-600"}`}>
              Distributed script or payload
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPreset("wasm")}
            className={`flex flex-col items-start rounded-md border p-3.5 text-left transition-all duration-200 ${
              preset === "wasm"
                ? "border-black bg-black text-white shadow-md"
                : "border-silver-300 bg-white/80 text-silver-700 hover:border-silver-400 hover:text-black hover:bg-white"
            }`}
          >
            <span className="font-black text-xs uppercase tracking-tight">WASM Sandbox</span>
            <span className={`text-[11px] mt-0.5 font-semibold ${preset === "wasm" ? "text-silver-300" : "text-silver-600"}`}>
              Sandboxed Wasmtime kernel
            </span>
          </button>
        </div>

        {/* Preset Parameter Controls */}
        <div className="rounded-md border border-silver-300 bg-white/90 p-5 space-y-4 text-xs shadow-xs">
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
            <div className="space-y-3">
              <label className="block font-black text-black uppercase tracking-wider text-[11px]">Python Execution Snippet:</label>
              <textarea
                value={customCode}
                onChange={(e) => setCustomCode(e.target.value)}
                rows={5}
                className="w-full rounded-md border border-silver-400 bg-neutral-950 p-3 font-mono text-[11px] text-silver-100 focus:border-black focus:outline-none shadow-inner"
              />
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
        <div className="machined-silver-card rounded-lg p-6 space-y-4 shadow-sm border border-silver-300">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-silver-200 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-black text-sm text-black uppercase tracking-tight">
                  {jobDetail?.name || "Active Job"}
                </span>
                <span
                  className={`rounded-md px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                    jobDetail?.status === "completed"
                      ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                      : jobDetail?.status === "failed"
                        ? "bg-rose-100 text-rose-900 border border-rose-300"
                        : "bg-black text-white border border-silver-400 animate-pulse"
                  }`}
                >
                  {jobDetail?.status?.toUpperCase() || "RUNNING"}
                </span>
              </div>
              <div className="font-mono text-[11px] text-silver-700 font-bold mt-0.5">
                Job ID: {activeJobId}
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono">
              <span className="text-silver-700 font-semibold">
                Tasks:{" "}
                <strong className="text-black font-black">
                  {jobDetail?.progress?.completedTasks ?? 0} / {jobDetail?.progress?.totalTasks ?? partitions}
                </strong>
              </span>
              <span className="text-silver-700 font-semibold">
                Progress:{" "}
                <strong className="text-black font-black">{jobDetail?.progress?.percent ?? 0}%</strong>
              </span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-silver-200 border border-silver-400/80">
            <div
              className="h-full bg-black transition-all duration-500 rounded-full"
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
