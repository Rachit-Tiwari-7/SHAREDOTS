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

  const generateJobSpec = () => {
    if (preset === "matmul") {
      const shardTasks = Array.from({ length: partitions }, (_, idx) => ({
        index: idx,
        name: `matmul-shard-${idx + 1}`,
        entrypoint: "matrix_worker.py",
        args: [
          "--dim",
          String(matrixDim),
          "--partition",
          String(idx),
          "--total-partitions",
          String(partitions),
        ],
        env: {},
        inputs: [],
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
        entrypoint: "matrix_worker.py",
        args: ["--dim", String(matrixDim), "--partitions", String(partitions)],
        tasks: shardTasks,
        timeoutSec: 300,
      };
    }

    if (preset === "pi") {
      const samplesPerShard = Math.floor(samplesCount / partitions);
      const shardTasks = Array.from({ length: partitions }, (_, idx) => ({
        index: idx,
        name: `pi-shard-${idx + 1}`,
        entrypoint: "monte_carlo_pi.py",
        args: [
          "--samples",
          String(samplesPerShard),
          "--shard",
          String(idx),
          "--total-shards",
          String(partitions),
        ],
        env: {},
        inputs: [],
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
        entrypoint: "monte_carlo_pi.py",
        args: ["--samples", String(samplesCount), "--partitions", String(partitions)],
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
      entrypoint: "run.py",
      args: ["-c", customCode, "--shard", String(idx)],
      env: {},
      inputs: [],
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
      entrypoint: "run.py",
      args: ["-c", customCode],
      tasks: shardTasks,
      timeoutSec: 300,
    };
  };

  const handleRunJob = async () => {
    setIsSubmitting(true);
    setSubmitError(null);
    setJobLogs([]);

    const currentRoom = selectedRoomId || (rooms[0]?.roomId ?? "default-room");
    const spec = generateJobSpec();

    try {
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
      <div className="rounded-lg border border-slate-800/90 bg-navy-900 p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-100 flex items-center gap-2">
              <Cpu className="h-5 w-5 text-blue-400" />
              Distributed Job Studio & Compute Playground
            </h2>
            <p className="text-xs text-slate-400">
              Submit, partition, and monitor high-throughput computations across your mesh nodes
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <span className="text-slate-400">Target Room:</span>
            <select
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="rounded border border-slate-700 bg-navy-950 px-2.5 py-1 text-slate-200 focus:border-blue-500 focus:outline-none"
            >
              {rooms.map((r) => (
                <option key={r.roomId} value={r.roomId}>
                  {r.name ? `${r.name} (${r.roomId.slice(0, 8)})` : r.roomId}
                </option>
              ))}
            </select>
            <span className="text-slate-400">Room Secret:</span>
            <input
              type="text"
              value={roomToken}
              onChange={(e) => setRoomToken(e.target.value)}
              placeholder="sec_..."
              className="w-28 rounded border border-slate-700 bg-navy-950 px-2 py-0.5 font-mono text-[11px] text-slate-200 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Preset Selector Tabs */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 mb-6">
          <button
            type="button"
            onClick={() => setPreset("matmul")}
            className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition ${
              preset === "matmul"
                ? "border-blue-500 bg-blue-500/10 text-blue-300"
                : "border-slate-800 bg-navy-950 text-slate-400 hover:border-slate-700 hover:text-slate-200"
            }`}
          >
            <span className="font-semibold text-xs text-slate-200">Matrix Multiplication</span>
            <span className="text-[11px] text-slate-400">NumPy blocked block-matrix dot</span>
          </button>

          <button
            type="button"
            onClick={() => setPreset("pi")}
            className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition ${
              preset === "pi"
                ? "border-blue-500 bg-blue-500/10 text-blue-300"
                : "border-slate-800 bg-navy-950 text-slate-400 hover:border-slate-700 hover:text-slate-200"
            }`}
          >
            <span className="font-semibold text-xs text-slate-200">Monte Carlo Pi</span>
            <span className="text-[11px] text-slate-400">Stochastic numerical estimation</span>
          </button>

          <button
            type="button"
            onClick={() => setPreset("python")}
            className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition ${
              preset === "python"
                ? "border-blue-500 bg-blue-500/10 text-blue-300"
                : "border-slate-800 bg-navy-950 text-slate-400 hover:border-slate-700 hover:text-slate-200"
            }`}
          >
            <span className="font-semibold text-xs text-slate-200">Custom Python</span>
            <span className="text-[11px] text-slate-400">Arbitrary script or payload</span>
          </button>

          <button
            type="button"
            onClick={() => setPreset("wasm")}
            className={`flex flex-col items-start rounded-lg border p-3.5 text-left transition ${
              preset === "wasm"
                ? "border-blue-500 bg-blue-500/10 text-blue-300"
                : "border-slate-800 bg-navy-950 text-slate-400 hover:border-slate-700 hover:text-slate-200"
            }`}
          >
            <span className="font-semibold text-xs text-slate-200">WASM Sandbox</span>
            <span className="text-[11px] text-slate-400">Deterministic WASI binary</span>
          </button>
        </div>

        {/* Preset Parameter Controls */}
        <div className="rounded-lg border border-slate-800 bg-navy-950 p-4 space-y-4 text-xs">
          {preset === "matmul" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block mb-1 text-slate-300 font-medium">
                  Matrix Dimension: <span className="text-blue-400 font-mono">{matrixDim} × {matrixDim}</span>
                </label>
                <input
                  type="range"
                  min="512"
                  max="8192"
                  step="512"
                  value={matrixDim}
                  onChange={(e) => setMatrixDim(Number(e.target.value))}
                  className="w-full accent-blue-500"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                  <span>512</span>
                  <span>2048</span>
                  <span>4096</span>
                  <span>8192</span>
                </div>
              </div>

              <div>
                <label className="block mb-1 text-slate-300 font-medium">
                  Partitions Count: <span className="text-blue-400 font-mono">{partitions} shards</span>
                </label>
                <input
                  type="range"
                  min="1"
                  max="16"
                  step="1"
                  value={partitions}
                  onChange={(e) => setPartitions(Number(e.target.value))}
                  className="w-full accent-blue-500"
                />
                <div className="flex justify-between text-[10px] text-slate-500 font-mono mt-1">
                  <span>1</span>
                  <span>4</span>
                  <span>8</span>
                  <span>16</span>
                </div>
              </div>
            </div>
          )}

          {preset === "pi" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block mb-1 text-slate-300 font-medium">
                  Total Random Samples: <span className="text-blue-400 font-mono">{(samplesCount / 1_000_000).toFixed(0)} Million</span>
                </label>
                <input
                  type="range"
                  min="5000000"
                  max="100000000"
                  step="5000000"
                  value={samplesCount}
                  onChange={(e) => setSamplesCount(Number(e.target.value))}
                  className="w-full accent-blue-500"
                />
              </div>

              <div>
                <label className="block mb-1 text-slate-300 font-medium">
                  Worker Partitions: <span className="text-blue-400 font-mono">{partitions}</span>
                </label>
                <input
                  type="range"
                  min="2"
                  max="16"
                  step="2"
                  value={partitions}
                  onChange={(e) => setPartitions(Number(e.target.value))}
                  className="w-full accent-blue-500"
                />
              </div>
            </div>
          )}

          {preset === "python" && (
            <div className="space-y-3">
              <label className="block text-slate-300 font-medium">Python Execution Snippet:</label>
              <textarea
                value={customCode}
                onChange={(e) => setCustomCode(e.target.value)}
                rows={5}
                className="w-full rounded border border-slate-700 bg-navy-900 p-2.5 font-mono text-[11px] text-slate-200 focus:border-blue-500 focus:outline-none"
              />
            </div>
          )}

          {preset === "wasm" && (
            <div className="text-slate-400 text-xs">
              Pre-packaged WASI Mandelbrot & linear algebraic benchmark module will execute across sandboxed wasmtime workers.
            </div>
          )}

          {/* Resource Requirements */}
          <div className="flex flex-wrap items-center gap-4 border-t border-slate-800 pt-3 text-[11px] text-slate-400">
            <div className="flex items-center gap-2">
              <span>CPU Core Req:</span>
              <select
                value={cpuReq}
                onChange={(e) => setCpuReq(Number(e.target.value))}
                className="rounded border border-slate-700 bg-navy-900 px-2 py-0.5 text-slate-200"
              >
                <option value={1}>1 Core</option>
                <option value={2}>2 Cores</option>
                <option value={4}>4 Cores</option>
                <option value={8}>8 Cores</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <span>Memory Limit:</span>
              <select
                value={memReqMb}
                onChange={(e) => setMemReqMb(Number(e.target.value))}
                className="rounded border border-slate-700 bg-navy-900 px-2 py-0.5 text-slate-200"
              >
                <option value={256}>256 MB</option>
                <option value={512}>512 MB</option>
                <option value={1024}>1 GB</option>
                <option value={2048}>2 GB</option>
              </select>
            </div>

            <div className="ml-auto text-emerald-400 flex items-center gap-1.5 font-mono">
              <CheckCircle className="h-3.5 w-3.5" />
              <span>{workers.filter((w) => w.status !== "offline").length} Nodes Ready</span>
            </div>
          </div>
        </div>

        {submitError && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>Submission error: {submitError}</span>
          </div>
        )}

        {/* Submit Action */}
        <div className="mt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={handleRunJob}
            disabled={isSubmitting}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white shadow-lg shadow-blue-500/20 transition hover:bg-blue-500 disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4 fill-white" />
            )}
            Run on Mesh Cluster
          </button>

          {activeJobId && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCancelJob}
                className="flex items-center gap-1 rounded-lg border border-rose-700/60 bg-rose-950/30 px-3 py-1.5 text-xs font-medium text-rose-300 hover:border-rose-500"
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
        <div className="rounded-lg border border-slate-800/90 bg-navy-900 p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-slate-100">
                  {jobDetail?.name || "Active Job"}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold ${
                    jobDetail?.status === "completed"
                      ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                      : jobDetail?.status === "failed"
                        ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                        : "bg-blue-500/20 text-blue-300 border border-blue-500/40 animate-pulse"
                  }`}
                >
                  {jobDetail?.status?.toUpperCase() || "RUNNING"}
                </span>
              </div>
              <div className="font-mono text-[11px] text-slate-400 mt-0.5">
                ID: {activeJobId}
              </div>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono">
              <span className="text-slate-400">
                Tasks:{" "}
                <strong className="text-white">
                  {jobDetail?.progress?.completedTasks ?? 0} / {jobDetail?.progress?.totalTasks ?? partitions}
                </strong>
              </span>
              <span className="text-slate-400">
                Progress:{" "}
                <strong className="text-blue-400">{jobDetail?.progress?.percent ?? 0}%</strong>
              </span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="h-2 w-full overflow-hidden rounded-full bg-navy-950">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-300"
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
