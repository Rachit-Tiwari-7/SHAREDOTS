"use client";

import { Check, Copy } from "lucide-react";
import { CircuitLogoSvg } from "@/components/logo";
import { useState } from "react";
import { formatBytes } from "@/lib/format";
import type { LiveWorker, OverviewData, RoomSummary } from "@/lib/types";

interface Props {
  overview: OverviewData | null;
  workers: LiveWorker[];
  rooms: RoomSummary[];
  cliRoomId: string | null;
}

/** Full-bleed Resource Quota & Guardrails view aligned cleanly with horizontal dividers. */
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
  const onlineCount = workers.filter((w) => w.status !== "offline").length;

  const workerCmd = `sharedots worker start --cpu-limit ${cpuLimitPct} --memory-limit ${memoryLimitMb} --cache-max-mb ${cacheMaxMb}`;

  const handleCopy = () => {
    void navigator.clipboard?.writeText(workerCmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="w-full px-4 py-5 sm:px-6 lg:px-8 lg:py-7 bg-white divide-y divide-[#EAECF0]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 pb-4 sm:pb-6">
        <div className="flex items-center gap-3 sm:gap-3.5 min-w-0">
          <CircuitLogoSvg size="36px" />
          <div className="min-w-0">
            <h1 className="text-base font-extrabold text-[#101828] tracking-tight">
              Mesh Resource Quotas &amp; Guardrails
            </h1>
            <p className="hidden md:block text-xs text-[#64748B] mt-0.5">
              Cluster-wide compute capacity, worker daemon caps, and live per-node reservations.
            </p>
          </div>
        </div>
        <span className="shrink-0 whitespace-nowrap rounded-full bg-[#F1F5F9] px-2.5 py-0.5 sm:rounded-none sm:bg-transparent sm:p-0 font-mono text-[11px] sm:text-xs font-semibold sm:font-normal text-[#475467] sm:text-[#64748B]">
          {onlineCount} / {workers.length} nodes online
        </span>
      </div>

      {/* Unified Capacity Metrics Strip (2x2 cards on mobile, unboxed 4-col strip on desktop) */}
      <section className="py-4 sm:py-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
          <div className="space-y-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
            <p className="text-[11px] sm:text-xs font-bold text-[#64748B]">Mesh CPU Capacity</p>
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <span className="text-xl sm:text-2xl font-extrabold text-[#101828]">{totalCpu}</span>
              <span className="font-mono text-[11px] sm:text-xs text-[#64748B]">
                cores ({reservedCpu} reserved)
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0] sm:bg-[#F1F5F9]">
              <div className="h-full rounded-full bg-[#B9F046]" style={{ width: `${cpuPct}%` }} />
            </div>
          </div>

          <div className="space-y-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
            <p className="text-[11px] sm:text-xs font-bold text-[#64748B]">Mesh Memory Pool</p>
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <span className="text-xl sm:text-2xl font-extrabold text-[#101828]">
                {formatBytes(totalMem)}
              </span>
              <span className="font-mono text-[11px] sm:text-xs text-[#64748B]">
                {formatBytes(availMem)} free
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E2E8F0] sm:bg-[#F1F5F9]">
              <div className="h-full rounded-full bg-[#153026]" style={{ width: `${memPct}%` }} />
            </div>
          </div>

          <div className="space-y-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
            <p className="text-[11px] sm:text-xs font-bold text-[#64748B]">GPU Accelerators</p>
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <span className="text-xl sm:text-2xl font-extrabold text-[#101828]">{totalGpus}</span>
              <span className="font-mono text-[11px] sm:text-xs text-[#64748B]">
                CUDA / ROCm / Metal
              </span>
            </div>
            <p className="hidden md:block text-[11px] text-[#64748B]">
              Opt in on workers with <code className="font-mono text-[#101828]">--gpu</code>
            </p>
          </div>

          <div className="space-y-1.5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
            <p className="text-[11px] sm:text-xs font-bold text-[#64748B]">Active Rooms</p>
            <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <span className="text-xl sm:text-2xl font-extrabold text-[#101828]">{rooms.length}</span>
              <span className="font-mono text-[11px] sm:text-xs text-[#64748B]">
                {cliRoomId ? `active: ${cliRoomId.slice(0, 12)}` : "isolated"}
              </span>
            </div>
            <p className="hidden md:block text-[11px] text-[#64748B]">
              {onlineCount} of {workers.length} workers online
            </p>
          </div>
        </div>
      </section>

      {/* Local Worker Quota & Guardrail Builder */}
      <section className="py-4 sm:py-6 space-y-4 sm:space-y-5">
        <div>
          <h2 className="text-sm font-extrabold text-[#101828]">
            Local Worker Quota &amp; Guardrail Builder
          </h2>
          <p className="hidden md:block text-xs text-[#64748B] mt-0.5">
            Configure safe CPU, RAM, and SHA-256 LRU disk cache limits before joining a node.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 p-3 md:rounded-none md:border-0 md:bg-transparent md:p-0">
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
              className="mt-2.5 w-full accent-[#153026] cursor-pointer"
            />
            <p className="hidden md:block mt-1 text-[11px] text-[#64748B]">
              Flag: --cpu-limit {cpuLimitPct}
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 p-3 md:rounded-none md:border-0 md:bg-transparent md:p-0">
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
              className="mt-2.5 w-full accent-[#153026] cursor-pointer"
            />
            <p className="hidden md:block mt-1 text-[11px] text-[#64748B]">
              Enforced via RLIMIT_AS watchdog
            </p>
          </div>

          <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/80 p-3 md:rounded-none md:border-0 md:bg-transparent md:p-0">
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
              className="mt-2.5 w-full accent-[#153026] cursor-pointer"
            />
            <p className="hidden md:block mt-1 text-[11px] text-[#64748B]">
              Content-addressed SHA-256 disk cache
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 rounded-lg border border-[#E2E8F0] bg-[#111315] px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs text-white">
          <code className="font-mono text-[11px] text-[#B9F046] break-all">{workerCmd}</code>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 self-end sm:self-auto rounded-md bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-bold text-white transition-colors cursor-pointer shrink-0"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#B9F046]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy CLI"}
          </button>
        </div>
      </section>

      {/* Per-Worker Reservation Ledger */}
      <section className="py-4 sm:py-6 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-[#101828]">Per-Worker Reservation Ledger</h2>
            <p className="hidden md:block text-xs text-[#64748B] mt-0.5">
              Live CPU, memory, and task allocation across registered worker daemons.
            </p>
          </div>
          <span className="shrink-0 whitespace-nowrap font-mono text-xs text-[#64748B]">
            {workers.length} nodes
          </span>
        </div>

        {workers.length === 0 ? (
          <p className="py-6 text-xs text-[#94A3B8]">
            No active worker reservations yet. Start a daemon to see live quota usage.
          </p>
        ) : (
          <>
            {/* Mobile Worker Reservation Cards */}
            <div className="md:hidden space-y-2.5">
              {workers.map((w) => {
                const maxCpu = w.capacity?.maxCpu ?? w.capabilities.cpu.cores;
                const resCpu = w.capacity?.reservedCpu ?? 0;
                const maxMem = w.capacity?.maxMemoryBytes ?? w.capabilities.memory.total;
                const resMem = w.capacity?.reservedMemoryBytes ?? 0;
                return (
                  <div
                    key={w.workerId}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-mono text-xs font-bold text-[#101828]">
                        {w.capabilities.hostname || w.workerId}
                      </span>
                      <span
                        className={`shrink-0 whitespace-nowrap inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          w.status === "offline"
                            ? "bg-rose-50 text-rose-700"
                            : w.status === "busy"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {w.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 border-t border-[#E2E8F0]/80 pt-2 text-[11px]">
                      <div>
                        <span className="block text-[9px] font-bold uppercase tracking-wider text-[#94A3B8]">
                          CPU Reserved
                        </span>
                        <span className="font-mono font-semibold text-[#101828]">
                          {resCpu} / {maxCpu} cores
                        </span>
                      </div>
                      <div>
                        <span className="block text-[9px] font-bold uppercase tracking-wider text-[#94A3B8]">
                          Memory Reserved
                        </span>
                        <span className="font-mono font-semibold text-[#101828]">
                          {formatBytes(resMem)} / {formatBytes(maxMem)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#E2E8F0]/80 pt-2 text-[11px] font-mono">
                      <span className="text-[10px] font-sans font-bold uppercase tracking-wider text-[#94A3B8]">
                        Tasks (Done / Failed)
                      </span>
                      <span>
                        <span className="text-emerald-700 font-bold">{w.completedTasks}</span>
                        {" / "}
                        <span className="text-rose-600 font-bold">{w.failedTasks}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Reservation Ledger Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] font-bold uppercase text-[#64748B]">
                  <th className="py-2.5 pr-4">Node</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">CPU Reserved</th>
                  <th className="py-2.5 pr-4">Memory Reserved</th>
                  <th className="py-2.5">Tasks (Done / Failed)</th>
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
          </>
        )}
      </section>
    </div>
  );
}
