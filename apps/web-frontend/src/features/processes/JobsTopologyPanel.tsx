"use client";

import { AlertCircle, CheckCircle2, Clock, Network, Play, RotateCcw, StopCircle, Terminal, Layers } from "lucide-react";
import { useEffect, useState } from "react";
import { formatDuration } from "@/lib/format";
import type { LiveJob, LiveJobLog, LiveWorker } from "@/lib/types";
import { WorkerProcessInspector } from "@/features/overview";
import { JobLogsViewer } from "./JobLogsViewer";

interface Props {
  workers: LiveWorker[];
  jobs: LiveJob[];
}

export function JobsTopologyPanel({ workers, jobs }: Props) {
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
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

  const width = 760;
  const height = 340;
  const cx = width / 2;
  const cy = height / 2;
  const radius = 112;

  return (
    <div className="space-y-6">
      {/* 1. Network Topology Canvas */}
      <div className="machined-silver-card rounded-lg p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-black text-black tracking-tight uppercase flex items-center gap-2">
              <Network className="h-4 w-4" />
              Live Mesh Topology & Distributed Work-Stealing
            </h2>
            <p className="hidden md:block text-xs font-semibold text-silver-700">
              Coordinator control plane dynamically routing micro-chunk leases to registered peer nodes
            </p>
          </div>
          <div className="flex gap-3 text-[11px] font-mono font-bold">
            <span className="flex items-center gap-1.5 text-black">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500 animate-ping" /> online
            </span>
            <span className="flex items-center gap-1.5 text-black">
              <span className="inline-block h-2 w-2 rounded-full bg-black animate-pulse" /> computing
            </span>
            <span className="flex items-center gap-1.5 text-silver-600">
              <span className="inline-block h-2 w-2 rounded-full bg-silver-500" /> offline
            </span>
          </div>
        </div>

        <div className="flex justify-center overflow-x-auto rounded-md border border-silver-400 bg-silver-100 shadow-inner p-3 sm:p-4">
          <svg viewBox={`0 0 ${width} ${height}`} className="h-[220px] sm:h-[290px] lg:h-[340px] w-full max-w-[820px]">
            {/* Background subtle radial rings */}
            <circle cx={cx} cy={cy} r={radius * 1.45} fill="none" stroke="#C2C7CC" strokeWidth="1" strokeDasharray="3 3" />
            <circle cx={cx} cy={cy} r={radius} fill="none" stroke="#C2C7CC" strokeWidth="1" strokeDasharray="2 2" />

            {workers.map((w, idx) => {
              const angle = (idx / Math.max(1, workers.length)) * Math.PI * 2 - Math.PI / 2;
              const wx = cx + Math.cos(angle) * (radius * 1.45);
              const wy = cy + Math.sin(angle) * radius;
              const isBusy = w.status === "busy";
              const isOnline = w.status === "online";
              const stroke = isBusy ? "#000000" : isOnline ? "#059669" : "#8A9096";

              return (
                <g key={w.workerId} className="transition-all duration-200">
                  <line
                    x1={cx}
                    y1={cy}
                    x2={wx}
                    y2={wy}
                    stroke={stroke}
                    strokeWidth={isBusy ? 2.5 : 1.75}
                    strokeDasharray={isBusy ? "4 2" : undefined}
                  />
                  <circle cx={wx} cy={wy} r={24} fill="#E8ECEF" stroke={stroke} strokeWidth={2.5} />
                  <text
                    x={wx}
                    y={wy + 4}
                    textAnchor="middle"
                    fill="#000000"
                    fontSize="11"
                    fontWeight="900"
                    fontFamily="monospace"
                  >
                    {w.capabilities.cpu.cores}C
                  </text>
                  <text
                    x={wx}
                    y={wy + 38}
                    textAnchor="middle"
                    fill="#1E2024"
                    fontSize="11"
                    fontWeight="800"
                    fontFamily="monospace"
                  >
                    {w.capabilities.hostname || w.workerId.slice(0, 12)}
                  </text>
                </g>
              );
            })}

            {/* Central Coordinator Node - Deep Onyx Black with Chrome Halo */}
            <circle cx={cx} cy={cy} r={38} fill="#141618" stroke="#000000" strokeWidth={2.5} />
            <circle
              cx={cx}
              cy={cy}
              r={44}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth={1.5}
              strokeDasharray="3 3"
              className="animate-spin"
              style={{ transformOrigin: `${cx}px ${cy}px` }}
            />
            <text
              x={cx}
              y={cy - 2}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="11"
              fontWeight="900"
              letterSpacing="0.05em"
            >
              COORD
            </text>
            <text
              x={cx}
              y={cy + 14}
              textAnchor="middle"
              fill="#C2C7CC"
              fontSize="10"
              fontFamily="monospace"
              fontWeight="bold"
            >
              MESH P2P
            </text>
          </svg>
        </div>
      </div>

      {/* 2. Jobs Execution History */}
      <div className="machined-silver-card rounded-lg p-4 sm:p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-3.5">
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-black text-black tracking-tight uppercase flex items-center gap-2">
              <Layers className="h-4 w-4 shrink-0" />
              Distributed Jobs & Workload Execution
            </h2>
            <p className="hidden md:block text-xs font-semibold text-silver-700 mt-0.5">
              Micro-chunk partition DAGs submitted across your multi-device cluster
            </p>
          </div>
          <span className="shrink-0 whitespace-nowrap rounded bg-black text-white px-2.5 py-0.5 font-mono text-[11px] font-black">
            {jobs.length} job{jobs.length !== 1 ? "s" : ""}
          </span>
        </div>

        {jobs.length === 0 ? (
          <p className="text-xs font-bold text-silver-700 py-3">
            No jobs submitted yet. Dispatch a workload via the{" "}
            <span className="font-black text-black">Job Studio</span> tab, Python SDK, or CLI.
          </p>
        ) : (
          <>
            {/* Mobile Job Cards (< md) */}
            <div className="md:hidden space-y-2.5">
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
                  <div
                    key={j.jobId}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-black text-black truncate">{j.name}</div>
                        <div className="font-mono text-[11px] font-bold text-silver-600 truncate">
                          {j.jobId}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 whitespace-nowrap inline-flex items-center rounded px-2 py-0.5 font-mono text-[10px] font-black ${
                          isDone
                            ? "bg-emerald-100 text-emerald-950 border border-emerald-400"
                            : isFail
                              ? "bg-rose-100 text-rose-950 border border-rose-400"
                              : "bg-black text-white border border-silver-600 animate-pulse"
                        }`}
                      >
                        {j.status.toUpperCase()}
                      </span>
                    </div>

                    {j.errorMessage && (
                      <p className="text-[11px] font-bold text-rose-700 break-words">
                        {j.errorMessage}
                      </p>
                    )}

                    <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E2E8F0] font-mono text-[11px]">
                      <div>
                        <span className="block text-[10px] uppercase text-[#64748B] font-sans">Runtime</span>
                        <span className="font-semibold text-black">{j.runtime}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase text-[#64748B] font-sans">Progress</span>
                        <span className="font-black text-black">
                          {j.progress.completedTasks}/{j.progress.totalTasks} ({j.progress.percent}%)
                        </span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase text-[#64748B] font-sans">Duration</span>
                        <span className="font-bold text-silver-800">{formatDuration(duration)}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedJobId(selectedJobId === j.jobId ? null : j.jobId)
                        }
                        className={`rounded px-2.5 py-1 text-xs font-black transition ${
                          selectedJobId === j.jobId
                            ? "bg-black text-white shadow-xs"
                            : "bg-white border border-silver-400 text-black"
                        }`}
                      >
                        {selectedJobId === j.jobId ? "Hide DAG" : "Inspect DAG"}
                      </button>

                      {isRunning && (
                        <button
                          type="button"
                          onClick={() => handleCancel(j.jobId, j.roomId)}
                          disabled={cancellingJobId === j.jobId}
                          className="rounded border border-rose-400 bg-rose-100 px-2 py-1 text-xs font-black text-rose-950 disabled:opacity-50"
                        >
                          <StopCircle className="h-3 w-3 inline mr-1" />
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Jobs Table (>= md, unchanged) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-silver-400 text-black font-black uppercase tracking-wider">
                    <th className="py-2.5 pr-3">Job</th>
                    <th className="py-2.5 pr-3">Runtime / Strategy</th>
                    <th className="py-2.5 pr-3">Status</th>
                    <th className="py-2.5 pr-3">Progress</th>
                    <th className="py-2.5 pr-3">Duration</th>
                    <th className="py-2.5">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-silver-300 font-mono">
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
                      <tr key={j.jobId} className="hover:bg-silver-200/60 transition-colors">
                        <td className="py-3 pr-3">
                          <div className="font-black text-black">{j.name}</div>
                          <div className="text-[11px] font-bold text-silver-600">{j.jobId}</div>
                        </td>
                        <td className="py-3 pr-3 text-silver-900 font-semibold">
                          {j.runtime} / {j.strategy}
                        </td>
                        <td className="py-3 pr-3">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-[10px] font-black ${
                              isDone
                                ? "bg-emerald-100 text-emerald-950 border border-emerald-400"
                                : isFail
                                  ? "bg-rose-100 text-rose-950 border border-rose-400"
                                  : "bg-black text-white border border-silver-600 animate-pulse"
                            }`}
                          >
                            {j.status.toUpperCase()}
                          </span>
                          {j.errorMessage && (
                            <div className="max-w-xs truncate font-sans text-[11px] font-bold text-rose-700 mt-0.5">
                              {j.errorMessage}
                            </div>
                          )}
                        </td>
                        <td className="py-3 pr-3 font-black text-black">
                          {j.progress.completedTasks}/{j.progress.totalTasks} ({j.progress.percent}%)
                        </td>
                        <td className="py-3 pr-3 text-silver-800 font-bold">
                          {formatDuration(duration)}
                        </td>
                        <td className="py-3">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedJobId(selectedJobId === j.jobId ? null : j.jobId)
                              }
                              className={`rounded px-2.5 py-1 text-xs font-black transition ${
                                selectedJobId === j.jobId
                                  ? "bg-black text-white shadow-xs"
                                  : "bg-silver-100 border border-silver-400 text-black hover:bg-silver-200"
                              }`}
                            >
                              {selectedJobId === j.jobId ? "Hide DAG" : "Inspect DAG"}
                            </button>

                            {isRunning && (
                              <button
                                type="button"
                                onClick={() => handleCancel(j.jobId, j.roomId)}
                                disabled={cancellingJobId === j.jobId}
                                className="rounded border border-rose-400 bg-rose-100 px-2 py-1 text-xs font-black text-rose-950 hover:bg-rose-200 disabled:opacity-50"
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
          </>
        )}

        {/* Selected Job DAG Visualization & Live Log Streamer */}
        {selectedJobId && selectedJob && (
          <div className="mt-5 rounded-md border border-silver-400 bg-silver-100 p-4 shadow-sm space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-silver-300 pb-2.5">
              <div>
                <span className="font-black text-xs text-black uppercase">
                  Partition DAG Topology: {selectedJob.name}
                </span>
                <span className="font-mono text-[11px] font-bold text-silver-700 ml-2">
                  ({selectedJob.jobId})
                </span>
              </div>
              <div className="text-xs text-silver-800 font-mono">
                Strategy: <strong className="text-black font-black">{selectedJob.strategy}</strong> │ Tasks:{" "}
                <strong className="text-black font-black">
                  {selectedJob.progress.completedTasks}/{selectedJob.progress.totalTasks}
                </strong>
              </div>
            </div>

            {/* Live DAG Partition Matrix */}
            <div>
              <div className="text-[10px] font-black uppercase tracking-wider text-silver-700 mb-2">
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
                      className={`rounded border p-2 text-center text-[10px] font-mono transition-all duration-150 ${
                        isDone
                          ? "border-emerald-500 bg-emerald-100 text-emerald-950 font-black"
                          : isRunning
                            ? "border-black bg-black text-white animate-pulse font-black shadow-xs"
                            : "border-silver-400 bg-silver-200 text-silver-700 font-bold"
                      }`}
                    >
                      <div className="font-black">Shard #{idx + 1}</div>
                      <div className="text-[9px] text-silver-600 mt-0.5">Worker: {assignedWorker}</div>
                      <div className="mt-0.5 font-bold">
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

      {/* 3. Connected Laptop Services, Diagnostics & Processes */}
      <WorkerProcessInspector
        worker={workers.find((w) => w.workerId === selectedNodeId) || workers[0]}
        workers={workers}
        jobs={jobs}
        onSelectWorker={setSelectedNodeId}
      />
    </div>
  );
}
