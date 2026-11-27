"use client";

import React, { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatDuration } from "@/lib/format";
import { pushAppNotification } from "@/lib/notificationsStore";
import type { BenchmarkReport } from "@/lib/types";
import {
  BarChart3,
  Clock,
  ArrowRightLeft,
  Gauge,
  TrendingUp,
  Zap,
  Layers,
  BarChart2,
  CheckCircle2,
  Download,
  Info,
} from "lucide-react";

interface Props {
  benchmarks: BenchmarkReport[];
}

export function BenchmarksPanel({ benchmarks }: Props) {
  const [viewMode, setViewMode] = useState<"grouped" | "stacked">("grouped");
  const [activeBarIndex, setActiveBarIndex] = useState<number | null>(null);

  if (benchmarks.length === 0) {
    return (
      <div className="rounded-2xl bg-white p-12 text-center text-xs font-semibold text-neutral-500 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] border border-neutral-200/80">
        <BarChart3 className="mx-auto h-8 w-8 text-neutral-400 mb-3" />
        <p className="text-sm font-bold text-neutral-800 mb-1">No Benchmark Reports Found</p>
        <p className="text-xs text-neutral-500 mb-4">
          Recorded benchmark metrics will automatically appear here when execution profiles are generated.
        </p>
        <div className="inline-flex items-center gap-2 font-mono text-[11px] bg-neutral-100 text-neutral-700 px-3 py-1.5 rounded-lg border border-neutral-200">
          <span>Run</span>
          <code className="text-[#0F172A] font-bold">sharedots bench</code>
          <span>or</span>
          <code className="text-[#0F172A] font-bold">./scripts/e2e.sh</code>
        </div>
      </div>
    );
  }

  const chartData = benchmarks.slice(0, 8).map((b, idx) => {
    const single = Math.round(b.singleMachineMs);
    const dist = Math.round(b.distributedWallClockMs);
    const transfer = Math.round(b.transferOverheadMs);
    const pureCompute = Math.max(0, dist - transfer);
    const speedupVal = dist > 0 ? (single / dist).toFixed(2) : "1.00";

    return {
      index: idx,
      name: `${b.matrixSize}×${b.matrixSize}`,
      workers: `${b.workerCount}w`,
      fullName: `${b.matrixSize}×${b.matrixSize} (${b.workerCount} worker${b.workerCount === 1 ? "" : "s"})`,
      singleMachineMs: single,
      distributedMs: dist,
      transferOverheadMs: transfer,
      pureComputeMs: pureCompute,
      speedup: speedupVal,
      efficiency: (b.parallelEfficiency * 100).toFixed(1),
    };
  });

  const latest = benchmarks[0]!;
  const maxSpeedup = Math.max(...benchmarks.map((b) => b.speedup));

  const downloadFile = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    downloadFile(
      `sharedots-benchmarks-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(benchmarks, null, 2),
      "application/json",
    );
    pushAppNotification({
      kind: "success",
      category: "benchmark",
      title: "Exported benchmark report (JSON)",
      detail: `Downloaded ${benchmarks.length} benchmark run(s) as JSON.`,
      actionLabel: "Benchmarks",
      actionTarget: { type: "tab", tab: "benchmarks" },
    });
  };

  const handleExportCsv = () => {
    const headers = [
      "matrixSize",
      "workerCount",
      "singleMachineMs",
      "distributedWallClockMs",
      "transferOverheadMs",
      "speedup",
      "parallelEfficiency",
    ];
    const rows = benchmarks.map((b) =>
      [
        b.matrixSize,
        b.workerCount,
        b.singleMachineMs,
        b.distributedWallClockMs,
        b.transferOverheadMs,
        b.speedup.toFixed(4),
        b.parallelEfficiency.toFixed(4),
      ].join(","),
    );
    downloadFile(
      `sharedots-benchmarks-${new Date().toISOString().slice(0, 10)}.csv`,
      [headers.join(","), ...rows].join("\n"),
      "text/csv",
    );
    pushAppNotification({
      kind: "success",
      category: "benchmark",
      title: "Exported benchmark report (CSV)",
      detail: `Downloaded ${benchmarks.length} benchmark run(s) as spreadsheet CSV.`,
      actionLabel: "Benchmarks",
      actionTarget: { type: "tab", tab: "benchmarks" },
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Header Metric Cards (Greenish & Blackish theme matching Dashboard shell & Overview) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <ModernMetricCard
          label="Single-Machine Time"
          value={formatDuration(latest.singleMachineMs)}
          icon={<Clock className="h-4 w-4 text-[#111315]" />}
          badge="Baseline"
          badgeColor="bg-[#111315] text-white border-[#1F2328]"
        />
        <ModernMetricCard
          label="Distributed Wall-Clock"
          value={formatDuration(latest.distributedWallClockMs)}
          icon={<Zap className="h-4 w-4 text-[#15803D]" />}
          badge="Accelerated"
          badgeColor="bg-[#B9F046]/25 text-[#153026] border-[#B9F046]/50 font-bold"
        />
        <ModernMetricCard
          label="Transfer Overhead"
          value={formatDuration(latest.transferOverheadMs)}
          icon={<ArrowRightLeft className="h-4 w-4 text-[#153026]" />}
          badge="I/O Latency"
          badgeColor="bg-[#153026]/10 text-[#153026] border-[#153026]/20 font-semibold"
        />
        <ModernMetricCard
          label="Speedup Factor"
          value={`${latest.speedup.toFixed(2)}x`}
          icon={<TrendingUp className="h-4 w-4 text-[#15803D]" />}
          badge={`${maxSpeedup.toFixed(2)}x Peak`}
          badgeColor="bg-[#B9F046]/20 text-[#153026] border-[#B9F046]/40 font-bold"
        />
        <ModernMetricCard
          label="Parallel Efficiency"
          value={`${(latest.parallelEfficiency * 100).toFixed(1)}%`}
          icon={<Gauge className="h-4 w-4 text-[#153026]" />}
          badge="Cluster Yield"
          badgeColor="bg-[#153026]/10 text-[#153026] border-[#153026]/20 font-semibold"
        />
      </div>

      {/* 2. Main Visual Benchmark Card */}
      <div className="rounded-2xl bg-white p-6 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] border border-[#E2E8F0]">
        {/* Top Header & View Mode Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#F1F5F9]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-lg bg-[#153026] text-[#B9F046] border border-[#1F2328]">
                <BarChart3 className="h-4 w-4" />
              </span>
              <h2 className="text-base font-extrabold text-[#101828] tracking-tight">
                Single-Machine vs. Distributed Execution Time
              </h2>
            </div>
            <p className="hidden md:flex mt-1.5 text-xs text-[#64748B] font-medium items-center gap-1.5">
              <span>Empirical benchmark profiling from</span>
              <code className="font-mono bg-[#F1F5F9] text-[#101828] px-1.5 py-0.5 rounded text-[11px] border border-[#E2E8F0]">
                scripts/bench/results/
              </code>
            </p>
          </div>

          {/* Interactive View Mode Controls (Blackish & Greenish theme) */}
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#334155] transition cursor-pointer"
              title="Export benchmarks as CSV"
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] px-2.5 py-1.5 text-xs font-semibold text-[#334155] transition cursor-pointer"
              title="Export benchmarks as JSON"
            >
              <Download className="h-3.5 w-3.5" />
              <span>JSON</span>
            </button>
            <span className="text-[11px] font-medium text-[#94A3B8] mr-1 hidden md:inline ml-1">
              Layout:
            </span>
            <div className="inline-flex rounded-xl bg-[#F1F5F9] p-1 border border-[#E2E8F0]">
              <button
                type="button"
                onClick={() => setViewMode("grouped")}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                  viewMode === "grouped"
                    ? "bg-[#153026] text-[#B9F046] shadow-xs"
                    : "text-[#64748B] hover:text-[#101828]"
                }`}
              >
                <BarChart2 className="h-3.5 w-3.5" />
                <span>Side-by-Side</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("stacked")}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                  viewMode === "stacked"
                    ? "bg-[#153026] text-[#B9F046] shadow-xs"
                    : "text-[#64748B] hover:text-[#101828]"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Stacked Breakdown</span>
              </button>
            </div>
          </div>
        </div>

        {/* Legend Pills - strictly Greenish & Blackish */}
        <div className="flex flex-wrap items-center gap-5 pt-4 pb-2 text-xs font-medium text-[#475467]">
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-gradient-to-tr from-[#0F172A] to-[#334155] shadow-xs" />
            <span className="font-semibold text-[#101828]">Single-Machine Baseline</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-gradient-to-tr from-[#84CC16] to-[#B9F046] shadow-xs" />
            <span className="font-extrabold text-[#153026]">Distributed Wall-Clock</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full bg-gradient-to-tr from-[#153026] to-[#059669] shadow-xs" />
            <span>Transfer & Network Overhead</span>
          </div>
        </div>

        {/* High-Fidelity SVG Bar Chart */}
        <div className="h-80 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 24, right: 16, left: 4, bottom: 8 }}
              onMouseMove={(state: any) => {
                if (state?.isTooltipActive && typeof state?.activeTooltipIndex === "number") {
                  setActiveBarIndex(state.activeTooltipIndex);
                } else {
                  setActiveBarIndex(null);
                }
              }}
              onMouseLeave={() => setActiveBarIndex(null)}
            >
              {/* Cohesive Greenish and Blackish Gradients matching Dashboard */}
              <defs>
                {/* 1. Accelerated Neon Lime Green Gradient (#B9F046) */}
                <linearGradient id="distLimeGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#D9F99D" />
                  <stop offset="100%" stopColor="#B9F046" />
                </linearGradient>

                {/* 2. Deep Obsidian Black Gradient (Single-Machine baseline) */}
                <linearGradient id="obsidianBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#334155" />
                  <stop offset="100%" stopColor="#0F172A" />
                </linearGradient>

                {/* 3. Deep Forest Emerald Gradient (Transfer Overhead) */}
                <linearGradient id="forestEmeraldGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#059669" />
                  <stop offset="100%" stopColor="#153026" />
                </linearGradient>
              </defs>

              {/* Light horizontal-only grid lines */}
              <CartesianGrid strokeDasharray="4 4" stroke="#F1F5F9" vertical={false} />

              <XAxis
                dataKey="name"
                stroke="#64748B"
                fontSize={11}
                fontWeight={600}
                tickLine={false}
                axisLine={{ stroke: "#E2E8F0" }}
                dy={6}
              />

              <YAxis
                stroke="#64748B"
                fontSize={11}
                fontWeight={600}
                unit="ms"
                tickLine={false}
                axisLine={false}
                tickFormatter={(val) => (val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val)}
              />

              {/* Floating Custom Dark Pill Tooltip (Obsidian with Lime & Emerald accents) */}
              <Tooltip
                content={<ModernChartTooltip />}
                cursor={{ fill: "rgba(21, 48, 38, 0.05)", radius: 8 }}
              />

              {viewMode === "grouped" ? (
                <>
                  {/* Single-Machine Baseline Bar (Obsidian Black) */}
                  <Bar
                    dataKey="singleMachineMs"
                    name="Single-Machine Baseline"
                    fill="url(#obsidianBarGrad)"
                    radius={[8, 8, 2, 2]}
                    maxBarSize={36}
                  />

                  {/* Distributed Wall-Clock Bar (Signature Neon Green) */}
                  <Bar
                    dataKey="distributedMs"
                    name="Distributed Wall-Clock"
                    fill="url(#distLimeGrad)"
                    radius={[8, 8, 2, 2]}
                    maxBarSize={36}
                  />

                  {/* Transfer Overhead Bar (Forest Emerald) */}
                  <Bar
                    dataKey="transferOverheadMs"
                    name="Transfer Overhead"
                    fill="url(#forestEmeraldGrad)"
                    radius={[8, 8, 2, 2]}
                    maxBarSize={36}
                  />
                </>
              ) : (
                <>
                  {/* Stacked Breakdown: Pure Compute + Transfer Overhead vs Baseline */}
                  <Bar
                    dataKey="pureComputeMs"
                    name="Pure Distributed Compute"
                    stackId="distributedStack"
                    fill="url(#distLimeGrad)"
                    radius={[0, 0, 4, 4]}
                    maxBarSize={48}
                  />
                  <Bar
                    dataKey="transferOverheadMs"
                    name="Transfer Overhead"
                    stackId="distributedStack"
                    fill="url(#forestEmeraldGrad)"
                    radius={[8, 8, 0, 0]}
                    maxBarSize={48}
                  />
                  <Bar
                    dataKey="singleMachineMs"
                    name="Single-Machine Baseline"
                    fill="url(#obsidianBarGrad)"
                    radius={[8, 8, 2, 2]}
                    maxBarSize={48}
                  />
                </>
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Footer Insight Callout in Forest Green & Lime */}
        <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl bg-[#153026]/5 border border-[#153026]/15 text-xs text-[#153026]">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 text-[#15803D] shrink-0" />
            <span className="font-medium">
              Workloads with larger matrix dimensions (e.g. <strong>2048×2048</strong>) exhibit superior parallel efficiency as compute volume outweighs network serialisation.
            </span>
          </div>
          <span className="font-mono text-[11px] font-extrabold text-[#B9F046] bg-[#153026] px-2.5 py-1 rounded-md border border-[#153026] shadow-2xs self-start sm:self-auto">
            Peak Speedup: {maxSpeedup.toFixed(2)}x
          </span>
        </div>
      </div>

      {/* 3. Recorded Benchmark Runs Table */}
      <div className="rounded-2xl bg-white p-6 shadow-[0_4px_24px_-4px_rgba(0,0,0,0.06)] border border-[#E2E8F0]">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-extrabold text-[#101828] tracking-tight">
              Empirical Benchmark Runs Table
            </h2>
            <p className="hidden md:block text-xs text-[#64748B]">
              Detailed breakdown of latency, compute vs transfer overhead, and speedup multipliers
            </p>
          </div>
          <span className="shrink-0 whitespace-nowrap text-xs font-mono text-[#64748B] font-semibold bg-[#F1F5F9] px-2.5 py-0.5 rounded border border-[#E2E8F0]">
            {benchmarks.length} runs recorded
          </span>
        </div>

        {/* Mobile Benchmark Cards (< md) */}
        <div className="md:hidden space-y-2.5">
          {benchmarks.map((b, idx) => {
            const isTopRun = b.speedup === maxSpeedup;
            return (
              <div
                key={b.file || idx}
                className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-xs space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#101828]">
                      {b.matrixSize}×{b.matrixSize}
                    </div>
                    <div className="text-[11px] text-[#64748B]">
                      {b.partitions} micro-chunks · {b.workload || "matmul"} · {b.workerCount} node{b.workerCount === 1 ? "" : "s"}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 whitespace-nowrap inline-flex items-center font-mono font-bold px-2 py-0.5 rounded-full text-[11px] ${
                      isTopRun
                        ? "bg-[#153026] text-[#B9F046] border border-[#153026]"
                        : "bg-white text-[#101828] border border-[#E2E8F0]"
                    }`}
                  >
                    {b.speedup.toFixed(2)}x
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E2E8F0] font-mono text-[11px]">
                  <div>
                    <span className="block text-[10px] uppercase text-[#64748B] font-sans">Single vs Dist</span>
                    <span className="font-bold text-[#101828]">
                      {formatDuration(b.singleMachineMs)} → {formatDuration(b.distributedWallClockMs)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase text-[#64748B] font-sans">Transfer / Eff.</span>
                    <span className="font-semibold text-[#059669]">
                      {formatDuration(b.transferOverheadMs)} · {(b.parallelEfficiency * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Benchmarks Table (>= md, unchanged) */}
        <div className="hidden md:block overflow-x-auto rounded-xl border border-[#E2E8F0]">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[#101828] font-bold uppercase tracking-wider text-[11px]">
                <th className="py-3 px-4">Matrix & Partition</th>
                <th className="py-3 px-3">Workers</th>
                <th className="py-3 px-3">Single-Machine</th>
                <th className="py-3 px-3">Distributed</th>
                <th className="py-3 px-3">Transfer I/O</th>
                <th className="py-3 px-3">Speedup</th>
                <th className="py-3 px-3">Parallel Eff.</th>
                <th className="py-3 px-4 text-right">Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-mono">
              {benchmarks.map((b, idx) => {
                const isTopRun = b.speedup === maxSpeedup;
                return (
                  <tr
                    key={b.file || idx}
                    className={`transition-colors hover:bg-[#153026]/5 ${
                      activeBarIndex === idx ? "bg-[#153026]/10" : ""
                    }`}
                  >
                    <td className="py-3 px-4 font-bold text-[#101828]">
                      <div className="font-sans font-semibold text-xs text-[#101828]">
                        {b.matrixSize}×{b.matrixSize}
                      </div>
                      <div className="text-[10px] text-[#94A3B8] font-normal">
                        {b.partitions} micro-chunks · {b.workload || "matmul"}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#101828]">
                      <span className="inline-flex items-center gap-1 font-mono bg-[#F1F5F9] px-2 py-0.5 rounded text-[11px] border border-[#E2E8F0]">
                        {b.workerCount} node{b.workerCount === 1 ? "" : "s"}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[#101828] font-semibold">
                      {formatDuration(b.singleMachineMs)}
                    </td>
                    <td className="py-3 px-3 font-extrabold text-[#153026]">
                      {formatDuration(b.distributedWallClockMs)}
                    </td>
                    <td className="py-3 px-3 text-[#059669] font-medium">
                      {formatDuration(b.transferOverheadMs)}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1 font-bold px-2 py-0.5 rounded-full text-[11px] ${
                          isTopRun
                            ? "bg-[#153026] text-[#B9F046] border border-[#153026]"
                            : "bg-[#F1F5F9] text-[#101828] border border-[#E2E8F0]"
                        }`}
                      >
                        {b.speedup.toFixed(2)}x
                      </span>
                    </td>
                    <td className="py-3 px-3 text-[#64748B] font-medium">
                      {(b.parallelEfficiency * 100).toFixed(1)}%
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          b.verifiedAccurate
                            ? "bg-[#153026]/10 text-[#153026] border border-[#153026]/30"
                            : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {b.verifiedAccurate ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#153026]" />
                            <span>np.allclose OK</span>
                          </>
                        ) : (
                          <span>FAILED</span>
                        )}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// Modern Top Metric Card (Clean white card with cohesive greenish & blackish accents)
function ModernMetricCard({
  label,
  value,
  icon,
  badge,
  badgeColor,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  badge: string;
  badgeColor: string;
}) {
  return (
    <div className="rounded-2xl p-5 transition-all relative overflow-hidden bg-white border border-[#E2E8F0] shadow-[0_4px_20px_-4px_rgba(0,0,0,0.04)] hover:shadow-md">
      <div className="flex items-center justify-between mb-3">
        <span className="p-2 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]">
          {icon}
        </span>
        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${badgeColor}`}>
          {badge}
        </span>
      </div>
      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
        {label}
      </div>
      <div className="mt-1 font-mono text-2xl font-black tracking-tight text-[#101828]">
        {value}
      </div>
    </div>
  );
}

// Floating Modern Dark Tooltip (Inspired by clean floating dark pill badge with greenish palette)
function ModernChartTooltip({ active, payload, label }: any) {
  if (!active || !payload || !payload.length) return null;

  const single = payload.find((p: any) => p.dataKey === "singleMachineMs")?.value ?? 0;
  const dist = payload.find((p: any) => p.dataKey === "distributedMs")?.value ?? 0;
  const transfer = payload.find((p: any) => p.dataKey === "transferOverheadMs")?.value ?? 0;
  const pureCompute = payload.find((p: any) => p.dataKey === "pureComputeMs")?.value ?? 0;
  const speedup = dist > 0 ? (single / dist).toFixed(2) : "0.00";

  return (
    <div className="rounded-xl bg-[#090A0F] border border-[#27272A] p-3.5 shadow-2xl text-white font-sans min-w-[220px] space-y-2.5 animate-in fade-in zoom-in-95 duration-100">
      <div className="flex items-center justify-between border-b border-neutral-800 pb-2">
        <span className="font-mono text-xs font-bold text-neutral-200">{label}</span>
        <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#153026] text-[#B9F046] border border-[#B9F046]/40 font-bold">
          {speedup}x speedup
        </span>
      </div>

      <div className="space-y-1.5 text-xs font-mono">
        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-neutral-400">
            <span className="w-2.5 h-2.5 rounded-full bg-[#94A3B8]" />
            Single-Machine:
          </span>
          <span className="font-semibold text-white">{single.toLocaleString()} ms</span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-neutral-400">
            <span className="w-2.5 h-2.5 rounded-full bg-[#B9F046]" />
            Distributed Wall-Clock:
          </span>
          <span className="font-bold text-[#B9F046]">{dist.toLocaleString()} ms</span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-neutral-400">
            <span className="w-2.5 h-2.5 rounded-full bg-[#34D399]" />
            Transfer Overhead:
          </span>
          <span className="font-semibold text-[#6EE7B7]">{transfer.toLocaleString()} ms</span>
        </div>

        {pureCompute > 0 && (
          <div className="flex items-center justify-between gap-3 pt-1 border-t border-neutral-800/60 text-[11px]">
            <span className="text-neutral-500">Pure Matrix Kernel:</span>
            <span className="text-neutral-300">{pureCompute.toLocaleString()} ms</span>
          </div>
        )}
      </div>
    </div>
  );
}
