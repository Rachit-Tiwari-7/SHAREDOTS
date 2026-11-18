"use client";

import { formatBytes, formatHeartbeatAge } from "@/lib/format";
import type { LiveWorker, RoomSummary } from "@/lib/types";

interface Props {
  rooms: RoomSummary[];
  workers: LiveWorker[];
}

export function WorkersPanel({ rooms, workers }: Props) {
  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-800/90 bg-navy-900 p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-100">Compute Rooms</h2>
        {rooms.length === 0 ? (
          <p className="text-sm text-slate-500">
            No rooms created yet. Run <code className="font-mono text-blue-300">sharedots room create</code>.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 pr-4 font-medium">Room ID</th>
                  <th className="py-2 pr-4 font-medium">Name</th>
                  <th className="py-2 pr-4 font-medium">Workers (Online)</th>
                  <th className="py-2 pr-4 font-medium">Aggregate CPU</th>
                  <th className="py-2 pr-4 font-medium">Available RAM</th>
                  <th className="py-2 font-medium">GPUs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 font-mono">
                {rooms.map((r) => (
                  <tr key={r.roomId} className="hover:bg-navy-850/60">
                    <td className="py-2.5 pr-4 text-blue-300">{r.roomId}</td>
                    <td className="py-2.5 pr-4 font-sans text-slate-200">{r.name}</td>
                    <td className="py-2.5 pr-4">
                      {r.onlineWorkerCount} / {r.workerCount}
                    </td>
                    <td className="py-2.5 pr-4">{r.totalCpuCores} cores</td>
                    <td className="py-2.5 pr-4">{formatBytes(r.availableMemoryBytes)}</td>
                    <td className="py-2.5">{r.totalGpus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-slate-800/90 bg-navy-900 p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-100">Connected Worker Nodes</h2>
        {workers.length === 0 ? (
          <p className="text-sm text-slate-500">
            No worker daemons have registered with this Coordinator.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {workers.map((w) => {
              const badgeColor =
                w.status === "online"
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : w.status === "busy"
                    ? "border-blue-500/40 bg-blue-500/10 text-blue-300"
                    : "border-slate-700 bg-slate-800/50 text-slate-400";

              return (
                <div
                  key={w.workerId}
                  className="rounded-lg border border-slate-800 bg-navy-850 p-4 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-sm font-semibold text-slate-100">
                        {w.workerId}
                      </div>
                      <div className="mt-0.5 text-slate-400">
                        {w.capabilities.hostname} · {w.capabilities.operatingSystem}/
                        {w.capabilities.architecture} · Room{" "}
                        <span className="font-mono text-blue-300">{w.roomId}</span>
                      </div>
                    </div>
                    <span className={`rounded-full border px-2 py-0.5 font-mono ${badgeColor}`}>
                      {w.status}
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-800 pt-3">
                    <div>
                      <div className="text-slate-400">CPU</div>
                      <div className="truncate font-medium text-slate-200">
                        {w.capabilities.cpu.model}
                      </div>
                      <div className="mt-1 font-mono text-slate-300">
                        {w.capabilities.cpu.cores} cores · {w.capabilities.cpu.utilization.toFixed(1)}%
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-slate-800">
                        <div
                          className="h-full bg-blue-500"
                          style={{ width: `${Math.min(100, w.capabilities.cpu.utilization)}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="text-slate-400">Memory</div>
                      <div className="font-mono text-slate-200">
                        {formatBytes(w.capabilities.memory.available)} free /{" "}
                        {formatBytes(w.capabilities.memory.total)}
                      </div>
                      <div className="mt-1 font-mono text-slate-300">
                        {w.capabilities.memory.utilization.toFixed(1)}% used
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-slate-800">
                        <div
                          className="h-full bg-violet-500"
                          style={{ width: `${Math.min(100, w.capabilities.memory.utilization)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3 text-slate-400">
                    <div className="flex flex-wrap gap-1.5">
                      {w.capabilities.supportedRuntimes.map((rt) => (
                        <span
                          key={rt}
                          className="rounded border border-blue-500/30 bg-blue-500/10 px-1.5 py-0.5 font-mono text-[11px] text-blue-300"
                        >
                          {rt}
                        </span>
                      ))}
                      {w.capabilities.gpus.map((g, i) => (
                        <span
                          key={i}
                          className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[11px] text-amber-300"
                        >
                          GPU: {g.model} ({formatBytes(g.memoryTotal)})
                        </span>
                      ))}
                    </div>
                    <div className="font-mono text-[11px]">
                      HB: {formatHeartbeatAge(w.lastHeartbeatAt)} · Tasks: {w.completedTasks} ok /{" "}
                      {w.failedTasks} fail · Active: {w.activeTaskIds.length}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
