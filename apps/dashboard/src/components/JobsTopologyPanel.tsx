"use client";

import { useEffect, useState } from "react";
import { formatDuration } from "@/lib/format";
import type { LiveJob, LiveJobLog, LiveWorker } from "@/lib/types";

interface Props {
  workers: LiveWorker[];
  jobs: LiveJob[];
}

export function JobsTopologyPanel({ workers, jobs }: Props) {
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [logs, setLogs] = useState<LiveJobLog[]>([]);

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

  const width = 680;
  const height = 240;
  const cx = width / 2;
  const cy = height / 2;
  const radius = 86;

  return (
    <div className="space-y-6">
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

      <div className="rounded-lg border border-slate-800/90 bg-navy-900 p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-100">Jobs Execution History</h2>
        {jobs.length === 0 ? (
          <p className="text-sm text-slate-500">
            No jobs submitted yet. Submit a job via the SDK or{" "}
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
                  <th className="py-2 font-medium">Logs</th>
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
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedJobId(selectedJobId === j.jobId ? null : j.jobId)
                          }
                          className="rounded border border-slate-700 bg-navy-850 px-2 py-1 text-[11px] text-blue-300 hover:border-blue-500"
                        >
                          {selectedJobId === j.jobId ? "Hide" : "Inspect"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {selectedJobId && (
          <div className="mt-4 rounded border border-slate-800 bg-navy-950 p-3">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="font-mono text-slate-300">Live Logs — {selectedJobId}</span>
              <span className="font-mono text-[11px] text-slate-500">{logs.length} line(s)</span>
            </div>
            <div className="max-h-56 overflow-y-auto font-mono text-[11px] leading-relaxed">
              {logs.length === 0 ? (
                <div className="text-slate-500">No log lines recorded for this job.</div>
              ) : (
                logs.map((l) => (
                  <div key={l.id} className="text-slate-300">
                    <span className="text-slate-500">[{l.workerId.slice(0, 12)}]</span>{" "}
                    <span
                      className={
                        l.stream === "stderr"
                          ? "text-rose-400"
                          : l.stream === "system"
                            ? "text-amber-300"
                            : "text-slate-200"
                      }
                    >
                      {l.line}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
