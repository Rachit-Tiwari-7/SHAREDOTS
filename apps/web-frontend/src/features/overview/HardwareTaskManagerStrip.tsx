"use client";

import { Cpu, HardDrive, Monitor, Wifi } from "lucide-react";
import React, { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  YAxis,
} from "recharts";
import type { GpuAdapterTelemetry, SystemTelemetry } from "@sharedots/protocol";
import { formatBytes } from "@/lib/format";
import {
  appendHardwareChartHistory,
  getHardwareChartHistory,
  type HardwareChartPoint,
} from "@/lib/telemetryCacheStore";

interface Props {
  telemetry: SystemTelemetry | undefined;
  collectedAt?: number;
  hostname?: string;
  meshConnected?: boolean;
}

interface HardwareHistoryPoint {
  time: string;
  igpu: number;
  dgpu: number;
  rxKbps: number;
  txKbps: number;
  diskPct: number;
}

function formatKbps(kbps: number | undefined): string {
  if (kbps === undefined || !Number.isFinite(kbps)) return "0 Kbps";
  if (kbps >= 1000) return `${(kbps / 1000).toFixed(2)} Mbps`;
  return `${Math.round(kbps)} Kbps`;
}

function formatDiskThroughput(readKbps: number | undefined, writeKbps: number | undefined): string {
  const r = readKbps ?? 0;
  const w = writeKbps ?? 0;
  if (r >= 1024 || w >= 1024) {
    return `${(r / 1024).toFixed(1)} / ${(w / 1024).toFixed(1)} MB/s`;
  }
  return `${r} / ${w} KB/s`;
}

