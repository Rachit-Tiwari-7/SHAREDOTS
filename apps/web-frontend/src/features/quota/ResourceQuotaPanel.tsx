"use client";

import { Copy, Check, Cpu, HardDrive, Layers, Server, ShieldCheck, Zap } from "lucide-react";
import { useState } from "react";
import { formatBytes } from "@/lib/format";
import type { LiveWorker, OverviewData, RoomSummary } from "@/lib/types";

interface Props {
  overview: OverviewData | null;
  workers: LiveWorker[];
  rooms: RoomSummary[];
  cliRoomId: string | null;
}

export function ResourceQuotaPanel({ overview, workers, rooms, cliRoomId }: Props) {
  const [cpuLimitPct, setCpuLimitPct] = useState<number>(75);
  const [memoryLimitMb, setMemoryLimitMb] = useState<number>(4096);
  const [cacheMaxMb, setCacheMaxMb] = useState<number>(2048);
  const [copied, setCopied] = useState<boolean>(false);

  const totalCpu = overview?.totalCpuCores ?? 0;
  const reservedCpu = overview?.reservedCpu ?? 0;
  const cpuPct = totalCpu > 0 ? Math.min(100, Math.round((reservedCpu / totalCpu) * 100)) : 0;

  const totalMem = overview?.totalMemoryBytes ?? 0;
  const reservedMem = overview?.reservedMemoryBytes ?? 0;
  const availMem = overview?.availableMemoryBytes ?? 0;
  const memPct = totalMem > 0 ? Math.min(100, Math.round((reservedMem / totalMem) * 100)) : 0;

  const totalGpus = overview?.totalGpus ?? 0;

  const workerCmd = `sharedots worker start --cpu-limit ${cpuLimitPct} --memory-limit ${memoryLimitMb} --cache-max-mb ${cacheMaxMb}`;

  const handleCopy = () => {
    void navigator.clipboard?.writeText(workerCmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-4">
      {/* Summary KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-[#64748B]">
            <span>Mesh CPU Capacity</span>
            <Cpu className="h-4 w-4 text-[#153026]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-[#101828]">{totalCpu}</span>
            <span className="font-mono text-xs text-[#64748B]">cores ({reservedCpu} reserved)</span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
            <div className="h-full rounded-full bg-[#B9F046]" style={{ width: `${cpuPct}%` }} />
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-[#64748B]">
            <span>Mesh Memory Pool</span>
            <HardDrive className="h-4 w-4 text-[#153026]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-[#101828]">{formatBytes(totalMem)}</span>
            <span className="font-mono text-xs text-[#64748B]">{formatBytes(availMem)} free</span>
          </div>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
            <div className="h-full rounded-full bg-[#153026]" style={{ width: `${memPct}%` }} />
          </div>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-[#64748B]">
            <span>GPU Accelerators</span>
            <Zap className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-[#101828]">{totalGpus}</span>
            <span className="font-mono text-xs text-[#64748B]">CUDA / ROCm / Metal</span>
          </div>
          <p className="mt-3 text-[11px] text-[#64748B]">
            Opt in on workers with <code className="font-mono text-[#101828]">--gpu</code>
          </p>
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-bold text-[#64748B]">
            <span>Active Rooms</span>
            <Layers className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold text-[#101828]">{rooms.length}</span>
            <span className="font-mono text-xs text-[#64748B]">
              {cliRoomId ? `active: ${cliRoomId.slice(0, 12)}` : "isolated"}
            </span>
          </div>
          <p className="mt-3 text-[11px] text-[#64748B]">
            {workers.filter((w) => w.status !== "offline").length} of {workers.length} workers online
          </p>
        </div>
      </div>

      {/* Worker Resource Guard Tuning Builder */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[#F1F5F9]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#153026] text-[#B9F046]">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-xs font-extrabold text-[#101828]">
                Local Worker Quota &amp; Guardrail Builder
              </h2>
              <p className="text-[11px] text-[#64748B]">
                Configure safe CPU, RAM, and SHA-256 LRU disk cache limits before joining a node.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-3">
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-[#101828]">
              <span>CPU Allocation Limit</span>
              <span className="font-mono text-[#153026]">{cpuLimitPct}%</span>
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={cpuLimitPct}
              onChange={(e) => setCpuLimitPct(Number(e.target.value))}
              className="mt-2 w-full accent-[#153026] cursor-pointer"
            />
            <p className="mt-1 text-[11px] text-[#64748B]">Flag: --cpu-limit {cpuLimitPct}</p>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-bold text-[#101828]">
              <span>Memory Ceiling (MiB)</span>
              <span className="font-mono text-[#153026]">{memoryLimitMb} MB</span>
            </div>
            <input
              type="range"
              min={512}
              max={32768}
              step={512}
              value={memoryLimitMb}
              onChange={(e) => setMemoryLimitMb(Number(e.target.value))}
              className="mt-2 w-full accent-[#153026] cursor-pointer"
            />
            <p className="mt-1 text-[11px] text-[#64748B]">Enforced via RLIMIT_AS watchdog</p>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs font-bold text-[#101828]">
              <span>Artifact LRU Cache</span>
              <span className="font-mono text-[#153026]">{cacheMaxMb} MB</span>
            </div>
            <input
              type="range"
              min={256}
              max={16384}
              step={256}
              value={cacheMaxMb}
              onChange={(e) => setCacheMaxMb(Number(e.target.value))}
              className="mt-2 w-full accent-[#153026] cursor-pointer"
            />
            <p className="mt-1 text-[11px] text-[#64748B]">Content-addressed SHA-256 disk cache</p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] bg-[#111315] px-4 py-3 text-xs text-white">
          <code className="font-mono text-[11px] text-[#B9F046] break-all">{workerCmd}</code>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-bold text-white transition-colors cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#B9F046]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy CLI"}
          </button>
        </div>
      </div>

      {/* Per-Worker Quota Allocation Table */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-[#153026]" />
            <h2 className="text-xs font-extrabold text-[#101828]">Per-Worker Reservation Ledger</h2>
          </div>
          <span className="font-mono text-[11px] text-[#64748B]">{workers.length} nodes</span>
        </div>

        {workers.length === 0 ? (
          <p className="py-6 text-center text-xs text-[#64748B]">
            No active worker reservations yet. Start a daemon to see live quota usage.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] font-bold uppercase text-[#64748B]">
                  <th className="py-2 pr-4">Node</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">CPU Reserved</th>
                  <th className="py-2 pr-4">Memory Reserved</th>
                  <th className="py-2">Tasks (Done / Failed)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {workers.map((w) => {
                  const maxCpu = w.capacity?.maxCpu ?? w.capabilities.cpu.cores;
                  const resCpu = w.capacity?.reservedCpu ?? 0;
                  const maxMem = w.capacity?.maxMemoryBytes ?? w.capabilities.memory.total;
                  const resMem = w.capacity?.reservedMemoryBytes ?? 0;
                  return (
                    <tr key={w.workerId} className="hover:bg-[#F9FAFB]">
                      <td className="py-2.5 pr-4 font-mono font-bold text-[#101828]">
                        {w.capabilities.hostname || w.workerId}
                      </td>
                      <td className="py-2.5 pr-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                            w.status === "offline"
                              ? "bg-rose-50 text-rose-700"
                              : w.status === "busy"
                                ? "bg-amber-50 text-amber-700"
                                : "bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {w.status}
                        </span>
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-[#101828]">
                        {resCpu} / {maxCpu} cores
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-[#101828]">
                        {formatBytes(resMem)} / {formatBytes(maxMem)}
                      </td>
                      <td className="py-2.5 font-mono text-[#64748B]">
                        <span className="text-emerald-700 font-bold">{w.completedTasks}</span> /{" "}
                        <span className="text-rose-600 font-bold">{w.failedTasks}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
