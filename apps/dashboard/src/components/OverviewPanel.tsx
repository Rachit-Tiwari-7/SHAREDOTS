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
      <div className="machined-silver-card rounded-lg p-12 text-center text-xs font-bold text-silver-700 shadow-sm">
        <div className="inline-flex h-9 w-9 animate-spin items-center justify-center rounded-md bg-black text-white mb-3 shadow-md">
          <Activity className="h-4 w-4" />
        </div>
        <div>Connecting to Coordinator telemetry stream...</div>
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
      label: "CPU Cores",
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
      {/* 1. Machined Satin Anodized Silver Metric Cards (Swatch 1 & 3) */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="machined-silver-card machined-silver-card-hover group relative overflow-hidden rounded-lg p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-wider text-silver-700">
                  {c.label}
                </span>
                <div className="flex h-6 w-6 items-center justify-center rounded bg-black text-white shadow-xs border border-silver-600 transition-transform duration-200 group-hover:scale-110">
                  <Icon className="h-3.5 w-3.5" />
                </div>
              </div>
              <div className="mt-2.5 font-mono text-3xl font-black tracking-tight text-black">
                {c.value}
              </div>
              <div className="mt-1 flex items-center gap-1.5 text-[11px] font-bold text-silver-700">
                <span className="h-1.5 w-1.5 rounded-full bg-black" />
                {c.sub}
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. Interactive Cluster Intelligence & Guided Self-Scheduling Explainer Card */}
      <div className="machined-silver-card rounded-lg p-5 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex items-center gap-1.5 rounded bg-black text-white px-2.5 py-0.5 text-xs font-mono font-black border border-silver-600">
                <Sparkles className="h-3 w-3 text-silver-300" />
                DYNAMIC GUIDED SELF-SCHEDULING (GSS)
              </span>
              <span className="rounded bg-silver-300 text-black px-2 py-0.5 text-xs font-mono font-black border border-silver-500">
                Formula: K = ⌈ R / (F · P) ⌉
              </span>
            </div>
            <h2 className="text-base font-black text-black tracking-tight uppercase">
              Heterogeneous Compute Synchronization & Zero Stragglers
            </h2>
            <p className="text-xs font-semibold text-silver-800 leading-relaxed">
              When compute nodes with completely different specifications join your room (e.g. an Apple M-series, high-core Linux workstation, or your friend&apos;s dual-core laptop), Sharedots breaks jobs into micro-chunks. Faster nodes dynamically steal larger slices while slower machines process smaller micro-chunks without hoarders or stragglers.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 font-mono text-xs">
            <div className="titanium-card rounded-md p-3">
              <div className="text-[10px] uppercase font-bold text-silver-400">Lease Window</div>
              <div className="mt-1 text-sm font-black text-white">8.0s Hard Cap</div>
              <div className="text-[10px] text-silver-400">Anti-spoofing watchdog</div>
            </div>
            <div className="titanium-card rounded-md p-3">
              <div className="text-[10px] uppercase font-bold text-silver-400">GSS Factor (F)</div>
              <div className="mt-1 text-sm font-black text-white">2.0 Adaptive</div>
              <div className="text-[10px] text-silver-400">Micro-chunk factor</div>
            </div>
            <div className="titanium-card rounded-md p-3 col-span-2 sm:col-span-1">
              <div className="text-[10px] uppercase font-bold text-silver-400">Heartbeat Rate</div>
              <div className="mt-1 text-sm font-black text-white">5.0s Pulse</div>
              <div className="text-[10px] text-silver-400">Peer liveliness</div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Live Per-Worker Resource Utilization Chart */}
      <div className="machined-silver-card rounded-lg p-5">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-black text-black tracking-tight uppercase">
                Live Resource Utilization per Fleet Node
              </h2>
              <span className="rounded bg-black text-white px-2 py-0.5 font-mono text-[11px] font-black">
                {onlineWorkers.length} online
              </span>
            </div>
            <p className="text-xs font-semibold text-silver-700 mt-0.5">
              Real-time CPU and Memory utilization streamed directly via worker daemon heartbeats
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono font-bold">
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-black border border-silver-700" />
              <span>CPU %</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-silver-500 border border-silver-700" />
              <span>RAM %</span>
            </div>
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="flex h-52 flex-col items-center justify-center rounded-md border border-dashed border-silver-400 bg-silver-100 p-6 text-center text-xs text-silver-700">
            <Boxes className="h-8 w-8 text-silver-600 mb-2" />
            <div className="font-black text-black">No worker nodes currently connected.</div>
            <p className="mt-1 font-medium text-silver-700">
              Start a local daemon with{" "}
              <code className="rounded bg-black text-white px-2 py-0.5 font-mono text-xs">
                sharedots worker start
              </code>{" "}
              or onboard remote nodes with the button above.
            </p>
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#8A9096" opacity={0.35} />
                <XAxis dataKey="name" stroke="#141618" fontSize={11} fontWeight="bold" tickLine={false} />
                <YAxis domain={[0, 100]} stroke="#141618" fontSize={11} fontWeight="bold" unit="%" tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#141618",
                    borderColor: "#4B5158",
                    color: "#FFFFFF",
                    borderRadius: "6px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.35)",
                    fontSize: "11px",
                    fontWeight: 700,
                  }}
                  cursor={{ fill: "rgba(138, 144, 150, 0.2)" }}
                />
                <Bar dataKey="cpuPct" name="CPU %" fill="#000000" radius={[2, 2, 0, 0]} />
                <Bar dataKey="memPct" name="RAM %" fill="#6B7279" radius={[2, 2, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
