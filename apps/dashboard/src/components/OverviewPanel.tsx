"use client";

import {
  Activity,
  ArrowRight,
  Boxes,
  Cpu,
  Flame,
  HardDrive,
  Layers,
  Network,
  Server,
  Shield,
  Sparkles,
  Zap,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatBytes } from "@/lib/format";
import type { LiveWorker, OverviewData } from "@/lib/types";

interface Props {
  overview: OverviewData | null;
  workers: LiveWorker[];
}

export function OverviewPanel({ overview, workers }: Props) {
  if (!overview) {
    return (
      <div className="silver-card rounded-2xl p-12 text-center text-sm font-medium text-silver-600 shadow-md">
        <div className="inline-flex h-10 w-10 animate-spin items-center justify-center rounded-full bg-black text-white mb-3">
          <Activity className="h-5 w-5" />
        </div>
        <div>Waiting for real-time telemetry from Coordinator API...</div>
      </div>
    );
  }

  const onlineWorkers = workers.filter((w) => w.status !== "offline");
  const chartData = onlineWorkers.map((w) => ({
    name: w.capabilities.hostname || w.workerId.slice(0, 14),
    cpuPct: Number(w.capabilities.cpu.utilization.toFixed(1)),
    memPct: Number(w.capabilities.memory.utilization.toFixed(1)),
  }));

  const cards = [
    {
      label: "Fleet Workers",
      value: `${overview.workersOnline} / ${overview.workersTotal}`,
      sub: `${overview.roomsCount} active room(s) online`,
      icon: Server,
    },
    {
      label: "Aggregate CPU Cores",
      value: String(overview.totalCpuCores),
      sub: `${overview.reservedCpu} core(s) reserved`,
      icon: Cpu,
    },
    {
      label: "Distributed Memory",
      value: formatBytes(overview.availableMemoryBytes),
      sub: `of ${formatBytes(overview.totalMemoryBytes)} total`,
      icon: HardDrive,
    },
    {
      label: "Accelerators (GPUs)",
      value: String(overview.totalGpus),
      sub: overview.totalGpus === 0 ? "CPU / WASM compute" : "Hardware accelerated",
      icon: Zap,
    },
    {
      label: "Distributed Jobs",
      value: String(overview.jobs.total),
      sub: `${overview.jobs.active} active · ${overview.jobs.completed} done`,
      icon: Layers,
    },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Top Specular Silver Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="silver-card silver-card-hover group relative overflow-hidden rounded-2xl p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-silver-600">
                  {c.label}
                </span>
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-black text-white shadow-sm transition-transform duration-300 group-hover:scale-110">
                  <Icon className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="mt-3 font-mono text-3xl font-extrabold tracking-tight text-black">
                {c.value}
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-silver-600">
                <span className="h-1.5 w-1.5 rounded-full bg-black/60" />
                {c.sub}
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. Interactive Cluster Intelligence & Guided Self-Scheduling Explainer Card */}
      <div className="silver-card rounded-2xl p-6 relative overflow-hidden border border-silver-300 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1.5 rounded-full bg-black text-silver-100 px-3 py-1 text-xs font-mono font-semibold">
                <Sparkles className="h-3.5 w-3.5 text-silver-300" />
                DYNAMIC GUIDED SELF-SCHEDULING (GSS)
              </span>
              <span className="rounded-full bg-silver-200/90 text-black px-2.5 py-0.5 text-xs font-mono font-bold border border-silver-300">
                Formula: K = ⌈ R / (F · P) ⌉
              </span>
            </div>
            <h2 className="text-lg font-extrabold text-black tracking-tight">
              Heterogeneous Compute Synchronization & Zero Stragglers
            </h2>
            <p className="text-xs text-silver-700 leading-relaxed">
              When compute nodes with completely different specifications join your room (e.g. an Apple M-series, high-core Linux workstation, or your friend&apos;s dual-core laptop), Sharedots breaks jobs into micro-chunks. Faster nodes steal larger slices while slower machines process smaller micro-chunks without hoarders or stragglers.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 font-mono text-xs">
            <div className="rounded-xl border border-silver-300/80 bg-white/70 p-3 shadow-sm">
              <div className="text-[10px] uppercase font-bold text-silver-500">Lease Window</div>
              <div className="mt-1 text-base font-extrabold text-black">8.0s Hard Cap</div>
              <div className="text-[10px] text-silver-600">Anti-spoofing watchdog</div>
            </div>
            <div className="rounded-xl border border-silver-300/80 bg-white/70 p-3 shadow-sm">
              <div className="text-[10px] uppercase font-bold text-silver-500">GSS Factor (F)</div>
              <div className="mt-1 text-base font-extrabold text-black">2.0 Adaptive</div>
              <div className="text-[10px] text-silver-600">Micro-chunk factor</div>
            </div>
            <div className="rounded-xl border border-silver-300/80 bg-white/70 p-3 shadow-sm col-span-2 sm:col-span-1">
              <div className="text-[10px] uppercase font-bold text-silver-500">Heartbeat Rate</div>
              <div className="mt-1 text-base font-extrabold text-black">5.0s Pulse</div>
              <div className="text-[10px] text-silver-600">Peer liveliness</div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Live Per-Worker Resource Utilization Chart */}
      <div className="silver-card rounded-2xl p-6 shadow-md border border-silver-300">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-black tracking-tight">
                Live Resource Utilization per Fleet Node
              </h2>
              <span className="rounded-full bg-black text-white px-2 py-0.5 font-mono text-[11px] font-bold">
                {onlineWorkers.length} online
              </span>
            </div>
            <p className="text-xs text-silver-600 mt-0.5">
              Real-time CPU and Memory utilization streamed directly via worker daemon heartbeats
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono font-medium">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-black" />
              <span>CPU %</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-silver-400" />
              <span>RAM %</span>
            </div>
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-silver-300 bg-white/40 p-6 text-center text-xs text-silver-600">
            <Boxes className="h-8 w-8 text-silver-400 mb-2 animate-bounce" />
            <div className="font-semibold text-black">No worker nodes currently connected.</div>
            <p className="mt-1 text-silver-600">
              Start a local daemon with{" "}
              <code className="rounded bg-black text-silver-100 px-2 py-0.5 font-mono text-xs">
                sharedots worker start
              </code>{" "}
              or onboard remote nodes with the button above.
            </p>
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" opacity={0.6} />
                <XAxis dataKey="name" stroke="#475569" fontSize={12} tickLine={false} />
                <YAxis domain={[0, 100]} stroke="#475569" fontSize={12} unit="%" tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#09090B",
                    borderColor: "#27272A",
                    color: "#FFFFFF",
                    borderRadius: "12px",
                    boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
                    fontSize: "12px",
                    fontWeight: 500,
                  }}
                  cursor={{ fill: "rgba(148, 163, 184, 0.15)" }}
                />
                <Bar dataKey="cpuPct" name="CPU %" fill="#000000" radius={[6, 6, 0, 0]} />
                <Bar dataKey="memPct" name="RAM %" fill="#94A3B8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
