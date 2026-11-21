"use client";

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
import type { BenchmarkReport } from "@/lib/types";

interface Props {
  benchmarks: BenchmarkReport[];
}

export function BenchmarksPanel({ benchmarks }: Props) {
  if (benchmarks.length === 0) {
    return (
      <div className="rounded-lg border border-slate-800/90 bg-navy-900 p-8 text-center text-sm text-slate-400">
        No real benchmark reports found in <code className="font-mono text-blue-300">scripts/bench/results/*.json</code>.
        Run <code className="font-mono text-blue-300">./scripts/e2e.sh</code> or{" "}
        <code className="font-mono text-blue-300">sharedots bench</code> to generate real measurements.
      </div>
    );
  }

  const chartData = benchmarks.slice(0, 8).map((b) => ({
    name: `${b.matrixSize}x${b.matrixSize} (${b.workerCount}w)`,
    singleMachineMs: Math.round(b.singleMachineMs),
    distributedMs: Math.round(b.distributedWallClockMs),
    transferOverheadMs: Math.round(b.transferOverheadMs),
  }));

  const latest = benchmarks[0]!;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <MetricCard label="Single-Machine Time" value={formatDuration(latest.singleMachineMs)} />
        <MetricCard
          label="Distributed Wall-Clock"
          value={formatDuration(latest.distributedWallClockMs)}
        />
        <MetricCard
          label="Transfer Overhead"
          value={formatDuration(latest.transferOverheadMs)}
        />
        <MetricCard label="Speedup" value={`${latest.speedup.toFixed(2)}x`} />
        <MetricCard
          label="Parallel Efficiency"
          value={`${(latest.parallelEfficiency * 100).toFixed(1)}%`}
        />
      </div>

      <div className="rounded-lg border border-slate-800/90 bg-navy-900 p-5">
        <h2 className="mb-1 text-sm font-semibold text-slate-100">
          Single-Machine vs. Distributed Execution (ms)
        </h2>
        <p className="mb-4 text-xs text-slate-400">
          Loaded directly from real JSON reports in <code className="font-mono">scripts/bench/results/</code>
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} unit="ms" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0c1220",
                  borderColor: "#334155",
                  fontSize: "12px",
                }}
              />
              <Legend />
              <Bar dataKey="singleMachineMs" name="Single-Machine (ms)" fill="#64748b" radius={[4, 4, 0, 0]} />
              <Bar dataKey="distributedMs" name="Distributed Wall-Clock (ms)" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="transferOverheadMs" name="Transfer Overhead (ms)" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="rounded-lg border border-slate-800/90 bg-navy-900 p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-100">Recorded Benchmark Runs</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2 pr-3 font-medium">File</th>
                <th className="py-2 pr-3 font-medium">Matrix</th>
                <th className="py-2 pr-3 font-medium">Workers</th>
                <th className="py-2 pr-3 font-medium">Local</th>
                <th className="py-2 pr-3 font-medium">Distributed</th>
                <th className="py-2 pr-3 font-medium">Transfer</th>
                <th className="py-2 pr-3 font-medium">Speedup</th>
                <th className="py-2 font-medium">Accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 font-mono">
              {benchmarks.map((b) => (
                <tr key={b.file} className="hover:bg-navy-850/60">
                  <td className="py-2 pr-3 text-blue-300">{b.file}</td>
                  <td className="py-2 pr-3">
                    {b.matrixSize}×{b.matrixSize} ({b.partitions}p)
                  </td>
                  <td className="py-2 pr-3">{b.workerCount}</td>
                  <td className="py-2 pr-3">{formatDuration(b.singleMachineMs)}</td>
                  <td className="py-2 pr-3">{formatDuration(b.distributedWallClockMs)}</td>
                  <td className="py-2 pr-3">{formatDuration(b.transferOverheadMs)}</td>
                  <td className="py-2 pr-3">{b.speedup.toFixed(2)}x</td>
                  <td className={b.verifiedAccurate ? "py-2 text-emerald-300" : "py-2 text-rose-400"}>
                    {b.verifiedAccurate ? "np.allclose OK" : "FAILED"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-800/90 bg-navy-900 p-4">
      <div className="text-xs uppercase tracking-wider text-slate-400">{label}</div>
      <div className="mt-2 font-mono text-xl font-semibold text-slate-100">{value}</div>
    </div>
  );
}
