"use client";

import { Cpu, HardDrive, Layers, Server, Zap } from "lucide-react";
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
      <div className="rounded-lg border border-slate-800 bg-navy-900 p-8 text-center text-sm text-slate-400">
        Waiting for live telemetry from Coordinator API...
      </div>
    );
  }

  const onlineWorkers = workers.filter((w) => w.status !== "offline");
  const chartData = onlineWorkers.map((w) => ({
    name: w.workerId.slice(0, 14),
    cpuPct: Number(w.capabilities.cpu.utilization.toFixed(1)),
    memPct: Number(w.capabilities.memory.utilization.toFixed(1)),
  }));

  const cards = [
    {
      label: "Online Workers",
      value: `${overview.workersOnline} / ${overview.workersTotal}`,
      sub: `${overview.roomsCount} active room(s)`,
      icon: Server,
      accent: "text-blue-400",
    },
    {
      label: "Available CPU Cores",
      value: String(overview.totalCpuCores),
      sub: `${overview.reservedCpu} core(s) reserved`,
      icon: Cpu,
      accent: "text-violet-400",
    },
    {
      label: "Available Memory",
      value: formatBytes(overview.availableMemoryBytes),
      sub: `of ${formatBytes(overview.totalMemoryBytes)} total`,
      icon: HardDrive,
      accent: "text-emerald-400",
    },
    {
      label: "Connected GPUs",
      value: String(overview.totalGpus),
      sub: overview.totalGpus === 0 ? "No opt-in CUDA GPUs" : "Opt-in GPU compute ready",
      icon: Zap,
      accent: "text-amber-400",
    },
    {
      label: "Jobs",
      value: String(overview.jobs.total),
      sub: `${overview.jobs.active} active · ${overview.jobs.completed} ok · ${overview.jobs.failed} fail`,
      icon: Layers,
      accent: "text-sky-400",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="rounded-lg border border-slate-800/90 bg-navy-900 p-4 shadow-sm"
            >
              <div className="flex items-center justify-between text-xs uppercase tracking-wider text-slate-400">
                <span>{c.label}</span>
                <Icon className={`h-4 w-4 ${c.accent}`} />
              </div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-100">
                {c.value}
              </div>
              <div className="mt-1 text-xs text-slate-400">{c.sub}</div>
            </div>
          );
        })}
      </div>

      <div className="rounded-lg border border-slate-800/90 bg-navy-900 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Live Per-Worker Resource Utilization
            </h2>
            <p className="text-xs text-slate-400">
              Real-time CPU &amp; RAM percentages reported via 5s Rust daemon heartbeats
            </p>
          </div>
          <span className="rounded border border-slate-700/80 bg-navy-850 px-2 py-0.5 font-mono text-xs text-slate-300">
            {onlineWorkers.length} online
          </span>
        </div>

        {chartData.length === 0 ? (
          <div className="flex h-56 items-center justify-center rounded border border-dashed border-slate-800 text-sm text-slate-500">
            No workers currently online. Start a worker daemon with{" "}
            <code className="mx-1 rounded bg-navy-850 px-1.5 py-0.5 font-mono text-xs text-blue-300">
              sharedots worker start
            </code>
          </div>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} unit="%" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0c1220",
                    borderColor: "#334155",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="cpuPct" name="CPU %" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="memPct" name="RAM %" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
