"use client";

import { AlertCircle, CheckCircle2, Clock, Play, RotateCcw, StopCircle, Terminal } from "lucide-react";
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
      {/* Topology Canvas */}
      <div className="rounded-lg border border-slate-800/90 bg-navy-900 p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Live Network Topology</h2>
            <p className="text-xs text-slate-400">
              Coordinator control plane to registered worker daemons
            </p>
          </div>
          <div className="flex gap-3 text-[11px] text-slate-400">
            <span className="flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-400" /> online
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full bg-blue-400" /> busy
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-full bg-slate-600" /> offline
            </span>
          </div>
        </div>

        <div className="flex justify-center overflow-x-auto rounded border border-slate-800/80 bg-navy-950 p-2">
          <svg viewBox={`0 0 ${width} ${height}`} className="h-56 w-full max-w-[680px]">
            {workers.map((w, idx) => {
              const angle = (idx / Math.max(1, workers.length)) * Math.PI * 2 - Math.PI / 2;
              const wx = cx + Math.cos(angle) * (radius * 2.1);
              const wy = cy + Math.sin(angle) * radius;
              const stroke =
                w.status === "busy"
                  ? "#3b82f6"
                  : w.status === "online"
                    ? "#10b981"
                    : "#334155";
              return (
                <g key={w.workerId}>
                  <line
                    x1={cx}
                    y1={cy}
                    x2={wx}
                    y2={wy}
                    stroke={stroke}
                    strokeWidth={w.status === "busy" ? 2.2 : 1.4}
                    strokeDasharray={w.status === "offline" ? "4 4" : undefined}
                  />
                  <circle cx={wx} cy={wy} r={18} fill="#0c1220" stroke={stroke} strokeWidth={2} />
                  <text
                    x={wx}
                    y={wy + 3}
                    textAnchor="middle"
                    fill="#e2e8f0"
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    {w.capabilities.cpu.cores}C
                  </text>
                  <text
                    x={wx}
                    y={wy + 30}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="10"
                    fontFamily="monospace"
                  >
                    {w.workerId.slice(0, 14)}
                  </text>
                </g>
              );
            })}

            <circle cx={cx} cy={cy} r={28} fill="#131c31" stroke="#8b5cf6" strokeWidth={2.2} />
            <text
              x={cx}
              y={cy - 2}
              textAnchor="middle"
              fill="#e2e8f0"
              fontSize="10"
              fontWeight="600"
            >
              COORD
            </text>
            <text
              x={cx}
              y={cy + 11}
              textAnchor="middle"
              fill="#a78bfa"
              fontSize="9"
              fontFamily="monospace"
            >
              v1 WS
            </text>
          </svg>
        </div>
      </div>

      {/* Jobs Table & Actions */}
      <div className="rounded-lg border border-slate-800/90 bg-navy-900 p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-100">Jobs Execution History</h2>
        {jobs.length === 0 ? (
          <p className="text-sm text-slate-500">
            No jobs submitted yet. Submit a job via the Job Studio tab, SDK, or{" "}
            <code className="font-mono text-blue-300">sharedots job submit</code>.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-3 font-medium">Job</th>
                  <th className="py-2 pr-3 font-medium">Runtime / Strategy</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Progress</th>
                  <th className="py-2 pr-3 font-medium">Duration</th>
                  <th className="py-2 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {jobs.map((j) => {
                  const duration =
                    j.completedAt && j.startedAt
                      ? j.completedAt - j.startedAt
                      : j.startedAt
                        ? Date.now() - j.startedAt
                        : null;
                  const statusColor =
                    j.status === "completed"
                      ? "text-emerald-300"
                      : j.status === "failed"
                        ? "text-rose-400"
                        : j.status === "running"
                          ? "text-blue-300"
                          : "text-slate-400";

                  const isRunning = j.status === "running" || j.status === "pending";

                  return (
                    <tr key={j.jobId} className="hover:bg-navy-850/60">
                      <td className="py-2.5 pr-3">
                        <div className="font-medium text-slate-100">{j.name}</div>
                        <div className="font-mono text-[11px] text-slate-400">{j.jobId}</div>
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-slate-300">
                        {j.runtime} / {j.strategy}
                      </td>
                      <td className={`py-2.5 pr-3 font-mono ${statusColor}`}>
                        {j.status}
                        {j.errorMessage && (
                          <div className="max-w-xs truncate font-sans text-[11px] text-rose-400">
                            {j.errorMessage}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 font-mono">
                        {j.progress.completedTasks}/{j.progress.totalTasks} ({j.progress.percent}%)
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-slate-300">
                        {formatDuration(duration)}
                      </td>
                      <td className="py-2.5">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedJobId(selectedJobId === j.jobId ? null : j.jobId)
                            }
                            className={`rounded border px-2 py-1 text-[11px] transition ${
                              selectedJobId === j.jobId
                                ? "border-blue-500 bg-blue-500/20 text-blue-300"
                                : "border-slate-700 bg-navy-850 text-slate-300 hover:border-slate-500 hover:text-white"
                            }`}
                          >
                            {selectedJobId === j.jobId ? "Hide DAG" : "Inspect DAG"}
                          </button>

                          {isRunning && (
                            <button
                              type="button"
                              onClick={() => handleCancel(j.jobId, j.roomId)}
                              disabled={cancellingJobId === j.jobId}
                              className="rounded border border-rose-800/80 bg-rose-950/40 px-2 py-1 text-[11px] text-rose-300 hover:border-rose-500 disabled:opacity-50"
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
          <div className="mt-6 rounded-lg border border-slate-800 bg-navy-950 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div>
                <span className="font-semibold text-xs text-white">
                  Partition DAG Topology: {selectedJob.name}
                </span>
                <span className="font-mono text-[11px] text-slate-400 ml-2">
                  ({selectedJob.jobId})
                </span>
              </div>
              <div className="text-xs text-slate-400 font-mono">
                Strategy: <strong className="text-white">{selectedJob.strategy}</strong> │ Tasks:{" "}
                <strong className="text-white">
                  {selectedJob.progress.completedTasks}/{selectedJob.progress.totalTasks}
                </strong>
              </div>
            </div>

            {/* Live DAG Partition Matrix */}
            <div>
              <div className="text-[11px] font-medium text-slate-400 mb-2">Partition Allocations:</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                {Array.from({ length: Math.max(1, selectedJob.progress.totalTasks) }).map((_, idx) => {
                  const isDone = idx < selectedJob.progress.completedTasks;
                  const isRunning = !isDone && selectedJob.status === "running";
                  const assignedWorker = workers[idx % Math.max(1, workers.length)]?.workerId?.slice(0, 8) || "auto";

                  return (
                    <div
                      key={idx}
                      className={`rounded border p-2 text-center text-[10px] font-mono transition ${
                        isDone
                          ? "border-emerald-500/50 bg-emerald-950/20 text-emerald-300"
                          : isRunning
                            ? "border-blue-500/60 bg-blue-950/30 text-blue-300 animate-pulse"
                            : "border-slate-800 bg-navy-900 text-slate-500"
                      }`}
                    >
                      <div className="font-semibold">Shard #{idx + 1}</div>
                      <div className="text-[9px] text-slate-400 mt-0.5">Node: {assignedWorker}</div>
                      <div className="mt-1">
                        {isDone ? "✔ Completed" : isRunning ? "⟳ Computing" : "Queued"}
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
