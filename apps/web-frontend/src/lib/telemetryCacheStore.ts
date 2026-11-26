"use client";

import type { SystemTelemetry } from "@sharedots/protocol";
import type {
  BenchmarkReport,
  LiveJob,
  LiveJobLog,
  LiveWorker,
  OverviewData,
  RoomSummary,
} from "@/lib/types";

export interface OverviewChartPoint {
  time: string;
  cpu: number;
  ram: number;
  activeJobs: number;
  completedJobs: number;
}

export interface HardwareChartPoint {
  time: string;
  igpu: number;
  dgpu: number;
  rxKbps: number;
  txKbps: number;
  diskPct: number;
}

export interface TelemetrySnapshotCache {
  online: boolean;
  overview: OverviewData | null;
  rooms: RoomSummary[];
  workers: LiveWorker[];
  jobs: LiveJob[];
  benchmarks: BenchmarkReport[];
  selectedWorkerId: string | null;
  updatedAt: number;
}

export interface CachedLocalStreamLog {
  id: string;
  ts: number;
  source: "coordinator" | "daemon" | "task" | "system";
  level: string;
  workerId: string;
  line: string;
}

export interface CachedUnifiedLogEntry {
  key: string;
  ts: number;
  processId: string;
  processLabel: string;
  workerId: string;
  source: "coordinator" | "daemon" | "task" | "system";
  level: string;
  stream: "stdout" | "stderr" | "system";
  line: string;
}

export interface CachedLogsState {
  backendLogs: LiveJobLog[];
  coordinatorDaemonLogs: CachedLocalStreamLog[];
  localTuiLogs: CachedLocalStreamLog[];
  telemetryLogs: CachedUnifiedLogEntry[];
  updatedAt: number;
}

const SESSION_CACHE_KEY = "sharedots.dashboard.telemetry.v1";

let memorySnapshot: TelemetrySnapshotCache | null = null;
let memoryHostTelemetry: { hostname: string; collectedAt: number; systemTelemetry: SystemTelemetry } | null = null;
let memoryLogsCache: CachedLogsState | null = null;
const overviewHistoryByWorker = new Map<string, OverviewChartPoint[]>();
const hardwareHistoryByHost = new Map<string, HardwareChartPoint[]>();

export function readCachedTelemetry(): TelemetrySnapshotCache | null {
  if (memorySnapshot) return memorySnapshot;
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TelemetrySnapshotCache;
    if (parsed && typeof parsed === "object") {
      memorySnapshot = parsed;
      return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function writeCachedTelemetry(next: TelemetrySnapshotCache): void {
  memorySnapshot = next;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
}

export function clearCachedTelemetry(): void {
  memorySnapshot = null;
  memoryHostTelemetry = null;
  memoryLogsCache = null;
  overviewHistoryByWorker.clear();
  hardwareHistoryByHost.clear();
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(SESSION_CACHE_KEY);
  } catch {
    // ignore
  }
}

export function getCachedHostTelemetry(): {
  hostname: string;
  collectedAt: number;
  systemTelemetry: SystemTelemetry;
} | null {
  return memoryHostTelemetry;
}

export function setCachedHostTelemetry(snap: {
  hostname: string;
  collectedAt: number;
  systemTelemetry: SystemTelemetry;
}): void {
  memoryHostTelemetry = snap;
}

export function getCachedLogsState(): CachedLogsState | null {
  return memoryLogsCache;
}

export function setCachedLogsState(next: CachedLogsState): void {
  memoryLogsCache = next;
}

export function getOverviewChartHistory(key: string): OverviewChartPoint[] {
  return overviewHistoryByWorker.get(key) ?? [];
}

export function appendOverviewChartHistory(
  key: string,
  point: OverviewChartPoint,
): OverviewChartPoint[] {
  const prev = overviewHistoryByWorker.get(key) ?? [];
  const next = [...prev, point].slice(-24);
  overviewHistoryByWorker.set(key, next);
  return next;
}

export function getHardwareChartHistory(key: string): HardwareChartPoint[] {
  return hardwareHistoryByHost.get(key) ?? [];
}

export function appendHardwareChartHistory(
  key: string,
  point: HardwareChartPoint,
): HardwareChartPoint[] {
  const prev = hardwareHistoryByHost.get(key) ?? [];
  const next = [...prev, point].slice(-24);
  hardwareHistoryByHost.set(key, next);
  return next;
}
