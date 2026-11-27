"use client";

import {
  Activity,
  KeyRound,
  Plus,
  Server,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  YAxis,
} from "recharts";
import { formatBytes, formatHeartbeatAge } from "@/lib/format";
import {
  appendOverviewChartHistory,
  getCachedHostTelemetry,
  getOverviewChartHistory,
  setCachedHostTelemetry,
  type OverviewChartPoint,
} from "@/lib/telemetryCacheStore";
import type { LiveJob, LiveWorker, OverviewData } from "@/lib/types";
import type { SystemTelemetry } from "@sharedots/protocol";
import { HardwareTaskManagerStrip } from "./HardwareTaskManagerStrip";
import { TrafficUsageGauge } from "./TrafficUsageGauge";
import { WorkerProcessInspector } from "./WorkerProcessInspector";

interface Props {
  overview: OverviewData | null;
  workers: LiveWorker[];
  jobs?: LiveJob[];
  selectedWorker?: LiveWorker;
  onSelectWorker?: (id: string) => void;
  onOpenOnboardModal?: () => void;
  onOpenJoinModal?: () => void;
}

interface TelemetryPoint {
  time: string;
  cpu: number;
  ram: number;
  activeJobs: number;
  completedJobs: number;
}

export function OverviewPanel({
  overview,
  workers,
  jobs = [],
  selectedWorker,
  onOpenOnboardModal,
  onOpenJoinModal,
}: Props) {
  const worker = selectedWorker || workers[0];
  const workerHistoryKey = worker?.workerId || "__cluster__";
  const [history, setHistory] = useState<OverviewChartPoint[]>(() =>
    getOverviewChartHistory(workerHistoryKey),
  );
  const [jobFilter, setJobFilter] = useState<"all" | "active" | "completed">("all");
  const [localHostTelemetry, setLocalHostTelemetry] = useState<{
    hostname: string;
    collectedAt: number;
    systemTelemetry: SystemTelemetry;
  } | null>(() => getCachedHostTelemetry());
  const lastChartTsRef = React.useRef<number>(0);

  // Poll fallback host telemetry only if online worker isn't already reporting systemTelemetry
  const hasOnlineWorker = Boolean(worker && worker.status !== "offline");
  const workerHasSystemTelemetry = Boolean(worker?.capabilities.systemTelemetry);
  const coordinatorSettledEmpty = overview !== null && !hasOnlineWorker;

  useEffect(() => {
    if (coordinatorSettledEmpty) {
      setLocalHostTelemetry(null);
      return;
    }
    if (!hasOnlineWorker || workerHasSystemTelemetry) {
      return;
    }
    let active = true;
    let inFlight = false;
    const pollHost = async () => {
      if (inFlight) return;
      if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
      inFlight = true;
      try {
        const res = await fetch("/api/host-telemetry", { cache: "no-store" });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          hostname?: string;
          collectedAt?: number;
          systemTelemetry?: SystemTelemetry;
        };
        if (active && data.hostname && data.systemTelemetry) {
          const nextSnap = {
            hostname: data.hostname,
            collectedAt: data.collectedAt || Date.now(),
            systemTelemetry: data.systemTelemetry,
          };
          setCachedHostTelemetry(nextSnap);
          setLocalHostTelemetry(nextSnap);
        }
      } catch {
        // ignore transient errors
      } finally {
        inFlight = false;
      }
    };

    void pollHost();
    const timer = setInterval(() => void pollHost(), 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [hasOnlineWorker, workerHasSystemTelemetry, coordinatorSettledEmpty]);

  // Restore saved rolling chart history when switching back to a worker node
  useEffect(() => {
    setHistory(getOverviewChartHistory(workerHistoryKey));
    lastChartTsRef.current = 0;
  }, [workerHistoryKey]);

  // Append real polled samples from Coordinator only when overview.ts advances (deduped across tab switches)
  useEffect(() => {
    if (!overview) return;
    const sampleTs = overview.ts || 0;
    if (sampleTs > 0 && sampleTs === lastChartTsRef.current) {
      return;
    }
    if (sampleTs > 0) {
      lastChartTsRef.current = sampleTs;
    }

    const sampleCpu = worker
      ? Math.round(worker.capabilities.cpu.utilization ?? 0)
      : overview.totalCpuCores > 0
        ? Math.round((overview.reservedCpu / overview.totalCpuCores) * 100)
        : 0;

    const sampleRam = worker
      ? Math.round(worker.capabilities.memory.utilization ?? 0)
      : overview.totalMemoryBytes > 0
        ? Math.round(
            ((overview.totalMemoryBytes - overview.availableMemoryBytes) /
              overview.totalMemoryBytes) *
              100,
          )
        : 0;

    const timeLabel = new Date(overview.ts || Date.now()).toLocaleTimeString([], {
      hour12: false,
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });

    setHistory(
      appendOverviewChartHistory(
        workerHistoryKey,
        {
          time: timeLabel,
          cpu: Math.min(100, Math.max(0, sampleCpu)),
          ram: Math.min(100, Math.max(0, sampleRam)),
          activeJobs: overview.jobs.active,
          completedJobs: overview.jobs.completed,
        },
        sampleTs,
      ),
    );
  }, [
    workerHistoryKey,
    overview?.ts,
    overview?.totalCpuCores,
    overview?.reservedCpu,
    overview?.totalMemoryBytes,
    overview?.availableMemoryBytes,
    overview?.jobs.active,
    overview?.jobs.completed,
    worker?.capabilities.cpu.utilization,
    worker?.capabilities.memory.utilization,
    worker,
    overview,
  ]);

  if (!overview) {
    return (
      <div className="flex h-64 flex-col items-center justify-center rounded-xl bg-white p-8 text-center border border-[#E2E8F0]">
        <Activity className="h-6 w-6 animate-spin text-[#153026] mb-2" />
        <span className="text-xs font-bold text-[#64748B]">
          Connecting to mesh coordinator telemetry...
        </span>
      </div>
    );
  }

  // Real node details (strictly from live Coordinator data — no mock fallbacks)
  const hasWorker = Boolean(worker);
  const osName = worker
    ? `${worker.capabilities.operatingSystem} (${worker.capabilities.architecture})`
    : "No node connected";
  const cores = worker ? worker.capabilities.cpu.cores : overview.totalCpuCores;
  const cpuModel = worker?.capabilities.cpu.model || "";
  const ramTotalBytes = worker ? worker.capabilities.memory.total : overview.totalMemoryBytes;
  const ramAvailBytes = worker ? worker.capabilities.memory.available : overview.availableMemoryBytes;
  const ramUsedBytes = Math.max(0, ramTotalBytes - ramAvailBytes);
  const ip = worker?.ip || "—";
  const gpuCount = worker ? worker.capabilities.gpus?.length ?? 0 : overview.totalGpus;
  const cpuPct = worker
    ? Math.round(worker.capabilities.cpu.utilization ?? 0)
    : overview.totalCpuCores > 0
      ? Math.round((overview.reservedCpu / overview.totalCpuCores) * 100)
      : 0;
  const ramPct = worker
    ? Math.round(worker.capabilities.memory.utilization ?? 0)
    : ramTotalBytes > 0
      ? Math.round((ramUsedBytes / ramTotalBytes) * 100)
      : 0;
  const isOnline = worker ? worker.status !== "offline" : false;

  // Ensure Recharts always has >= 2 points so lines render cleanly on first load
  const chartSeries: TelemetryPoint[] =
    history.length >= 2
      ? history
      : history.length === 1
        ? [history[0]!, history[0]!]
        : [
            { time: "—", cpu: cpuPct, ram: ramPct, activeJobs: overview.jobs.active, completedJobs: overview.jobs.completed },
            { time: "now", cpu: cpuPct, ram: ramPct, activeJobs: overview.jobs.active, completedJobs: overview.jobs.completed },
          ];

  const cpuValues = chartSeries.map((p) => p.cpu);
  const cpuMin = Math.min(...cpuValues);
  const cpuPeak = Math.max(...cpuValues);

  const filteredJobs = jobs.filter((j) => {
    if (jobFilter === "active") return j.status === "running" || j.status === "pending";
    if (jobFilter === "completed") return j.status === "completed" || j.status === "failed";
    return true;
  });

  const runtimes = worker?.capabilities.supportedRuntimes ?? [];

  // Prefer worker's reported systemTelemetry; fall back to local host telemetry only if hostnames match
  const workerHostname = worker?.capabilities.hostname || "";
  const isLocalHostWorker =
    Boolean(localHostTelemetry?.hostname) &&
    Boolean(workerHostname) &&
    localHostTelemetry!.hostname.toLowerCase() === workerHostname.toLowerCase();

  // Never display hardware metrics when no worker is connected or selected worker is offline
  const resolvedTelemetry: SystemTelemetry | undefined =
    worker && worker.status !== "offline"
      ? worker.capabilities.systemTelemetry
        ? {
            ...(isLocalHostWorker && localHostTelemetry ? localHostTelemetry.systemTelemetry : {}),
            ...worker.capabilities.systemTelemetry,
          }
        : isLocalHostWorker && localHostTelemetry
          ? localHostTelemetry.systemTelemetry
          : undefined
      : undefined;

  const enrichedWorker =
    worker && resolvedTelemetry
      ? {
          ...worker,
          capabilities: {
            ...worker.capabilities,
            systemTelemetry: resolvedTelemetry,
          },
        }
      : worker;

  const enrichedWorkers = workers.map((w) =>
    enrichedWorker && w.workerId === enrichedWorker.workerId ? enrichedWorker : w,
  );

  const detectedGpuCount =
    resolvedTelemetry?.gpuAdapters && resolvedTelemetry.gpuAdapters.length > 0
      ? resolvedTelemetry.gpuAdapters.filter((g) => g.kind !== "virtual").length
      : gpuCount;

  return (
    <div className="space-y-4">
      {coordinatorSettledEmpty && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs text-amber-950">
          <div className="flex items-start sm:items-center gap-2.5">
            <Server className="h-4 w-4 shrink-0 text-amber-700 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-bold">No worker daemon is connected to this room yet.</span>{" "}
              <span className="text-amber-800">
                Hardware CPU, RAM, GPU, and network stats appear once a worker joins and heartbeats.
              </span>
            </div>
          </div>
          {onOpenJoinModal && (
            <button
              type="button"
              onClick={onOpenJoinModal}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#153026] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#1e4234] cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
              Join / Start Worker
            </button>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* ROW 1: Info Card + CPU Chart + RAM Chart                 */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* 1.1 Info Card */}
        <div className="flex flex-col justify-between rounded-xl bg-white p-5 border border-[#E2E8F0] shadow-xs">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#F1F5F9]">
              <span className="text-xs font-extrabold text-[#101828]">
                {worker ? worker.capabilities.hostname || worker.workerId : "Node Info"}
              </span>
              <span className="flex items-center gap-1.5 font-mono text-[11px] text-[#64748B]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    !hasWorker
                      ? "bg-[#94A3B8]"
                      : isOnline
                        ? "bg-emerald-500"
                        : "bg-rose-500"
                  }`}
                />
                {!hasWorker ? "No worker" : worker?.status === "busy" ? "Busy" : isOnline ? "Online" : "Offline"}
              </span>
            </div>

            <div className="mt-4 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[#64748B] font-medium">OS</span>
                <span className="font-semibold text-[#101828] truncate">{osName}</span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[#64748B] font-medium">CPU</span>
                <span className="font-semibold text-[#101828] truncate">
                  {cores} core{cores === 1 ? "" : "s"}
                  {cpuModel ? ` (${cpuModel.slice(0, 18)})` : ""}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[#64748B] font-medium">Memory</span>
                <span className="font-semibold text-[#101828]">
                  {ramTotalBytes > 0 ? formatBytes(ramTotalBytes) : "0 B"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[#64748B] font-medium">GPUs</span>
                <span className="font-semibold text-[#101828]">
                  {detectedGpuCount} {detectedGpuCount === 1 ? "device" : "devices"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[#64748B] font-medium">IP / Heartbeat</span>
                <span className="font-mono font-semibold text-[#101828]">
                  {ip}
                  {worker ? ` · ${formatHeartbeatAge(worker.lastHeartbeatAt)}` : ""}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-[#F1F5F9]">
            {onOpenOnboardModal ? (
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={onOpenOnboardModal}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-[#B9F046] hover:border-[#B9F046] py-1.5 px-2.5 text-xs font-bold text-[#101828] transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{hasWorker ? "Connect Worker" : "Connect Node"}</span>
                </button>
                {onOpenJoinModal && (
                  <button
                    type="button"
                    onClick={onOpenJoinModal}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#D0D5DD] bg-white hover:bg-[#153026] hover:text-[#B9F046] hover:border-[#153026] py-1.5 px-2.5 text-xs font-bold text-[#101828] transition-colors cursor-pointer"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>Join via Code</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B]">
                <span>Rooms: {overview.roomsCount}</span>
                <span>Online: {overview.workersOnline}/{overview.workersTotal}</span>
              </div>
            )}
          </div>
        </div>

        {/* 1.2 CPU Usage Card (Real Polled History) */}
        <div className="flex flex-col justify-between rounded-xl bg-white p-5 border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#101828]">CPU usage</span>
            <span className="font-mono text-sm font-extrabold text-[#101828]">{cpuPct}%</span>
          </div>

          <div className="h-36 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartSeries} margin={{ top: 5, right: 0, left: -25, bottom: 0 }}>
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
                  dataKey="cpu"
                  stroke="#153026"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#cpuGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[#94A3B8] pt-2 border-t border-[#F8FAFC]">
            <span>Min: {cpuMin}%</span>
            <span>Reserved: {overview.reservedCpu}/{overview.totalCpuCores} cores</span>
            <span>Peak: {cpuPeak}%</span>
          </div>
        </div>

        {/* 1.3 RAM Usage Card (Real Polled History) */}
        <div className="flex flex-col justify-between rounded-xl bg-white p-5 border border-[#E2E8F0] shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#101828]">RAM usage</span>
            <div className="text-right">
              <span className="font-mono text-xs text-[#64748B]">
                {formatBytes(ramUsedBytes)} / {formatBytes(ramTotalBytes)}
              </span>
              <span className="ml-2 font-mono text-sm font-extrabold text-[#101828]">
                {ramPct}%
              </span>
            </div>
          </div>

          <div className="h-36 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartSeries} margin={{ top: 5, right: 0, left: -25, bottom: 0 }}>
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
                  dataKey="ram"
                  stroke="#2563EB"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#ramGrad)"
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-[#94A3B8] pt-2 border-t border-[#F8FAFC]">
            <span>Free: {formatBytes(ramAvailBytes)}</span>
            <span>Jitter: {worker?.heartbeatJitterMs ?? 0}ms</span>
            <span>Total: {formatBytes(ramTotalBytes)}</span>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* ROW 1.5: Task Manager GPUs (iGPU / dGPU), Wi-Fi & Counters */}
      {/* ======================================================== */}
      <HardwareTaskManagerStrip
        telemetry={resolvedTelemetry}
        collectedAt={
          worker?.capabilities.systemTelemetry
            ? overview.ts
            : isLocalHostWorker && localHostTelemetry
              ? localHostTelemetry.collectedAt
              : undefined
        }
        hostname={worker?.capabilities.hostname || localHostTelemetry?.hostname}
        meshConnected={hasWorker}
      />

      {/* ======================================================== */}
      {/* ROW 2: Live Cluster Job Activity + Real Capacity Gauge   */}
      {/* ======================================================== */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-xl bg-white p-5 border border-[#E2E8F0] shadow-xs lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <span className="text-xs font-extrabold text-[#101828]">Cluster job activity</span>
            <div className="flex items-center gap-4 text-xs font-mono">
              <span className="text-[#101828] font-bold">
                {overview.jobs.active} <span className="text-[10px] text-[#64748B]">active</span>
              </span>
              <span className="text-emerald-700 font-bold">
                {overview.jobs.completed} <span className="text-[10px] text-[#64748B]">done</span>
              </span>
              <span className="text-rose-600 font-bold">
                {overview.jobs.failed} <span className="text-[10px] text-[#64748B]">failed</span>
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <div>
              <span className="text-[10px] font-mono uppercase text-[#94A3B8]">active jobs</span>
              <div className="h-16 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartSeries} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                    <Area
                      type="monotone"
                      dataKey="activeJobs"
                      stroke="#153026"
                      strokeWidth={1.5}
                      fill="#153026"
                      fillOpacity={0.08}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <span className="text-[10px] font-mono uppercase text-[#94A3B8]">completed jobs</span>
              <div className="h-16 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartSeries} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                    <Area
                      type="monotone"
                      dataKey="completedJobs"
                      stroke="#475467"
                      strokeWidth={1.5}
                      fill="#475467"
                      fillOpacity={0.05}
                      isAnimationActive={false}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

        <TrafficUsageGauge overview={overview} />
      </div>

      {/* ======================================================== */}
      {/* ROW 3: Live Worker Runtimes & Recent Jobs                */}
      {/* ======================================================== */}
      <div className="rounded-xl bg-white p-5 border border-[#E2E8F0] shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-extrabold text-[#101828]">
              Runtimes &amp; recent jobs
            </span>
            {runtimes.length > 0 && (
              <div className="flex items-center gap-1">
                {runtimes.map((rt) => (
                  <span
                    key={rt}
                    className="rounded bg-[#F2F4F7] px-2 py-0.5 font-mono text-[10px] font-bold text-[#153026]"
                  >
                    {rt}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs">
            {(
              [
                { id: "all", label: `All (${jobs.length})` },
                { id: "active", label: `Active (${overview.jobs.active})` },
                { id: "completed", label: `Finished (${overview.jobs.completed + overview.jobs.failed})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setJobFilter(tab.id)}
                className={`cursor-pointer ${
                  jobFilter === tab.id
                    ? "font-black text-[#101828] underline underline-offset-4"
                    : "font-bold text-[#64748B] hover:text-[#101828]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredJobs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-[#E2E8F0] bg-[#FAFAFA] py-6 px-4 text-center">
            <Server className="h-5 w-5 text-[#94A3B8] mb-1.5" />
            <p className="text-xs font-bold text-[#475467]">
              {workers.length === 0
                ? "No workers or jobs active on this Coordinator yet."
                : "No jobs match this filter."}
            </p>
            <p className="text-[11px] text-[#64748B] mt-0.5">
              Connect a node or submit a job from <span className="font-semibold">DAG Topology</span> / CLI to see live task execution.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredJobs.slice(0, 6).map((job) => (
              <div
                key={job.jobId}
                className="rounded-lg border border-[#F1F5F9] bg-[#FAFAFA] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        job.status === "completed"
                          ? "bg-emerald-500"
                          : job.status === "failed"
                            ? "bg-rose-500"
                            : "bg-[#B9F046] animate-pulse"
                      }`}
                    />
                    <span className="truncate text-xs font-bold text-[#101828]">{job.name}</span>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] uppercase text-[#64748B]">
                    {job.runtime} · {job.status}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono text-[#64748B] mb-1">
                  <span>
                    Tasks: {job.progress.completedTasks}/{job.progress.totalTasks}
                  </span>
                  <span>{job.progress.percent}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#E2E8F0] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      job.status === "failed" ? "bg-rose-500" : "bg-[#153026]"
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, job.progress.percent))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* ROW 4: Selected Laptop Services & Process Inspector      */}
      {/* ======================================================== */}
      <WorkerProcessInspector
        worker={enrichedWorker}
        workers={enrichedWorkers}
        jobs={jobs}
      />
    </div>
  );
}
