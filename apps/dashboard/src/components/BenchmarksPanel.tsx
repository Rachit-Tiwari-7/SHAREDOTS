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
import { BarChart3 } from "lucide-react";

interface Props {
  benchmarks: BenchmarkReport[];
}

export function BenchmarksPanel({ benchmarks }: Props) {
  if (benchmarks.length === 0) {
    return (
      <div className="machined-silver-card rounded-lg p-10 text-center text-xs font-semibold text-silver-700 shadow-sm border border-silver-300">
        No benchmark reports found in <code className="font-mono bg-black text-white px-2 py-0.5 rounded">scripts/bench/results/*.json</code>.
        Run <code className="font-mono bg-black text-white px-2 py-0.5 rounded">./scripts/e2e.sh</code> or{" "}
        <code className="font-mono bg-black text-white px-2 py-0.5 rounded">sharedots bench</code> to record real-world latency and speedup benchmarks.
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
      {/* Metric Cards */}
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
        <MetricCard label="Speedup Factor" value={`${latest.speedup.toFixed(2)}x`} />
        <MetricCard
          label="Parallel Efficiency"
          value={`${(latest.parallelEfficiency * 100).toFixed(1)}%`}
        />
      </div>

      {/* Bar Chart */}
      <div className="machined-silver-card rounded-lg p-6 shadow-sm border border-silver-300">
        <h2 className="text-base font-black text-black tracking-tight uppercase flex items-center gap-2">
          <BarChart3 className="h-4 w-4" />
          Single-Machine vs. Distributed Execution Time (ms)
        </h2>
        <p className="mb-6 text-xs font-semibold text-silver-700">
          Loaded from empirical benchmark measurements in <code className="font-mono">scripts/bench/results/</code>
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#CBD5E1" opacity={0.6} />
              <XAxis dataKey="name" stroke="#000000" fontSize={11} fontWeight={700} tickLine={false} />
              <YAxis stroke="#000000" fontSize={11} fontWeight={700} unit="ms" tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#09090B",
                  borderColor: "#3F3F46",
                  color: "#FFFFFF",
                  borderRadius: "8px",
                  fontSize: "12px",
                  fontWeight: 600,
                  boxShadow: "0 10px 25px rgba(0,0,0,0.4)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "12px", paddingTop: "10px", fontWeight: 600 }} />
              <Bar dataKey="singleMachineMs" name="Single-Machine (ms)" fill="#8A9096" radius={[4, 4, 0, 0]} />
              <Bar dataKey="distributedMs" name="Distributed Wall-Clock (ms)" fill="#000000" radius={[4, 4, 0, 0]} />
              <Bar dataKey="transferOverheadMs" name="Transfer Overhead (ms)" fill="#4B5158" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recorded Runs Table */}
      <div className="machined-silver-card rounded-lg p-6 shadow-sm border border-silver-300">
        <h2 className="mb-4 text-base font-black text-black tracking-tight uppercase">Recorded Benchmark Runs</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-silver-300 text-black font-black uppercase tracking-wider text-[11px]">
                <th className="py-2.5 pr-3">File</th>
                <th className="py-2.5 pr-3">Matrix</th>
                <th className="py-2.5 pr-3">Workers</th>
                <th className="py-2.5 pr-3">Local</th>
                <th className="py-2.5 pr-3">Distributed</th>
                <th className="py-2.5 pr-3">Transfer</th>
                <th className="py-2.5 pr-3">Speedup</th>
                <th className="py-2.5">Accuracy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-silver-200 font-mono">
              {benchmarks.map((b) => (
                <tr key={b.file} className="hover:bg-white/70 transition-colors">
                  <td className="py-3 pr-3 font-bold text-black">{b.file}</td>
                  <td className="py-3 pr-3 text-black font-semibold">
                    {b.matrixSize}×{b.matrixSize} ({b.partitions}p)
                  </td>
                  <td className="py-3 pr-3 font-black text-black">{b.workerCount}</td>
                  <td className="py-3 pr-3 text-silver-800 font-semibold">{formatDuration(b.singleMachineMs)}</td>
                  <td className="py-3 pr-3 font-black text-black">{formatDuration(b.distributedWallClockMs)}</td>
                  <td className="py-3 pr-3 text-silver-700 font-semibold">{formatDuration(b.transferOverheadMs)}</td>
                  <td className="py-3 pr-3 font-black text-black">{b.speedup.toFixed(2)}x</td>
                  <td className="py-3">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                        b.verifiedAccurate
                          ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                          : "bg-rose-100 text-rose-900 border border-rose-300"
                      }`}
                    >
                      {b.verifiedAccurate ? "np.allclose OK" : "FAILED"}
                    </span>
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
    <div className="machined-silver-card machined-silver-card-hover group rounded-lg p-5 shadow-xs border border-silver-300">
      <div className="text-[10px] uppercase tracking-wider font-black text-silver-700">{label}</div>
      <div className="mt-2 font-mono text-2xl font-black tracking-tight text-black">{value}</div>
    </div>
  );
}
