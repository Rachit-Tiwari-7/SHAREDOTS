"use client";

import {
  Check,
  Copy,
  Pause,
  Play,
  RefreshCw,
  Search,
  Terminal,
  Trash2,
  WrapText,
} from "lucide-react";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CircuitLogoSvg } from "@/components/logo";
import { getCachedLogsState, setCachedLogsState } from "@/lib/telemetryCacheStore";
import type { LiveJob, LiveJobLog, LiveWorker, OverviewData } from "@/lib/types";

interface Props {
  jobs: LiveJob[];
  workers: LiveWorker[];
  overview: OverviewData | null;
  online: boolean;
  coordinatorUrl?: string;
}

interface LocalStreamLog {
  id: string;
  ts: number;
  source: "coordinator" | "daemon" | "task" | "system";
  level: string;
  workerId: string;
  line: string;
}

interface UnifiedLogEntry {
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

function stripAnsi(input: string): string {
  return input.replace(/\u001b\[[0-9;]*[a-zA-Z]/g, "");
}

function normalizeStream(stream: string, level?: string): "stdout" | "stderr" | "system" {
  if (stream === "stderr" || level === "ERROR") return "stderr";
  if (stream === "system" || level === "WARN") return "system";
  return "stdout";
}

function formatLogTime(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  const ms = String(d.getMilliseconds()).padStart(3, "0");
  return `${hh}:${mm}:${ss}.${ms}`;
}

export function LiveLogsPanel({ jobs, workers, overview, online, coordinatorUrl }: Props) {
  const initialCache = useMemo(() => getCachedLogsState(), []);
  const [backendLogs, setBackendLogs] = useState<LiveJobLog[]>(() => initialCache?.backendLogs ?? []);
  const [coordinatorDaemonLogs, setCoordinatorDaemonLogs] = useState<LocalStreamLog[]>(
    () => initialCache?.coordinatorDaemonLogs ?? [],
  );
  const [localTuiLogs, setLocalTuiLogs] = useState<LocalStreamLog[]>(
    () => initialCache?.localTuiLogs ?? [],
  );
  const [telemetryLogs, setTelemetryLogs] = useState<UnifiedLogEntry[]>(
    () => initialCache?.telemetryLogs ?? [],
  );
  const [selectedProcess, setSelectedProcess] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<"all" | "daemon" | "coordinator" | "task" | "system">("all");
  const [streamFilter, setStreamFilter] = useState<"all" | "stdout" | "stderr" | "system">("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isStreaming, setIsStreaming] = useState<boolean>(true);
  const [autoScroll, setAutoScroll] = useState<boolean>(true);
  const [wrapLines, setWrapLines] = useState<boolean>(false);
  const [copiedFlash, setCopiedFlash] = useState<boolean>(false);
  const [isFetching, setIsFetching] = useState<boolean>(false);
  const [clearedBeforeTs, setClearedBeforeTs] = useState<number>(0);

  const scrollViewportRef = useRef<HTMLDivElement>(null);
  const lastSignatureRef = useRef<string>("");
  const jobsRef = useRef<LiveJob[]>(jobs);
  jobsRef.current = jobs;

  // Keep cached logs synced across Home <-> Dashboard <-> Logs tab switches
  useEffect(() => {
    setCachedLogsState({
      backendLogs,
      coordinatorDaemonLogs,
      localTuiLogs,
      telemetryLogs,
      updatedAt: Date.now(),
    });
  }, [backendLogs, coordinatorDaemonLogs, localTuiLogs, telemetryLogs]);

  const activeRoomId = useMemo(
    () => workers.find((w) => w.status !== "offline")?.roomId ?? workers[0]?.roomId ?? "",
    [workers],
  );

  const fetchBackendLogs = useCallback(async () => {
    setIsFetching(true);
    try {
      const headers: Record<string, string> = {};
      if (coordinatorUrl) {
        headers["x-sharedots-coordinator"] = coordinatorUrl;
      }

      const jobParam =
        selectedProcess !== "all" && selectedProcess !== "system"
          ? `&jobId=${encodeURIComponent(selectedProcess)}`
          : "";

      const roomParam = activeRoomId ? `&roomId=${encodeURIComponent(activeRoomId)}` : "";

      const [directRes, localRes] = await Promise.all([
        fetch(`/api/coordinator/logs?limit=500${jobParam}`, {
          headers,
          cache: "no-store",
        }).catch(() => null),
        fetch(`/api/local-logs?limit=300${roomParam}`, { cache: "no-store" }).catch(() => null),
      ]);

      if (localRes?.ok) {
        const localData = (await localRes.json()) as { logs?: LocalStreamLog[] };
        if (Array.isArray(localData.logs)) {
          setLocalTuiLogs(localData.logs);
        }
      }

      if (directRes?.ok) {
        const data = (await directRes.json()) as {
          logs?: LiveJobLog[];
          daemonLogs?: LocalStreamLog[];
        };
        if (Array.isArray(data.daemonLogs)) {
          setCoordinatorDaemonLogs(data.daemonLogs);
        }
        if (Array.isArray(data.logs)) {
          setBackendLogs(data.logs);
          return;
        }
      }

      // Fallback for coordinators that only expose /api/jobs/:jobId/logs
      const targetJobs =
        selectedProcess !== "all" && selectedProcess !== "system"
          ? jobsRef.current.filter((j) => j.jobId === selectedProcess)
          : jobsRef.current.slice(0, 12);

      if (targetJobs.length === 0) {
        setBackendLogs([]);
        return;
      }

      const responses = await Promise.all(
        targetJobs.map(async (job) => {
          try {
            const res = await fetch(
              `/api/coordinator/jobs/${encodeURIComponent(job.jobId)}/logs?limit=200`,
              { headers, cache: "no-store" },
            );
            if (!res.ok) return [];
            const payload = (await res.json()) as { logs?: LiveJobLog[] };
            return payload.logs ?? [];
          } catch {
            return [];
          }
        }),
      );

      const merged = responses.flat().sort((a, b) => (a.ts !== b.ts ? a.ts - b.ts : a.id - b.id));
      setBackendLogs(merged);
    } catch {
      // keep previous snapshot on transient polling error
    } finally {
      setIsFetching(false);
    }
  }, [coordinatorUrl, activeRoomId, selectedProcess]);

  // Poll live backend logs while streaming is enabled
  useEffect(() => {
    if (!isStreaming) return;
    void fetchBackendLogs();
    const timer = setInterval(() => void fetchBackendLogs(), 2000);
    return () => clearInterval(timer);
  }, [isStreaming, fetchBackendLogs]);

  // Record observed coordinator & process state transitions (never repeats duplicate unchanged frames)
  useEffect(() => {
    const activeJobsCount = jobs.filter((j) => j.status === "running").length;
    const onlineWorkersCount = workers.filter((w) => w.status !== "offline").length;
    const jobStates = jobs
      .slice(0, 10)
      .map((j) => `${j.jobId}:${j.status}:${j.progress?.completedTasks ?? 0}/${j.progress?.totalTasks ?? 0}`)
      .join("|");
    const workerStates = workers
      .map((w) => `${w.workerId}:${w.status}:${w.activeTaskIds.length}`)
      .join("|");

    const sig = `${online}|${onlineWorkersCount}/${workers.length}|${activeJobsCount}/${jobs.length}|${jobStates}|${workerStates}`;
    if (sig === lastSignatureRef.current) return;
    lastSignatureRef.current = sig;

    const now = overview?.ts ?? Date.now();
    const additions: UnifiedLogEntry[] = [];

    additions.push({
      key: `coord-${now}-${additions.length}`,
      ts: now,
      processId: "system",
      processLabel: "COORD",
      workerId: "ctrl-plane",
      source: "coordinator",
      level: online ? "INFO" : "ERROR",
      stream: online ? "system" : "stderr",
      line: online
        ? `Heartbeat snapshot: ${onlineWorkersCount}/${workers.length} workers online, ${activeJobsCount} running / ${jobs.length} total processes`
        : "Coordinator unreachable — retrying health telemetry poll...",
    });

    for (const j of jobs.slice(0, 6)) {
      if (j.status === "running" || j.status === "failed") {
        const completed = j.progress?.completedTasks ?? 0;
        const total = j.progress?.totalTasks ?? j.tasks.length;
        additions.push({
          key: `job-${j.jobId}-${j.status}-${completed}-${now}`,
          ts: now,
          processId: j.jobId,
          processLabel: j.name || j.jobId.slice(0, 12),
          workerId: j.runtime,
          source: "task",
          level: j.status === "failed" ? "ERROR" : "INFO",
          stream: j.status === "failed" ? "stderr" : "system",
          line:
            j.status === "failed"
              ? `Process ${j.jobId} failed (${j.errorCode ?? "ERR"}): ${j.errorMessage ?? "execution aborted"}`
              : `Process ${j.jobId} [${j.runtime}] active: ${completed}/${total} tasks (${j.progress?.percent ?? 0}%)`,
        });
      }
    }

    setTelemetryLogs((prev) => [...prev, ...additions].slice(-250));
  }, [jobs, workers, overview, online]);

  const jobNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const j of jobs) {
      map.set(j.jobId, j.name || j.jobId.slice(0, 12));
    }
    return map;
  }, [jobs]);

