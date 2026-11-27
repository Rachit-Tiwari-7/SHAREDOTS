"use client";

import { Cpu, HardDrive, Laptop, Server, ShieldCheck, Zap } from "lucide-react";
import { formatBytes, formatHeartbeatAge } from "@/lib/format";
import type { LiveWorker, RoomSummary } from "@/lib/types";

interface Props {
  rooms: RoomSummary[];
  workers: LiveWorker[];
}

export function WorkersPanel({ rooms, workers }: Props) {
  return (
    <div className="space-y-6">
      {/* 1. Compute Rooms Table */}
      <div className="machined-silver-card rounded-lg p-4 sm:p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-3.5">
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-black text-black tracking-tight uppercase flex items-center gap-2">
              <Server className="h-4 w-4 shrink-0" />
              Active Compute Rooms
            </h2>
            <p className="hidden md:block text-xs font-semibold text-silver-700 mt-0.5">
              Mesh domains managing distributed task reservations and work-stealing queues
            </p>
          </div>
          <span className="shrink-0 whitespace-nowrap rounded bg-black text-white px-2.5 py-0.5 font-mono text-[11px] font-black">
            {rooms.length} room{rooms.length !== 1 ? "s" : ""}
          </span>
        </div>

        {rooms.length === 0 ? (
          <p className="text-xs font-bold text-silver-700 py-3">
            No rooms registered yet. Run{" "}
            <code className="font-mono bg-black text-white px-2 py-0.5 rounded text-xs">
              sharedots room create
            </code>{" "}
            or start the TUI.
          </p>
        ) : (
          <>
            {/* Mobile Room Cards (< md) */}
            <div className="md:hidden space-y-2.5">
              {rooms.map((r) => (
                <div
                  key={r.roomId}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-[#101828] truncate">{r.name}</div>
                      <div className="font-mono text-[11px] font-bold text-[#64748B] truncate">
                        {r.roomId}
                      </div>
                    </div>
                    <span className="shrink-0 whitespace-nowrap rounded bg-silver-300 text-black px-2 py-0.5 font-mono text-[11px] font-black border border-silver-500">
                      {r.onlineWorkerCount} / {r.workerCount} online
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E2E8F0] font-mono text-[11px]">
                    <div>
                      <span className="block text-[10px] uppercase text-[#64748B] font-sans">CPU</span>
                      <span className="font-black text-black">{r.totalCpuCores} cores</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-[#64748B] font-sans">RAM</span>
                      <span className="font-bold text-[#101828]">{formatBytes(r.availableMemoryBytes)}</span>
                    </div>
                    <div>
                      <span className="block text-[10px] uppercase text-[#64748B] font-sans">GPUs</span>
                      <span className="font-black text-black">{r.totalGpus}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Rooms Table (>= md, unchanged) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-silver-400 text-black font-black uppercase tracking-wider">
                    <th className="py-2.5 pr-4">Room ID</th>
                    <th className="py-2.5 pr-4">Name</th>
                    <th className="py-2.5 pr-4">Workers (Online)</th>
                    <th className="py-2.5 pr-4">Aggregate CPU</th>
                    <th className="py-2.5 pr-4">Available RAM</th>
                    <th className="py-2.5">GPUs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-silver-300 font-mono">
                  {rooms.map((r) => (
                    <tr key={r.roomId} className="hover:bg-silver-200/60 transition-colors">
                      <td className="py-3 pr-4 font-black text-black">{r.roomId}</td>
                      <td className="py-3 pr-4 font-sans font-bold text-silver-900">{r.name}</td>
                      <td className="py-3 pr-4">
                        <span className="whitespace-nowrap rounded bg-silver-300 text-black px-2 py-0.5 font-black border border-silver-500">
                          {r.onlineWorkerCount} / {r.workerCount} online
                        </span>
                      </td>
                      <td className="py-3 pr-4 font-black text-black">{r.totalCpuCores} cores</td>
                      <td className="py-3 pr-4 font-semibold text-silver-800">{formatBytes(r.availableMemoryBytes)}</td>
                      <td className="py-3 font-black text-black">{r.totalGpus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* 2. Connected Worker Nodes */}
      <div className="machined-silver-card rounded-lg p-4 sm:p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-3.5">
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-black text-black tracking-tight uppercase flex items-center gap-2">
              <Laptop className="h-4 w-4 shrink-0" />
              Connected Fleet Nodes
            </h2>
            <p className="hidden md:block text-xs font-semibold text-silver-700 mt-0.5">
              Active peer devices executing distributed micro-chunks via Guided Self-Scheduling
            </p>
          </div>
          <span className="shrink-0 whitespace-nowrap rounded bg-black text-white px-2.5 py-0.5 font-mono text-[11px] font-black">
            {workers.length} registered
          </span>
        </div>

        {workers.length === 0 ? (
          <div className="rounded-md border border-dashed border-silver-400 bg-silver-100 p-8 text-center text-xs text-silver-700 font-bold">
            No worker daemons have registered with this Coordinator yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            {workers.map((w) => {
              const isOnline = w.status === "online";
              const isBusy = w.status === "busy";

              return (
                <div
                  key={w.workerId}
                  className="machined-silver-card machined-silver-card-hover group relative overflow-hidden rounded-md p-4 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-sm font-black text-black">
                        {w.capabilities.hostname || w.workerId}
                      </div>
                      <div className="mt-0.5 text-[11px] font-bold text-silver-700">
                        {w.capabilities.operatingSystem} / {w.capabilities.architecture} · Room:{" "}
                        <span className="font-mono font-black text-black">{w.roomId}</span>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 font-mono text-[10px] font-black shadow-xs ${
                        isOnline
                          ? "bg-black text-white border border-silver-600"
                          : isBusy
                            ? "bg-silver-400 text-black border border-black animate-pulse"
                            : "bg-silver-300 text-silver-700 border border-silver-500"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          isOnline ? "bg-emerald-400 animate-ping" : "bg-silver-500"
                        }`}
                      />
                      {w.status.toUpperCase()}
                    </span>
                  </div>

                  {/* CPU & Memory Gauges */}
                  <div className="mt-3 grid grid-cols-2 gap-3 border-t border-silver-300 pt-3">
                    <div>
                      <div className="text-[10px] font-black text-silver-600 uppercase flex items-center justify-between">
                        <span>CPU</span>
                        <span className="text-black font-black">{w.capabilities.cpu.utilization.toFixed(1)}%</span>
                      </div>
                      <div className="truncate font-bold text-black mt-0.5">
                        {w.capabilities.cpu.model}
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] font-semibold text-silver-700">
                        {w.capabilities.cpu.cores} core(s)
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-silver-300 border border-silver-400">
                        <div
                          className="h-full bg-black transition-all duration-300"
                          style={{ width: `${Math.min(100, Math.max(4, w.capabilities.cpu.utilization))}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="text-[10px] font-black text-silver-600 uppercase flex items-center justify-between">
                        <span>Memory</span>
                        <span className="text-black font-black">{w.capabilities.memory.utilization.toFixed(1)}%</span>
                      </div>
                      <div className="font-bold text-black mt-0.5">
                        {formatBytes(w.capabilities.memory.available)} free
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] font-semibold text-silver-700">
                        of {formatBytes(w.capabilities.memory.total)}
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-silver-300 border border-silver-400">
                        <div
                          className="h-full bg-silver-700 transition-all duration-300"
                          style={{ width: `${Math.min(100, Math.max(4, w.capabilities.memory.utilization))}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Badges & Telemetry */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-silver-300 pt-2.5 text-silver-700">
                    <div className="flex flex-wrap gap-1">
                      {w.capabilities.supportedRuntimes.map((rt) => (
                        <span
                          key={rt}
                          className="rounded bg-silver-200 border border-silver-400 px-1.5 py-0.2 font-mono text-[10px] font-black text-black"
                        >
                          {rt}
                        </span>
                      ))}
                      {w.capabilities.gpus.map((g, i) => (
                        <span
                          key={i}
                          className="rounded bg-black text-white px-1.5 py-0.2 font-mono text-[10px] font-black flex items-center gap-1"
                        >
                          <Zap className="h-3 w-3 text-silver-300" />
                          GPU: {g.model}
                        </span>
                      ))}
                    </div>
                    <div className="font-mono text-[10px] font-bold text-silver-800">
                      HB: {formatHeartbeatAge(w.lastHeartbeatAt)} · Tasks: {w.completedTasks} ok / {w.failedTasks} fail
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
