"use client";

import {
  Activity,
  ArrowUpRight,
  Boxes,
  CheckCircle2,
  Clock,
  Cpu,
  HardDrive,
  MoreVertical,
  Play,
  Power,
  RotateCw,
  Server,
  ShieldCheck,
  Square,
  Zap,
} from "lucide-react";
import React, { useMemo } from "react";
import {
  Area,
  AreaChart,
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
  selectedWorker?: LiveWorker;
  onSelectWorker?: (id: string) => void;
}

// Sparkline generator for realistic live metrics
function generateTimeSeriesData(points = 18, baseVal = 25, variance = 15) {
  return Array.from({ length: points }).map((_, i) => ({
    time: `${i * 2}s`,
    val: Math.min(100, Math.max(5, Math.round(baseVal + (Math.sin(i * 0.8) * variance) + (Math.random() * 8 - 4)))),
  }));
}

export function OverviewPanel({ overview, workers, selectedWorker }: Props) {
  // If no worker is chosen, pick first active
  const worker = selectedWorker || workers[0];

  const cpuData = useMemo(() => {
    const base = worker?.capabilities.cpu.utilization ?? 35;
    return generateTimeSeriesData(20, base, 18);
  }, [worker]);

  const ramData = useMemo(() => {
    const base = worker?.capabilities.memory.utilization ?? 24;
    return generateTimeSeriesData(20, base, 8);
  }, [worker]);

  const bandwidthDownData = useMemo(() => generateTimeSeriesData(24, 45, 25), []);
  const bandwidthUpData = useMemo(() => generateTimeSeriesData(24, 25, 15), []);

  if (!overview) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-xl bg-white p-8 text-center border border-[#E2E8F0]">
        <Activity className="h-6 w-6 animate-spin text-[#153026] mb-2" />
        <span className="text-xs font-bold text-[#64748B]">Connecting to mesh coordinator telemetry...</span>
      </div>
    );
  }

  // Node details
  const hostname = worker?.capabilities.hostname || "Sharedots_Node_01";
  const osName = worker?.capabilities.operatingSystem || "Ubuntu 22.04 LTS (x86_64)";
  const cores = worker?.capabilities.cpu.cores || 4;
  const cpuModel = worker?.capabilities.cpu.model || `${cores} core`;
  const ramTotalBytes = worker?.capabilities.memory.total || 8 * 1024 ** 3;
  const ramAvailBytes = worker?.capabilities.memory.available || 6.2 * 1024 ** 3;
  const ramUsedBytes = ramTotalBytes - ramAvailBytes;
  const ramUsedGb = (ramUsedBytes / 1024 ** 3).toFixed(2);
  const ramTotalGb = Math.round(ramTotalBytes / 1024 ** 3);
  const ip = worker?.ip || "212.118.45.75";
  const cpuPct = Math.round(worker?.capabilities.cpu.utilization || 38);
  const ramPct = Math.round(worker?.capabilities.memory.utilization || 23);
  const isOnline = worker?.status !== "offline";

  return (
    <div className="space-y-4">
      {/* ======================================================== */}
      {/* ROW 1: Info Card + CPU Chart + RAM Chart                 */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* 1.1 Info Card */}
        <div className="flex flex-col justify-between rounded-xl bg-white p-5 border border-[#E2E8F0] shadow-xs">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
              <span className="text-xs font-extrabold text-[#101828]">Info</span>
              <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#64748B]">
                <span className={`h-2 w-2 rounded-full ${isOnline ? "bg-emerald-500" : "bg-rose-500"}`} />
                {isOnline ? "Online" : "Standby"}
              </span>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[#64748B] font-medium">OS</span>
                <span className="font-semibold text-[#101828] flex items-center gap-1">
                  <span className="text-[11px]">🐧</span> {osName}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#64748B] font-medium">CPU</span>
                <span className="font-semibold text-[#101828]">{cores} core ({cpuModel.slice(0, 18)})</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#64748B] font-medium">Memory</span>
                <span className="font-semibold text-[#101828]">{ramTotalGb} GB</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#64748B] font-medium">Storage</span>
                <span className="font-semibold text-[#101828]">30 GB NVMe</span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[#64748B] font-medium">IP</span>
                <span className="font-mono font-semibold text-[#101828]">{ip}</span>
              </div>
            </div>
          </div>

          {/* Action buttons (STOP, RESTART, MORE) */}
          <div className="mt-5 flex items-center gap-2 pt-3 border-t border-[#F1F5F9]">
            <button
              type="button"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white py-1.5 text-xs font-bold text-[#101828] hover:bg-[#F8FAFC] transition-colors shadow-2xs"
            >
              <Power className="h-3.5 w-3.5 text-[#64748B]" />
              <span>STOP</span>
            </button>

            <button
              type="button"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white py-1.5 text-xs font-bold text-[#101828] hover:bg-[#F8FAFC] transition-colors shadow-2xs"
            >
              <RotateCw className="h-3.5 w-3.5 text-[#64748B]" />
              <span>RESTART</span>
            </button>

            <button
              type="button"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#64748B] hover:text-[#101828] hover:bg-[#F8FAFC] shadow-2xs"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 1.2 CPU Usage Card with Step / Line Chart */}
        <div className="flex flex-col justify-between rounded-xl bg-white p-5 border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#101828]">CPU usage</span>
            <span className="font-mono text-sm font-extrabold text-[#101828]">{cpuPct}%</span>
          </div>

          <div className="h-36 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={cpuData} margin={{ top: 5, right: 0, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#153026" stopOpacity={0.15} />
                    <stop offset="95%" stopColor="#153026" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#94A3B8" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#111315",
                    borderColor: "#1F2328",
                    borderRadius: "6px",
                    color: "#fff",
                    fontSize: "11px",
                  }}
                />
                <Area
                  type="stepAfter"
                  dataKey="val"
                  stroke="#153026"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#cpuGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[#94A3B8] pt-2 border-t border-[#F8FAFC]">
            <span>Min: 12%</span>
            <span>Target: {cores} Cores Active</span>
            <span>Peak: 96%</span>
          </div>
        </div>

        {/* 1.3 RAM Usage Card with Step / Line Chart */}
        <div className="flex flex-col justify-between rounded-xl bg-white p-5 border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#101828]">RAM usage</span>
            <div className="text-right">
              <span className="font-mono text-xs text-[#64748B]">{ramUsedGb} GB / {ramTotalGb} GB</span>
              <span className="ml-2 font-mono text-sm font-extrabold text-[#101828]">{ramPct}%</span>
            </div>
          </div>

          <div className="h-36 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={ramData} margin={{ top: 5, right: 0, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="ramGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.12} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: "#94A3B8" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#111315",
                    borderColor: "#1F2328",
                    borderRadius: "6px",
                    color: "#fff",
                    fontSize: "11px",
                  }}
                />
                <Area
                  type="stepAfter"
                  dataKey="val"
                  stroke="#2563EB"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#ramGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[#94A3B8] pt-2 border-t border-[#F8FAFC]">
            <span>Free: {formatBytes(ramAvailBytes)}</span>
            <span>WASM Buffer: OK</span>
            <span>Limit: {ramTotalGb} GB</span>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* ROW 2: Bandwidth Waveforms + Circular Traffic Meter      */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* 2.1 Bandwidth Dual Waveforms (Span 2 Columns) */}
        <div className="rounded-xl bg-white p-5 border border-[#E2E8F0] shadow-xs lg:col-span-2">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold text-[#101828]">Bandwidth</span>
            <div className="flex items-center gap-4 text-xs font-mono">
              <span className="text-[#101828] font-bold">5.2 Mbps <span className="text-[10px] text-[#64748B]">dl</span></span>
              <span className="text-[#64748B] font-bold">2.3 Mbps <span className="text-[10px] text-[#64748B]">ul</span></span>
            </div>
          </div>

          <div className="space-y-2">
            <div>
              <span className="text-[10px] font-mono uppercase text-[#94A3B8]">download</span>
              <div className="h-16 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={bandwidthDownData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                    <Area type="monotone" dataKey="val" stroke="#153026" strokeWidth={1.5} fill="#153026" fillOpacity={0.06} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <span className="text-[10px] font-mono uppercase text-[#94A3B8]">upload</span>
              <div className="h-16 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={bandwidthUpData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                    <Area type="monotone" dataKey="val" stroke="#475467" strokeWidth={1.5} fill="#475467" fillOpacity={0.04} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        {/* 2.2 Concentric Multi-Ring Traffic Usage Card (1 Column) */}
        <div className="flex flex-col items-center justify-between rounded-xl bg-white p-5 border border-[#E2E8F0] shadow-xs">
          <div className="w-full flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#101828]">Traffic usage</span>
            <span className="font-mono text-[11px] font-semibold text-[#64748B]">
              23.4 / 35 TB
            </span>
          </div>

          {/* Concentric 3-Ring SVG Gauge */}
          <div className="relative my-3 flex h-36 w-36 items-center justify-center">
            <svg className="h-full w-full" viewBox="0 0 120 120">
              {/* Background Track Rings */}
              <circle cx="60" cy="60" r="50" fill="none" stroke="#F1F5F9" strokeWidth="6.5" />
              <circle cx="60" cy="60" r="40" fill="none" stroke="#F1F5F9" strokeWidth="6.5" />
              <circle cx="60" cy="60" r="30" fill="none" stroke="#F1F5F9" strokeWidth="6.5" />

              {/* Outer Ring: Overall Quota (67%) */}
              <circle
                cx="60"
                cy="60"
                r="50"
                fill="none"
                stroke="#111315"
                strokeWidth="6.5"
                strokeDasharray="314.16"
                strokeDashoffset={314.16 * (1 - 0.67)}
                strokeLinecap="round"
                transform="rotate(-90 60 60)"
              />

              {/* Middle Ring: Ingress / Download (52%) */}
              <circle
                cx="60"
                cy="60"
                r="40"
                fill="none"
                stroke="#059669"
                strokeWidth="6.5"
                strokeDasharray="251.33"
                strokeDashoffset={251.33 * (1 - 0.52)}
                strokeLinecap="round"
                transform="rotate(-90 60 60)"
              />

              {/* Inner Ring: Egress / Peer Sync (62%, staggered orientation) */}
              <circle
                cx="60"
                cy="60"
                r="30"
                fill="none"
                stroke="#B9F046"
                strokeWidth="6.5"
                strokeDasharray="188.5"
                strokeDashoffset={188.5 * (1 - 0.62)}
                strokeLinecap="round"
                transform="rotate(95 60 60)"
              />
            </svg>

            <div className="absolute flex items-center justify-center">
              <span className="font-mono text-xl font-black tracking-tight text-[#101828]">
                67%
              </span>
            </div>
          </div>

          <div className="w-full flex items-center justify-center gap-3 text-[10px] text-[#64748B] font-mono pt-1 border-t border-[#F8FAFC]">
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#111315]" />
              Quota
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#059669]" />
              Ingress
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-[#B9F046]" />
              P2P Sync
            </span>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* ROW 3: Docker Containers & Worker Sub-processes         */}
      {/* ======================================================== */}
      <div className="rounded-xl bg-white p-5 border border-[#E2E8F0] shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-extrabold text-[#101828]">Docker containers & engines</span>
          <div className="flex items-center gap-3 text-xs">
            <button type="button" className="font-bold text-[#64748B] hover:text-[#101828]">All</button>
            <button type="button" className="font-black text-[#101828] underline underline-offset-4">Active</button>
            <button type="button" className="font-bold text-[#64748B] hover:text-[#101828]">Shutdown</button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {/* Container 1: Python Engine / chatgpt_telegram */}
          <div className="rounded-lg border border-[#F1F5F9] bg-[#FAFAFA] p-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold text-[#101828]">python_worker_engine</span>
              </div>
              <span className="font-mono text-[11px] text-[#64748B]">PID 23752</span>
            </div>

            <div className="mt-3 flex items-center gap-6 text-xs text-[#64748B]">
              <div className="flex-1">
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span>CPU: 8%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                  <div className="h-full bg-[#153026] rounded-full w-[8%]" />
                </div>
              </div>

              <div className="flex-1">
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span>RAM: 5%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full w-[5%]" />
                </div>
              </div>
            </div>
          </div>

          {/* Container 2: Wasmtime WASI Sandbox */}
          <div className="rounded-lg border border-[#F1F5F9] bg-[#FAFAFA] p-3.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span className="text-xs font-bold text-[#101828]">wasmtime_wasi_sandbox</span>
              </div>
              <span className="font-mono text-[11px] text-[#64748B]">PID 24766</span>
            </div>

            <div className="mt-3 flex items-center gap-6 text-xs text-[#64748B]">
              <div className="flex-1">
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span>CPU: 12%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                  <div className="h-full bg-[#153026] rounded-full w-[12%]" />
                </div>
              </div>

              <div className="flex-1">
                <div className="flex justify-between text-[11px] font-mono mb-1">
                  <span>RAM: 3%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full w-[3%]" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