  const combinedLogs = useMemo<UnifiedLogEntry[]>(() => {
    const dbEntries: UnifiedLogEntry[] = backendLogs.map((l) => ({
      key: `db-${l.id}-${l.jobId}`,
      ts: l.ts,
      processId: l.jobId,
      processLabel: jobNameMap.get(l.jobId) ?? l.jobId.slice(0, 12),
      workerId: l.workerId || "worker",
      source: "task",
      level: l.stream === "stderr" ? "ERROR" : "INFO",
      stream: normalizeStream(l.stream),
      line: l.line,
    }));

    const daemonEntries: UnifiedLogEntry[] = [...coordinatorDaemonLogs, ...localTuiLogs].map((l) => {
      const sourceLabel =
        l.source === "coordinator"
          ? "COORD"
          : l.source === "task"
            ? "TASKS"
            : l.source === "system"
              ? "SYS"
              : "DAEMON";
      return {
        key: `${l.id}-${l.ts}`,
        ts: l.ts,
        processId: "system",
        processLabel: sourceLabel,
        workerId: l.workerId || sourceLabel.toLowerCase(),
        source: l.source,
        level: l.level || "INFO",
        stream: normalizeStream(l.level === "ERROR" ? "stderr" : l.level === "WARN" ? "system" : "stdout", l.level),
        line: stripAnsi(l.line),
      };
    });

    // Deduplicate lines with identical ts bucket (within 100ms) + line text across local & remote feeds
    const seen = new Set<string>();
    const dedupedDaemon: UnifiedLogEntry[] = [];
    for (const item of daemonEntries) {
      const sig = `${Math.floor(item.ts / 100)}|${item.line}`;
      if (seen.has(sig)) continue;
      seen.add(sig);
      dedupedDaemon.push(item);
    }

    return [...telemetryLogs, ...dedupedDaemon, ...dbEntries]
      .filter((entry) => entry.ts > clearedBeforeTs)
      .sort((a, b) => a.ts - b.ts);
  }, [backendLogs, coordinatorDaemonLogs, localTuiLogs, telemetryLogs, jobNameMap, clearedBeforeTs]);

