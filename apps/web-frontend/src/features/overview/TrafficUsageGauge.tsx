"use client";

import { formatBytes } from "@/lib/format";
import type { OverviewData } from "@/lib/types";

interface Props {
  overview: OverviewData;
}

/** Concentric 3-ring SVG cluster capacity gauge driven by real Coordinator telemetry. */
export function TrafficUsageGauge({ overview }: Props) {
  const cpuPct =
    overview.totalCpuCores > 0
      ? Math.min(100, Math.round((overview.reservedCpu / overview.totalCpuCores) * 100))
      : 0;

  const usedMemBytes = Math.max(0, overview.totalMemoryBytes - overview.availableMemoryBytes);
  const ramPct =
    overview.totalMemoryBytes > 0
      ? Math.min(100, Math.round((usedMemBytes / overview.totalMemoryBytes) * 100))
      : 0;

  const nodesOnlinePct =
    overview.workersTotal > 0
      ? Math.min(100, Math.round((overview.workersOnline / overview.workersTotal) * 100))
      : 0;

  return (
    <div className="flex flex-col items-center justify-between rounded-xl bg-white p-5 border border-[#E2E8F0] shadow-xs">
      <div className="w-full flex items-center justify-between">
        <span className="text-xs font-extrabold text-[#101828]">Cluster capacity</span>
        <span className="font-mono text-[11px] font-semibold text-[#64748B]">
          {overview.workersOnline}/{overview.workersTotal} nodes
        </span>
      </div>

      <div className="relative my-3 flex h-36 w-36 items-center justify-center">
        <svg className="h-full w-full" viewBox="0 0 120 120">
          {/* Background Track Rings */}
          <circle cx="60" cy="60" r="50" fill="none" stroke="#F1F5F9" strokeWidth="6.5" />
          <circle cx="60" cy="60" r="40" fill="none" stroke="#F1F5F9" strokeWidth="6.5" />
          <circle cx="60" cy="60" r="30" fill="none" stroke="#F1F5F9" strokeWidth="6.5" />

          {/* Outer Ring: Nodes Online (%) */}
          <circle
            cx="60"
            cy="60"
            r="50"
            fill="none"
            stroke="#111315"
            strokeWidth="6.5"
            strokeDasharray="314.16"
            strokeDashoffset={314.16 * (1 - nodesOnlinePct / 100)}
            strokeLinecap="round"
            transform="rotate(-90 60 60)"
          />

          {/* Middle Ring: Memory Used (%) */}
          <circle
            cx="60"
            cy="60"
            r="40"
            fill="none"
            stroke="#059669"
            strokeWidth="6.5"
            strokeDasharray="251.33"
            strokeDashoffset={251.33 * (1 - ramPct / 100)}
            strokeLinecap="round"
            transform="rotate(-90 60 60)"
          />

          {/* Inner Ring: CPU Reserved (%) */}
          <circle
            cx="60"
            cy="60"
            r="30"
            fill="none"
            stroke="#B9F046"
            strokeWidth="6.5"
            strokeDasharray="188.5"
            strokeDashoffset={188.5 * (1 - cpuPct / 100)}
            strokeLinecap="round"
            transform="rotate(-90 60 60)"
          />
        </svg>

        <div className="absolute flex flex-col items-center justify-center">
          <span className="font-mono text-xl font-black tracking-tight text-[#101828]">
            {nodesOnlinePct}%
          </span>
          <span className="font-mono text-[9px] text-[#64748B]">
            {formatBytes(overview.totalMemoryBytes)}
          </span>
        </div>
      </div>

      <div className="w-full flex items-center justify-center gap-3 text-[10px] text-[#64748B] font-mono pt-1 border-t border-[#F8FAFC]">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#111315]" />
          Nodes
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#059669]" />
          RAM
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#B9F046]" />
          CPU
        </span>
      </div>
    </div>
  );
}