function formatUptime(sec: number | undefined): string {
  if (!sec || sec <= 0) return "—";
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function GpuTelemetryCard({
  badge,
  title,
  adapter,
  dataKey,
  history,
  strokeColor,
  gradId,
  emptyHint,
}: {
  badge: string;
  title: string;
  adapter?: GpuAdapterTelemetry;
  dataKey: "igpu" | "dgpu";
  history: HardwareHistoryPoint[];
  strokeColor: string;
  gradId: string;
  emptyHint: string;
}) {
  const pct = Math.round(adapter?.utilizationPct ?? 0);
  const vals = history.map((h) => h[dataKey]);
  const minVal = vals.length > 0 ? Math.min(...vals) : pct;
  const peakVal = vals.length > 0 ? Math.max(...vals) : pct;

  return (
    <div className="flex flex-col justify-between rounded-xl bg-white p-5 border border-[#E2E8F0] shadow-xs">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-[#101828]">{title}</span>
              <span className="rounded bg-[#F2F4F7] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#475467]">
                {badge}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-[#64748B]" title={adapter?.name || emptyHint}>
              {adapter?.name || emptyHint}
            </p>
          </div>
          <div className="text-right shrink-0">
            <span className="font-mono text-sm font-extrabold text-[#101828]">
              {adapter ? `${pct}%` : "N/A"}
            </span>
            {adapter?.temperatureC !== undefined && (
              <div className="font-mono text-[10px] text-[#64748B]">{Math.round(adapter.temperatureC)}°C</div>
            )}
          </div>
        </div>

        <div className="h-32 w-full pt-2">
          {adapter ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history} margin={{ top: 5, right: 0, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={strokeColor} stopOpacity={0.18} />
                    <stop offset="95%" stopColor={strokeColor} stopOpacity={0.0} />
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
                  dataKey={dataKey}
                  stroke={strokeColor}
                  strokeWidth={2}
                  fillOpacity={1}
                  fill={`url(#${gradId})`}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-full items-center justify-center rounded-lg border border-dashed border-[#E2E8F0] bg-[#FAFAFA] text-[11px] text-[#94A3B8]">
              {emptyHint}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#94A3B8] pt-2 border-t border-[#F8FAFC]">
        <span>Min: {minVal}%</span>
        <span className="truncate">
          {adapter?.vramTotalMb
            ? `VRAM: ${adapter.vramUsedMb ?? 0} / ${adapter.vramTotalMb} MB`
            : adapter?.sharedUsedMb !== undefined
              ? `Shared: ${adapter.sharedUsedMb} MB`
              : adapter?.driverVersion
                ? `Drv ${adapter.driverVersion}`
                : "Inactive"}
        </span>
        <span>Peak: {peakVal}%</span>
      </div>
    </div>
  );
}

/** Task Manager live hardware charts: Integrated GPU, Dedicated GPU, Wi-Fi throughput, Disk & OS metrics. */
export function HardwareTaskManagerStrip({ telemetry, collectedAt, hostname, meshConnected = true }: Props) {
  const hostHistoryKey = hostname || "__local_host__";
  const [history, setHistory] = useState<HardwareChartPoint[]>(() =>
    getHardwareChartHistory(hostHistoryKey),
  );
  const lastSampleTsRef = React.useRef<number>(0);

  useEffect(() => {
    setHistory(getHardwareChartHistory(hostHistoryKey));
    lastSampleTsRef.current = 0;
  }, [hostHistoryKey]);

  const gpus = telemetry?.gpuAdapters ?? [];
  const integratedGpu = gpus.find((g) => g.kind === "integrated");
  const dedicatedGpu = gpus.find((g) => g.kind === "dedicated");
  const net = telemetry?.network;
  const disk = telemetry?.disk;
  const tm = telemetry?.taskManager;

  useEffect(() => {
    if (!telemetry) return;
    if (collectedAt && collectedAt === lastSampleTsRef.current) {
      return;
    }
    if (collectedAt) {
      lastSampleTsRef.current = collectedAt;
    }

    const timeLabel = new Date(collectedAt || Date.now()).toLocaleTimeString([], {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    setHistory(
      appendHardwareChartHistory(
        hostHistoryKey,
        {
          time: timeLabel,
          igpu: Math.round(integratedGpu?.utilizationPct ?? 0),
          dgpu: Math.round(dedicatedGpu?.utilizationPct ?? 0),
          rxKbps: Math.round(net?.rxKbps ?? 0),
          txKbps: Math.round(net?.txKbps ?? 0),
          diskPct: Math.round(disk?.activePct ?? 0),
        },
        collectedAt,
      ),
    );
  }, [
    hostHistoryKey,
    collectedAt,
    telemetry,
    integratedGpu?.utilizationPct,
    dedicatedGpu?.utilizationPct,
    net?.rxKbps,
    net?.txKbps,
    disk?.activePct,
  ]);

  if (!telemetry) {
    return null;
  }

  const chartSeries =
    history.length >= 2
      ? history
      : history.length === 1
        ? [history[0]!, history[0]!]
        : [
            {
              time: "—",
              igpu: Math.round(integratedGpu?.utilizationPct ?? 0),
              dgpu: Math.round(dedicatedGpu?.utilizationPct ?? 0),
              rxKbps: Math.round(net?.rxKbps ?? 0),
              txKbps: Math.round(net?.txKbps ?? 0),
              diskPct: Math.round(disk?.activePct ?? 0),
            },
            {
              time: "now",
              igpu: Math.round(integratedGpu?.utilizationPct ?? 0),
              dgpu: Math.round(dedicatedGpu?.utilizationPct ?? 0),
              rxKbps: Math.round(net?.rxKbps ?? 0),
              txKbps: Math.round(net?.txKbps ?? 0),
              diskPct: Math.round(disk?.activePct ?? 0),
            },
          ];

  const cpuGhz = tm?.cpuClockMhz ? (tm.cpuClockMhz / 1000).toFixed(2) : "—";
  const maxGhz = tm?.cpuMaxClockMhz ? (tm.cpuMaxClockMhz / 1000).toFixed(2) : null;

  return (
    <div className="space-y-4">
      {/* Row: Integrated GPU + Dedicated GPU + Wi-Fi / Network Throughput */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <GpuTelemetryCard
          badge="iGPU"
          title="Integrated GPU"
          adapter={integratedGpu}
          dataKey="igpu"
          history={chartSeries}
          strokeColor="#0284C7"
          gradId="igpuGrad"
          emptyHint="No integrated GPU telemetry"
        />

        <GpuTelemetryCard
          badge="dGPU"
          title="Dedicated GPU"
          adapter={dedicatedGpu}
          dataKey="dgpu"
          history={chartSeries}
          strokeColor="#16A34A"
          gradId="dgpuGrad"
          emptyHint="No dedicated GPU detected"
        />

        {/* Wi-Fi / Network Throughput Card */}
        <div className="flex flex-col justify-between rounded-xl bg-white p-5 border border-[#E2E8F0] shadow-xs">
          <div>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Wifi className="h-3.5 w-3.5 text-[#153026] shrink-0" />
                  <span className="text-xs font-extrabold text-[#101828]">
                    {net?.connectionType === "wifi" ? "Wi-Fi Speed" : "Network Throughput"}
                  </span>
                  {net?.signalPct !== undefined && (
                    <span className="rounded bg-[#B9F046]/30 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#153026]">
                      {net.signalPct}%
                    </span>
                  )}
                </div>
                <p
                  className="mt-0.5 truncate text-[11px] text-[#64748B]"
                  title={net?.ssid ? `${net.ssid} · ${net.adapterName || ""}` : net?.adapterName || "Active NIC"}
                >
                  {net?.ssid
                    ? `${net.ssid}${net.radioType ? ` (${net.radioType})` : ""}`
                    : net?.adapterName || "Primary Network Interface"}
                </p>
              </div>
              <div className="text-right shrink-0 font-mono">
                <div className="text-[11px] font-bold text-[#153026]">↓ {formatKbps(net?.rxKbps)}</div>
                <div className="text-[10px] font-semibold text-[#65A30D]">↑ {formatKbps(net?.txKbps)}</div>
              </div>
            </div>

            <div className="h-32 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartSeries} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="rxGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#153026" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#153026" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="txGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#84CC16" stopOpacity={0.18} />
                      <stop offset="95%" stopColor="#84CC16" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <YAxis tick={{ fontSize: 10, fill: "#94A3B8" }} />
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
                    type="monotone"
                    dataKey="rxKbps"
                    name="Receive (Kbps)"
                    stroke="#153026"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#rxGrad)"
                    isAnimationActive={false}
                  />
                  <Area
                    type="monotone"
                    dataKey="txKbps"
                    name="Send (Kbps)"
                    stroke="#84CC16"
                    strokeWidth={1.75}
                    fillOpacity={1}
                    fill="url(#txGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#94A3B8] pt-2 border-t border-[#F8FAFC]">
            <span>Link: {net?.linkSpeedMbps ? `${net.linkSpeedMbps} Mbps` : "—"}</span>
            <span className="truncate">{net?.adapterName ? net.adapterName.slice(0, 18) : "NIC"}</span>
          </div>
        </div>
      </div>

      {/* Unified Task Manager System & Disk Counters Bar */}
      <div className="rounded-xl bg-white border border-[#E2E8F0] px-5 py-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F1F5F9]">
          <div className="flex items-center gap-2 text-xs font-extrabold text-[#101828]">
            <Monitor className="h-3.5 w-3.5 text-[#153026]" />
            <span>Task Manager Hardware Counters</span>
            {hostname && (
              <span className="rounded bg-[#F2F4F7] px-2 py-0.5 font-mono text-[10px] font-bold text-[#475467]">
                {hostname}
              </span>
            )}
            {!meshConnected && (
              <span className="rounded bg-amber-50 border border-amber-200 px-2 py-0.5 font-mono text-[10px] font-semibold text-amber-800">
                Local host preview · Connect a worker daemon to join mesh
              </span>
            )}
          </div>
          <span className="font-mono text-[11px] text-[#64748B]">
            Uptime {formatUptime(telemetry.uptimeSec)} · Disk {disk?.activePct ?? 0}% active
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 pt-3.5 text-xs">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[11px] text-[#64748B] whitespace-nowrap">
              <Cpu className="h-3 w-3 shrink-0" />
              <span>Clock Speed</span>
            </div>
            <div className="mt-0.5 font-mono font-bold text-[#101828] whitespace-nowrap">
              {cpuGhz} GHz{maxGhz && maxGhz !== cpuGhz ? ` / ${maxGhz}` : ""}
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-[11px] text-[#64748B] whitespace-nowrap">Processes / Threads</div>
            <div className="mt-0.5 font-mono font-bold text-[#101828] whitespace-nowrap">
              {tm?.processCount ?? telemetry.processes?.length ?? "—"} /{" "}
              {tm?.threadCount?.toLocaleString() ?? "—"}
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-[11px] text-[#64748B] whitespace-nowrap">OS Handles</div>
            <div className="mt-0.5 font-mono font-bold text-[#101828] whitespace-nowrap">
              {tm?.handleCount ? tm.handleCount.toLocaleString() : "—"}
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-[11px] text-[#64748B] whitespace-nowrap">Committed RAM</div>
            <div className="mt-0.5 font-mono font-bold text-[#101828] whitespace-nowrap">
              {tm?.committedBytes && tm?.commitLimitBytes
                ? `${formatBytes(tm.committedBytes)} / ${formatBytes(tm.commitLimitBytes)}`
                : "—"}
            </div>
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[11px] text-[#64748B] whitespace-nowrap">
              <HardDrive className="h-3 w-3 shrink-0" />
              <span>Disk R / W</span>
            </div>
            <div className="mt-0.5 font-mono font-bold text-[#101828] whitespace-nowrap">
              {formatDiskThroughput(disk?.readKbps, disk?.writeKbps)}
            </div>
          </div>

          <div className="min-w-0">
            <div className="text-[11px] text-[#64748B] whitespace-nowrap">System Uptime</div>
            <div className="mt-0.5 font-mono font-bold text-[#101828] whitespace-nowrap">
              {formatUptime(telemetry.uptimeSec)}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