  const filteredLogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return combinedLogs.filter((entry) => {
      if (selectedProcess !== "all" && entry.processId !== selectedProcess) {
        return false;
      }
      if (sourceFilter !== "all" && entry.source !== sourceFilter) {
        return false;
      }
      if (streamFilter !== "all" && entry.stream !== streamFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.line.toLowerCase().includes(q) ||
        entry.processId.toLowerCase().includes(q) ||
        entry.processLabel.toLowerCase().includes(q) ||
        entry.workerId.toLowerCase().includes(q) ||
        entry.stream.toLowerCase().includes(q) ||
        entry.level.toLowerCase().includes(q)
      );
    });
  }, [combinedLogs, selectedProcess, sourceFilter, streamFilter, searchQuery]);

  // Auto-scroll to latest log frame
  useEffect(() => {
    if (autoScroll && scrollViewportRef.current) {
      scrollViewportRef.current.scrollTop = scrollViewportRef.current.scrollHeight;
    }
  }, [filteredLogs, autoScroll]);

  const handleCopyAll = async () => {
    const formattedText = filteredLogs
      .map(
        (l) =>
          `${formatLogTime(l.ts)}  ${l.stream.toUpperCase().padEnd(6)}  [${l.processId.slice(0, 14)}]  [${l.workerId.slice(0, 10)}]  ${l.line}`,
      )
      .join("\n");
    try {
      await navigator.clipboard.writeText(formattedText);
      setCopiedFlash(true);
      setTimeout(() => setCopiedFlash(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  const activeJobsCount = jobs.filter((j) => j.status === "running").length;
  const lineCount = Math.max(1, filteredLogs.length);

  return (
    <div className="space-y-4">
      {/* Top Header & Process Filters Card */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#F1F5F9] pb-4">
          <div className="flex items-center gap-3">
            <CircuitLogoSvg size="36px" />
            <div>
              <h2 className="text-sm font-extrabold text-[#101828] tracking-tight">
                Live Backend &amp; Process Logs
              </h2>
              <p className="hidden md:block text-xs text-[#64748B]">
                Unified real-time stream across coordinator, worker daemons, and distributed jobs
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1 text-[#101828] font-semibold">
              <span
                className={`h-2 w-2 rounded-full ${
                  online && isStreaming ? "bg-emerald-500 animate-pulse" : "bg-[#94A3B8]"
                }`}
              />
              {isStreaming ? "LIVE STREAM" : "PAUSED"}
            </span>
            <span className="rounded-lg bg-[#111315] text-[#B9F046] px-2.5 py-1 font-bold">
              {activeJobsCount} running / {jobs.length} processes
            </span>
          </div>
        </div>

        {/* Unified Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Process Scope Dropdown */}
            <div className="inline-flex max-w-full items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 gap-2">
              <span className="text-[11px] font-semibold text-[#64748B]">Process</span>
              <select
                value={selectedProcess}
                onChange={(e) => setSelectedProcess(e.target.value)}
                className="bg-transparent font-mono text-xs font-bold text-[#101828] focus:outline-none cursor-pointer max-w-[180px] sm:max-w-[220px]"
              >
                <option value="all">All Processes ({jobs.length + 1})</option>
                <option value="system">Coordinator &amp; Nodes</option>
                {jobs.map((j) => (
                  <option key={j.jobId} value={j.jobId}>
                    {j.name || "job"} ({j.jobId.slice(0, 8)}) · {j.status}
                  </option>
                ))}
              </select>
            </div>

            {/* Source Filter Segmented Pills (matching TUI Multi-Stream Console) */}
            <div className="inline-flex max-w-full overflow-x-auto rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
              {(
                [
                  { id: "all", label: "ALL" },
                  { id: "daemon", label: "DAEMON" },
                  { id: "coordinator", label: "COORD" },
                  { id: "task", label: "TASKS" },
                ] as const
              ).map((src) => (
                <button
                  key={src.id}
                  type="button"
                  onClick={() => setSourceFilter(src.id)}
                  className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-bold uppercase transition-colors cursor-pointer ${
                    sourceFilter === src.id
                      ? "bg-[#111315] text-[#B9F046]"
                      : "text-[#64748B] hover:text-[#101828]"
                  }`}
                >
                  {src.label}
                </button>
              ))}
            </div>

            {/* Stream Filter Segmented Pills */}
            <div className="inline-flex max-w-full overflow-x-auto rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
              {(["all", "stdout", "stderr", "system"] as const).map((level) => (
                <button
                  key={level}
                  type="button"
                  onClick={() => setStreamFilter(level)}
                  className={`rounded-md px-2.5 py-1 font-mono text-[11px] font-bold uppercase transition-colors cursor-pointer ${
                    streamFilter === level
                      ? "bg-[#153026] text-[#B9F046]"
                      : "text-[#64748B] hover:text-[#101828]"
                  }`}
                >
                  {level}
                </button>
              ))}
            </div>
          </div>

          {/* Search Input */}
          <div className="relative min-w-0 w-full sm:flex-1 sm:min-w-[220px] sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#94A3B8]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter logs, workerId, jobId..."
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pl-8 pr-3 py-1.5 font-mono text-xs text-[#101828] placeholder:text-[#94A3B8] focus:border-[#153026] focus:bg-white focus:outline-none transition"
            />
          </div>
        </div>
      </div>

      {/* macOS-Style Log Console Window (Identical Formatting to MacPythonEditor) */}
      <div className="overflow-hidden rounded-xl border border-[#22262C] bg-[#0B0D10] shadow-md">
        {/* macOS Window Titlebar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#22262C] bg-[#16191E] px-4 py-2.5">
          <div className="flex items-center gap-3">
            {/* macOS Traffic Lights */}
            <div className="flex items-center gap-2 shrink-0" aria-hidden="true">
              <span className="h-3 w-3 rounded-full bg-[#FF5F56] border border-[#E0443E]" />
              <span className="h-3 w-3 rounded-full bg-[#FFBD2E] border border-[#DEA123]" />
              <span className="h-3 w-3 rounded-full bg-[#27C93F] border border-[#1AAB29]" />
            </div>

            {/* Active Stream Tab Pill */}
            <div className="inline-flex items-center gap-2 rounded-md border border-[#272B33] bg-[#0B0D10] px-2.5 py-1">
              <Terminal className="h-3 w-3 text-[#B9F046]" />
              <span className="font-mono text-[11px] font-semibold text-[#E5E7EB]">
                cluster_runtime.log
              </span>
              {isStreaming && (
                <span className="h-1.5 w-1.5 rounded-full bg-[#B9F046] animate-pulse" />
              )}
            </div>
          </div>

          {/* Window Toolbar Controls */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsStreaming((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#2B303A] bg-[#1E2229] px-2.5 py-1 font-mono text-[11px] font-medium text-[#E5E7EB] hover:bg-[#282D37] hover:text-white transition cursor-pointer"
            >
              {isStreaming ? (
                <>
                  <Pause className="h-3 w-3 text-[#B9F046]" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 text-[#B9F046]" />
                  <span>Resume</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setAutoScroll((prev) => !prev)}
              className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium transition cursor-pointer ${
                autoScroll
                  ? "border-[#153026] bg-[#153026] text-[#B9F046]"
                  : "border-[#2B303A] bg-[#1E2229] text-[#9CA3AF] hover:text-white"
              }`}
            >
              Auto-Scroll
            </button>

            <button
              type="button"
              onClick={() => setWrapLines((prev) => !prev)}
              title="Toggle line wrapping"
              className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium transition cursor-pointer ${
                wrapLines
                  ? "border-[#153026] bg-[#153026] text-[#B9F046]"
                  : "border-[#2B303A] bg-[#1E2229] text-[#D1D5DB] hover:bg-[#282D37]"
              }`}
            >
              <WrapText className="h-3 w-3" />
              <span>Wrap</span>
            </button>

            <button
              type="button"
              onClick={() => void fetchBackendLogs()}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#2B303A] bg-[#1E2229] px-2.5 py-1 font-mono text-[11px] font-medium text-[#D1D5DB] hover:bg-[#282D37] hover:text-white transition cursor-pointer"
            >
              <RefreshCw className={`h-3 w-3 ${isFetching ? "animate-spin text-[#B9F046]" : ""}`} />
              <span>Sync</span>
            </button>

            <button
              type="button"
              onClick={handleCopyAll}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#2B303A] bg-[#1E2229] px-2.5 py-1 font-mono text-[11px] font-medium text-[#D1D5DB] hover:bg-[#282D37] hover:text-white transition cursor-pointer"
            >
              {copiedFlash ? (
                <>
                  <Check className="h-3 w-3 text-[#B9F046]" />
                  <span className="text-[#B9F046]">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3 text-[#9CA3AF]" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setClearedBeforeTs(Date.now())}
              title="Clear current view"
              className="inline-flex items-center gap-1 rounded-md border border-[#2B303A] bg-[#1E2229] px-2 py-1 font-mono text-[11px] font-medium text-[#9CA3AF] hover:border-rose-900 hover:text-rose-400 transition cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Scrollable Log Viewport with Sticky Left Line Number Gutter */}
        <div
          ref={scrollViewportRef}
          className="relative flex max-h-[540px] min-h-[380px] overflow-auto bg-[#0B0D10] dark-scrollbar"
        >
          {/* Sticky Line Number Gutter */}
          <div
            aria-hidden="true"
            className="sticky left-0 z-10 min-w-[3.25rem] shrink-0 select-none border-r border-[#1A1E24] bg-[#0E1115] py-4 pr-3 pl-2 text-right font-mono text-[12.5px] leading-6 text-[#4B5563]"
          >
            {Array.from({ length: lineCount }, (_, idx) => (
              <div key={idx}>{idx + 1}</div>
            ))}
          </div>

          {/* Formatted Log Lines */}
          <div className={`py-4 px-4 font-mono text-[12.5px] leading-6 flex-1 ${wrapLines ? "min-w-0" : "min-w-max"}`}>
            {filteredLogs.length === 0 ? (
              <div className="text-[#6B7280] italic">
                # Waiting for live backend log frames... Run a job from DAG Topology or connect a worker node.
              </div>
            ) : (
              filteredLogs.map((entry) => (
                <div
                  key={entry.key}
                  className={`flex items-start gap-3 rounded px-1.5 hover:bg-[#14181F] ${
                    wrapLines ? "" : "whitespace-pre"
                  }`}
                >
                  <span className="shrink-0 text-[#6B7280] select-none">
                    {formatLogTime(entry.ts)}
                  </span>

                  <span
                    className={`shrink-0 w-14 text-center rounded px-1 py-0 text-[10px] font-bold uppercase leading-5 mt-0.5 select-none ${
                      entry.stream === "stderr"
                        ? "bg-rose-950/80 text-rose-400 border border-rose-800/70"
                        : entry.stream === "system"
                          ? "bg-[#153026] text-[#B9F046] border border-[#1E4636]"
                          : "bg-[#161B22] text-[#34D399] border border-[#232A35]"
                    }`}
                  >
                    {entry.stream}
                  </span>

                  <span className="shrink-0 w-28 truncate text-[#9CA3AF]" title={entry.processId}>
                    [{entry.processLabel.slice(0, 12)}]
                  </span>

                  <span className="shrink-0 w-24 truncate text-[#6B7280]" title={entry.workerId}>
                    {entry.workerId.slice(0, 10)}
                  </span>

                  <span
                    className={`flex-1 ${wrapLines ? "break-words" : ""} ${getFormattedLineColor(
                      entry.line,
                      entry.stream,
                    )}`}
                  >
                    {entry.line}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* macOS Editor Footer Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1A1E24] bg-[#111419] px-4 py-1.5 font-mono text-[11px] text-[#6B7280]">
          <span>
            Stream: {isStreaming ? "Live (2.0s)" : "Paused"} · Coordinator:{" "}
            <span className={online ? "text-[#B9F046]" : "text-rose-400"}>
              {online ? "Connected" : "Offline"}
            </span>{" "}
            · UTF-8 · LF
          </span>
          <span>
            {filteredLogs.length} lines · {workers.length} workers · {jobs.length} processes
          </span>
        </div>
      </div>
    </div>
  );
}

function getFormattedLineColor(line: string, stream: string): string {
  const lower = line.toLowerCase();
  if (stream === "stderr" || lower.includes("error") || lower.includes("failed") || lower.includes("exception")) {
    return "text-rose-400 font-medium";
  }
  if (lower.includes("completed") || lower.includes("success") || lower.includes("ok") || lower.includes("result:")) {
    return "text-[#B9F046]";
  }
  if (stream === "system" || lower.includes("warn") || lower.includes("heartbeat")) {
    return "text-[#A7F3D0]";
  }
  return "text-[#E5E7EB]";
}
