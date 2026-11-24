"use client";

import { AlertCircle, CheckCircle2, Clock, Network, Play, RotateCcw, StopCircle, Terminal, Layers } from "lucide-react";
import { useEffect, useState } from "react";
import { formatDuration } from "@/lib/format";
import type { LiveJob, LiveJobLog, LiveWorker } from "@/lib/types";
import { JobLogsViewer } from "./JobLogsViewer";

interface Props {
  workers: LiveWorker[];
  jobs: LiveJob[];
}

export function JobsTopologyPanel({ workers, jobs }: Props) {
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [logs, setLogs] = useState<LiveJobLog[]>([]);
  const [cancellingJobId, setCancellingJobId] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedJobId) {
      setLogs([]);
      return;
    }
    let active = true;
    const loadLogs = async () => {
      try {
        const res = await fetch(`/api/coordinator/jobs/${encodeURIComponent(selectedJobId)}/logs`);
        if (res.ok && active) {
          const data = (await res.json()) as { logs: LiveJobLog[] };
          setLogs(data.logs ?? []);
        }
      } catch {
        // ignore transient poll error
      }
    };
    void loadLogs();
    const timer = setInterval(() => void loadLogs(), 2000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [selectedJobId]);

  const handleCancel = async (jobId: string, roomId?: string) => {
    setCancellingJobId(jobId);
    try {
      await fetch(`/api/coordinator/jobs/${encodeURIComponent(jobId)}/cancel`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          roomId: roomId ?? "default-room",
          reason: "User cancelled from Dashboard",
        }),
      });
    } catch {
      // ignore
    } finally {
      setCancellingJobId(null);
    }
  };

  const selectedJob = jobs.find((j) => j.jobId === selectedJobId);

  const width = 680;
  const height = 240;
  const cx = width / 2;
  const cy = height / 2;
  const radius = 86;

  return (
    <div className="space-y-6">
      {/* 1. Network Topology Canvas */}
      <div className="silver-card rounded-2xl p-6 shadow-md border border-silver-300">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-black tracking-tight flex items-center gap-2">
              <Network className="h-4 w-4" />
              Live Mesh Topology & Distributed Work-Stealing
            </h2>
            <p className="text-xs text-silver-600">
              Coordinator control plane dynamically routing micro-chunk leases to registered peer nodes
            </p>
          </div>
          <div className="flex gap-3 text-[11px] font-mono font-semibold">
            <span className="flex items-center gap-1.5 text-black">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-ping" /> online
            </span>
            <span className="flex items-center gap-1.5 text-black">
              <span className="inline-block h-2 w-2 rounded-full bg-black animate-pulse" /> computing
            </span>
            <span className="flex items-center gap-1.5 text-silver-500">
              <span className="inline-block h-2 w-2 rounded-full bg-silver-400" /> offline
            </span>
          </div>
        </div>

        <div className="flex justify-center overflow-x-auto rounded-xl border border-silver-300 bg-white/70 shadow-inner p-3">
          <svg viewBox={`0 0 ${width} ${height}`} className="h-56 w-full max-w-[680px]">
            {/* Background subtle radial rings */}
            <circle cx={cx} cy={cy} r={radius * 2.1} fill="none" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="4 4" />
            <circle cx={cx} cy={cy} r={radius * 1.3} fill="none" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 3" />

            {workers.map((w, idx) => {
              const angle = (idx / Math.max(1, workers.length)) * Math.PI * 2 - Math.PI / 2;
              const wx = cx + Math.cos(angle) * (radius * 2.1);
              const wy = cy + Math.sin(angle) * radius;
              const isBusy = w.status === "busy";
              const isOnline = w.status === "online";
              const stroke = isBusy ? "#000000" : isOnline ? "#059669" : "#94A3B8";

              return (
                <g key={w.workerId} className="transition-all duration-300">
                  <line
                    x1={cx}
                    y1={cy}
                    x2={wx}
                    y2={wy}
                    stroke={stroke}
                    strokeWidth={isBusy ? 2.5 : 1.5}
                    strokeDasharray={isBusy ? "5 3" : undefined}
                    className={isBusy ? "animate-pulse" : undefined}
                  />
                  <circle cx={wx} cy={wy} r={20} fill="#FFFFFF" stroke={stroke} strokeWidth={2.5} />
                  <text
                    x={wx}
                    y={wy + 4}
                    textAnchor="middle"
                    fill="#000000"
                    fontSize="10"
                    fontWeight="bold"
                    fontFamily="monospace"
                  >
                    {w.capabilities.cpu.cores}C
                  </text>
                  <text
                    x={wx}
                    y={wy + 32}
                    textAnchor="middle"
                    fill="#334155"
                    fontSize="10"
                    fontWeight="600"
                    fontFamily="monospace"
                  >
                    {w.capabilities.hostname || w.workerId.slice(0, 12)}
                  </text>
                </g>
              );
            })}

            {/* Central Coordinator Node - Deep Onyx Black with Silver Halo */}
            <circle cx={cx} cy={cy} r={32} fill="#09090B" stroke="#000000" strokeWidth={2} />
            <circle cx={cx} cy={cy} r={36} fill="none" stroke="#94A3B8" strokeWidth={1} strokeDasharray="2 2" className="animate-spin" />
            <text
              x={cx}
              y={cy - 2}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="10"
              fontWeight="800"
              letterSpacing="0.05em"
            >
              COORD
            </text>
            <text
              x={cx}
              y={cy + 12}
              textAnchor="middle"
              fill="#CBD5E1"
              fontSize="9"
              fontFamily="monospace"
            >
              MESH P2P
            </text>
          </svg>
        </div>
      </div>

      {/* 2. Jobs Execution History */}
      <div className="silver-card rounded-2xl p-6 shadow-md border border-silver-300">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-black tracking-tight flex items-center gap-2">
              <Layers className="h-4 w-4" />
              Distributed Jobs & Workload Execution
            </h2>
            <p className="text-xs text-silver-600">
              Micro-chunk partition DAGs submitted across your multi-device cluster
            </p>
          </div>
          <span className="rounded-full bg-black text-white px-2.5 py-0.5 font-mono text-xs font-semibold">
            {jobs.length} job{jobs.length !== 1 ? "s" : ""}
          </span>
        </div>

        {jobs.length === 0 ? (
          <p className="text-xs font-medium text-silver-600 py-3">
            No jobs submitted yet. Dispatch a workload via the{" "}
            <span className="font-bold text-black">Job Studio</span> tab, Python SDK, or CLI.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-silver-300 text-black font-bold uppercase tracking-wider">
                  <th className="py-2.5 pr-3">Job</th>
                  <th className="py-2.5 pr-3">Runtime / Strategy</th>
                  <th className="py-2.5 pr-3">Status</th>
                  <th className="py-2.5 pr-3">Progress</th>
                  <th className="py-2.5 pr-3">Duration</th>
                  <th className="py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-silver-200/80 font-mono">
                {jobs.map((j) => {
                  const duration =
                    j.completedAt && j.startedAt
                      ? j.completedAt - j.startedAt
                      : j.startedAt
                        ? Date.now() - j.startedAt
                        : null;
                  const isDone = j.status === "completed";
                  const isFail = j.status === "failed";
                  const isRunning = j.status === "running" || j.status === "pending";

                  return (
                    <tr key={j.jobId} className="hover:bg-white/60 transition-colors">
                      <td className="py-3 pr-3">
                        <div className="font-bold text-black">{j.name}</div>
                        <div className="text-[11px] text-silver-500">{j.jobId}</div>
                      </td>
                      <td className="py-3 pr-3 text-silver-800">
                        {j.runtime} / {j.strategy}
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                            isDone
                              ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                              : isFail
                                ? "bg-rose-100 text-rose-900 border border-rose-300"
                                : "bg-black text-white border border-silver-400 animate-pulse"
                          }`}
                        >
                          {j.status.toUpperCase()}
                        </span>
                        {j.errorMessage && (
                          <div className="max-w-xs truncate font-sans text-[11px] text-rose-600 mt-0.5">
                            {j.errorMessage}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-3 font-semibold text-black">
                        {j.progress.completedTasks}/{j.progress.totalTasks} ({j.progress.percent}%)
                      </td>
                      <td className="py-3 pr-3 text-silver-700 font-medium">
                        {formatDuration(duration)}
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedJobId(selectedJobId === j.jobId ? null : j.jobId)
                            }
                            className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                              selectedJobId === j.jobId
                                ? "bg-black text-white shadow-sm"
                                : "bg-white border border-silver-300 text-black hover:bg-silver-100"
                            }`}
                          >
                            {selectedJobId === j.jobId ? "Hide DAG" : "Inspect DAG"}
                          </button>

                          {isRunning && (
                            <button
                              type="button"
                              onClick={() => handleCancel(j.jobId, j.roomId)}
                              disabled={cancellingJobId === j.jobId}
                              className="rounded-lg border border-rose-300 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-50"
                              title="Cancel Job"
                            >
                              <StopCircle className="h-3 w-3 inline mr-1" />
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Selected Job DAG Visualization & Live Log Streamer */}
        {selectedJobId && selectedJob && (
          <div className="mt-6 rounded-2xl border border-silver-300 bg-white/80 p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-silver-200 pb-3">
              <div>
                <span className="font-bold text-xs text-black">
                  Partition DAG Topology: {selectedJob.name}
                </span>
                <span className="font-mono text-[11px] text-silver-600 ml-2">
                  ({selectedJob.jobId})
                </span>
              </div>
              <div className="text-xs text-silver-700 font-mono">
                Strategy: <strong className="text-black">{selectedJob.strategy}</strong> │ Tasks:{" "}
                <strong className="text-black">
                  {selectedJob.progress.completedTasks}/{selectedJob.progress.totalTasks}
                </strong>
              </div>
            </div>

            {/* Live DAG Partition Matrix */}
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-silver-600 mb-2">
                Partition Allocations & Dynamic Stealing:
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                {Array.from({ length: Math.max(1, selectedJob.progress.totalTasks) }).map((_, idx) => {
                  const isDone = idx < selectedJob.progress.completedTasks;
                  const isRunning = !isDone && selectedJob.status === "running";
                  const assignedWorker = workers[idx % Math.max(1, workers.length)]?.workerId?.slice(0, 8) || "auto";

                  return (
                    <div
                      key={idx}
                      className={`rounded-xl border p-2.5 text-center text-[10px] font-mono transition-all duration-200 ${
                        isDone
                          ? "border-emerald-300 bg-emerald-50 text-emerald-950 font-bold"
                          : isRunning
                            ? "border-black bg-black text-white animate-pulse font-bold shadow-sm"
                            : "border-silver-300 bg-silver-100 text-silver-600"
                      }`}
                    >
                      <div className="font-extrabold">Shard #{idx + 1}</div>
                      <div className="text-[9px] text-silver-500 mt-0.5">Worker: {assignedWorker}</div>
                      <div className="mt-1 font-semibold">
                        {isDone ? "✔ Completed" : isRunning ? "⟳ Processing" : "Queued"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Embedded Live Terminal Log Streamer */}
            <JobLogsViewer logs={logs} jobId={selectedJobId} />
          </div>
        )}
      </div>
    </div>
  );
}
