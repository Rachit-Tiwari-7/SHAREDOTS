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
      <div className="silver-card rounded-2xl p-6 shadow-md border border-silver-300">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-black tracking-tight flex items-center gap-2">
              <Server className="h-4 w-4" />
              Active Compute Rooms
            </h2>
            <p className="text-xs text-silver-600">
              Mesh domains managing distributed task reservations and work-stealing queues
            </p>
          </div>
          <span className="rounded-full bg-black text-white px-2.5 py-0.5 font-mono text-xs font-semibold">
            {rooms.length} room{rooms.length !== 1 ? "s" : ""}
          </span>
        </div>

        {rooms.length === 0 ? (
          <p className="text-xs font-medium text-silver-600 py-3">
            No rooms registered yet. Run{" "}
            <code className="font-mono bg-black text-white px-2 py-0.5 rounded text-xs">
              sharedots room create
            </code>{" "}
            or start the TUI.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-silver-300 text-black font-bold uppercase tracking-wider">
                  <th className="py-2.5 pr-4">Room ID</th>
                  <th className="py-2.5 pr-4">Name</th>
                  <th className="py-2.5 pr-4">Workers (Online)</th>
                  <th className="py-2.5 pr-4">Aggregate CPU</th>
                  <th className="py-2.5 pr-4">Available RAM</th>
                  <th className="py-2.5">GPUs</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-silver-200/80 font-mono">
                {rooms.map((r) => (
                  <tr key={r.roomId} className="hover:bg-white/60 transition-colors">
                    <td className="py-3 pr-4 font-bold text-black">{r.roomId}</td>
                    <td className="py-3 pr-4 font-sans font-medium text-silver-800">{r.name}</td>
                    <td className="py-3 pr-4">
                      <span className="rounded bg-silver-200/90 text-black px-2 py-0.5 font-bold border border-silver-300">
                        {r.onlineWorkerCount} / {r.workerCount} online
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-semibold text-black">{r.totalCpuCores} cores</td>
                    <td className="py-3 pr-4 text-silver-700">{formatBytes(r.availableMemoryBytes)}</td>
                    <td className="py-3 font-semibold text-black">{r.totalGpus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 2. Connected Worker Nodes */}
      <div className="silver-card rounded-2xl p-6 shadow-md border border-silver-300">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-black tracking-tight flex items-center gap-2">
              <Laptop className="h-4 w-4" />
              Connected Fleet Nodes
            </h2>
            <p className="text-xs text-silver-600">
              Active peer devices executing distributed micro-chunks via Guided Self-Scheduling
            </p>
          </div>
          <span className="rounded-full bg-black text-white px-2.5 py-0.5 font-mono text-xs font-semibold">
            {workers.length} registered
          </span>
        </div>

        {workers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-silver-300 bg-white/40 p-8 text-center text-xs text-silver-600">
            No worker daemons have registered with this Coordinator yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {workers.map((w) => {
              const isOnline = w.status === "online";
              const isBusy = w.status === "busy";

              return (
                <div
                  key={w.workerId}
                  className="silver-card silver-card-hover group relative overflow-hidden rounded-xl p-4 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-sm font-extrabold text-black">
                        {w.capabilities.hostname || w.workerId}
                      </div>
                      <div className="mt-0.5 text-[11px] font-medium text-silver-600">
                        {w.capabilities.operatingSystem} / {w.capabilities.architecture} · Room:{" "}
                        <span className="font-mono font-bold text-black">{w.roomId}</span>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold shadow-sm ${
                        isOnline
                          ? "bg-black text-white border border-silver-500"
                          : isBusy
                            ? "bg-silver-300 text-black border border-black animate-pulse"
                            : "bg-silver-200 text-silver-600 border border-silver-300"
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
                  <div className="mt-3.5 grid grid-cols-2 gap-3 border-t border-silver-200/90 pt-3">
                    <div>
                      <div className="text-[11px] font-bold text-silver-500 uppercase flex items-center justify-between">
                        <span>CPU</span>
                        <span className="text-black">{w.capabilities.cpu.utilization.toFixed(1)}%</span>
                      </div>
                      <div className="truncate font-semibold text-black mt-0.5">
                        {w.capabilities.cpu.model}
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-silver-600">
                        {w.capabilities.cpu.cores} core(s)
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-silver-200 border border-silver-300/60">
                        <div
                          className="h-full bg-black transition-all duration-500 rounded-full"
                          style={{ width: `${Math.min(100, Math.max(4, w.capabilities.cpu.utilization))}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] font-bold text-silver-500 uppercase flex items-center justify-between">
                        <span>Memory</span>
                        <span className="text-black">{w.capabilities.memory.utilization.toFixed(1)}%</span>
                      </div>
                      <div className="font-semibold text-black mt-0.5">
                        {formatBytes(w.capabilities.memory.available)} free
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-silver-600">
                        of {formatBytes(w.capabilities.memory.total)}
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-silver-200 border border-silver-300/60">
                        <div
                          className="h-full bg-silver-600 transition-all duration-500 rounded-full"
                          style={{ width: `${Math.min(100, Math.max(4, w.capabilities.memory.utilization))}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Badges & Telemetry */}
                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-silver-200/90 pt-3 text-silver-600">
                    <div className="flex flex-wrap gap-1.5">
                      {w.capabilities.supportedRuntimes.map((rt) => (
                        <span
                          key={rt}
                          className="rounded-md bg-white border border-silver-300 px-2 py-0.5 font-mono text-[10px] font-bold text-black shadow-xs"
                        >
                          {rt}
                        </span>
                      ))}
                      {w.capabilities.gpus.map((g, i) => (
                        <span
                          key={i}
                          className="rounded-md bg-black text-white px-2 py-0.5 font-mono text-[10px] font-bold shadow-xs flex items-center gap-1"
                        >
                          <Zap className="h-3 w-3 text-silver-300" />
                          GPU: {g.model}
                        </span>
                      ))}
                    </div>
                    <div className="font-mono text-[10px] font-medium text-silver-700">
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
