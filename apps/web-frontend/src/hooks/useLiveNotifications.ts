"use client";

import { useEffect, useRef } from "react";
import { useAuthContext } from "@/context/auth-provider";
import { formatBytes } from "@/lib/format";
import { pushAppNotification } from "@/lib/notificationsStore";
import { DEFAULT_COORDINATOR_URL } from "@/lib/siteConfig";
import type { BenchmarkReport, LiveJob, LiveWorker, OverviewData, RoomSummary } from "@/lib/types";

interface WatcherInput {
  online: boolean;
  errorMsg?: string | null;
  overview: OverviewData | null;
  rooms: RoomSummary[];
  workers: LiveWorker[];
  jobs: LiveJob[];
  benchmarks: BenchmarkReport[];
  coordinatorUrl?: string | null;
  cliRoomId?: string | null;
}

/**
 * High-signal alert watcher: monitors coordinator health, worker watchdog states,
 * resource guardrails, job lifecycle transitions, and security posture without flooding
 * raw log streams into notifications.
 */
export function useLiveNotifications({
  online,
  errorMsg,
  overview,
  rooms,
  workers,
  jobs,
  benchmarks,
  coordinatorUrl,
}: WatcherInput) {
  const { user } = useAuthContext();

  const initializedSnapshotRef = useRef(false);
  const prevOnlineRef = useRef<boolean | null>(null);
  const workerStatusesRef = useRef<Map<string, LiveWorker["status"]>>(new Map());
  const jobStatusesRef = useRef<Map<string, string>>(new Map());
  const benchmarkKeysRef = useRef<Set<string>>(new Set());
  const mfaInitializedRef = useRef<boolean>(false);

  // 1. Coordinator connectivity alerts (alert initially only if unreachable; afterward alert on transitions)
  useEffect(() => {
    const prev = prevOnlineRef.current;

    if (prev === null) {
      if (overview !== null || Boolean(errorMsg)) {
        prevOnlineRef.current = online;
        if (!online) {
          pushAppNotification({
            id: "coord-offline-current",
            dedupKey: "coord-offline-initial",
            kind: "critical",
            category: "coordinator",
            title: "Coordinator telemetry unreachable",
            detail: `Unable to reach ${coordinatorUrl || DEFAULT_COORDINATOR_URL}. Verify Coordinator is running or switch endpoints in Settings.`,
            actionLabel: "Open Settings",
            actionTarget: { type: "sidebar", nav: "settings" },
            toastable: false,
          });
        }
      }
      return;
    }

    if (prev !== online) {
      prevOnlineRef.current = online;
      if (online) {
        pushAppNotification({
          id: `coord-restored-${Date.now()}`,
          kind: "success",
          category: "coordinator",
          title: "Coordinator connection restored",
          detail: `Live mesh telemetry resumed (${workers.length} node(s), ${rooms.length} room(s)).`,
          actionLabel: "Overview",
          actionTarget: { type: "tab", tab: "overview" },
          toastable: true,
        });
      } else {
        pushAppNotification({
          id: `coord-lost-${Date.now()}`,
          kind: "critical",
          category: "coordinator",
          title: "Coordinator connection lost",
          detail: "Telemetry polling failed. Live worker heartbeats and job updates are paused until restored.",
          actionLabel: "Open Logs",
          actionTarget: { type: "tab", tab: "logs" },
          toastable: true,
        });
      }
    }
  }, [online, errorMsg, overview, coordinatorUrl, workers.length, rooms.length]);

  // 2. Worker state transitions, resource guardrails, live jobs & benchmarks
  useEffect(() => {
    if (!overview) return;

    const isInitial = !initializedSnapshotRef.current;
    initializedSnapshotRef.current = true;

    for (const w of workers) {
      const host = w.capabilities.hostname || w.workerId.slice(0, 12);
      const prevStatus = workerStatusesRef.current.get(w.workerId);
      workerStatusesRef.current.set(w.workerId, w.status);

      if (prevStatus === undefined) {
        // On initial mount, only raise an alert if a registered worker is offline
        if (w.status === "offline") {
          pushAppNotification({
            id: `worker-offline-${w.workerId}`,
            dedupKey: `worker-init-offline-${w.workerId}`,
            kind: "warning",
            category: "worker",
            title: `Offline node: ${host}`,
            detail: `${w.capabilities.operatingSystem} · Watchdog marked worker offline. Pending leases re-queue automatically.`,
            actionLabel: "View Fleet",
            actionTarget: { type: "tab", tab: "firewall" },
            toastable: false,
          });
        }
      } else if (prevStatus !== w.status) {
        if (w.status === "offline") {
          pushAppNotification({
            kind: "warning",
            category: "worker",
            title: `Worker disconnected: ${host}`,
            detail: `Node ${host} missed its heartbeat window. In-flight shards re-queue cleanly.`,
            actionLabel: "View Fleet",
            actionTarget: { type: "tab", tab: "firewall" },
            toastable: true,
          });
        } else if (prevStatus === "offline") {
          pushAppNotification({
            kind: "success",
            category: "worker",
            title: `Worker reconnected: ${host}`,
            detail: `${host} (${w.capabilities.cpu.cores} cores, ${formatBytes(w.capabilities.memory.total)}) is online.`,
            actionLabel: "Overview",
            actionTarget: { type: "tab", tab: "overview" },
            toastable: true,
          });
        }
      }

      // Live OS Memory, CPU & Heartbeat Guardrails (deduplicated once per worker/tier)
      if (w.status !== "offline") {
        const totalMem = w.capabilities.memory.total || 0;
        const usedMem = Math.max(0, totalMem - (w.capabilities.memory.available || 0));
        const memPct = totalMem > 0 ? Math.round((usedMem / totalMem) * 100) : 0;

        if (memPct >= 92) {
          pushAppNotification({
            id: `guardrail-mem-${w.workerId}`,
            dedupKey: `guardrail-mem-${w.workerId}`,
            kind: memPct >= 96 ? "critical" : "warning",
            category: "worker",
            title: `High memory pressure on ${host} (${memPct}%)`,
            detail: `${formatBytes(usedMem)} / ${formatBytes(totalMem)} RAM used. Lower --memory-limit or free host memory to avoid OOM eviction.`,
            actionLabel: "Inspect Processes",
            actionTarget: { type: "tab", tab: "overview" },
            toastable: !isInitial,
          });
        }

        const cpuPct = Math.round(w.capabilities.cpu.utilization || 0);
        if (cpuPct >= 92) {
          pushAppNotification({
            id: `guardrail-cpu-${w.workerId}`,
            dedupKey: `guardrail-cpu-${w.workerId}`,
            kind: "warning",
            category: "worker",
            title: `Sustained high CPU load on ${host} (${cpuPct}%)`,
            detail: `Host CPU saturated across ${w.capabilities.cpu.cores} cores. New jobs may queue or experience higher latency.`,
            actionLabel: "Resource Quota",
            actionTarget: { type: "sidebar", nav: "finances" },
            toastable: !isInitial,
          });
        }

        if ((w.heartbeatJitterMs ?? 0) >= 2000) {
          pushAppNotification({
            id: `guardrail-jitter-${w.workerId}`,
            dedupKey: `guardrail-jitter-${w.workerId}`,
            kind: "warning",
            category: "worker",
            title: `High network jitter on ${host} (${w.heartbeatJitterMs}ms)`,
            detail: `Coordinator heartbeat delay exceeded 2000ms. Check LAN/Wi-Fi stability.`,
            actionLabel: "Open Logs",
            actionTarget: { type: "tab", tab: "logs" },
            toastable: !isInitial,
          });
        }
      }
    }

    // Jobs: On initial snapshot only alert unresolved failures; live transitions alert on finish/fail/cancel
    for (const job of jobs) {
      const prevStatus = jobStatusesRef.current.get(job.jobId);
      jobStatusesRef.current.set(job.jobId, job.status);

      if (prevStatus === job.status) continue;

      if (isInitial) {
        if (job.status === "failed") {
          pushAppNotification({
            id: `job-failed-${job.jobId}`,
            dedupKey: `job-failed-${job.jobId}`,
            kind: "critical",
            category: "job",
            title: `Job failed: ${job.name}`,
            detail:
              job.errorMessage ||
              `Job ${job.jobId.slice(0, 10)} (${job.runtime}) failed${job.errorCode ? ` [${job.errorCode}]` : ""}.`,
            actionLabel: "Inspect Processes",
            actionTarget: { type: "tab", tab: "processes" },
            toastable: false,
          });
        } else if (job.status === "running") {
          pushAppNotification({
            id: `job-running-${job.jobId}`,
            dedupKey: `job-running-${job.jobId}`,
            kind: "info",
            category: "job",
            title: `Job running: ${job.name}`,
            detail: `${job.progress.completedTasks}/${job.progress.totalTasks} tasks complete (${job.progress.percent}%).`,
            actionLabel: "Processes",
            actionTarget: { type: "tab", tab: "processes" },
            toastable: false,
          });
        }
        continue;
      }

      if (job.status === "failed") {
        pushAppNotification({
          id: `job-failed-${job.jobId}`,
          dedupKey: `job-failed-${job.jobId}`,
          kind: "critical",
          category: "job",
          title: `Job failed: ${job.name}`,
          detail:
            job.errorMessage ||
            `Job ${job.jobId.slice(0, 10)} (${job.runtime}) failed${job.errorCode ? ` [${job.errorCode}]` : ""}.`,
          actionLabel: "Inspect Processes",
          actionTarget: { type: "tab", tab: "processes" },
          toastable: true,
        });
      } else if (job.status === "completed") {
        const durationSec =
          job.completedAt && job.startedAt
            ? `${((job.completedAt - job.startedAt) / 1000).toFixed(2)}s`
            : "done";
        pushAppNotification({
          id: `job-done-${job.jobId}`,
          dedupKey: `job-done-${job.jobId}`,
          kind: "success",
          category: "job",
          title: `Job completed: ${job.name}`,
          detail: `Finished ${job.progress.totalTasks} shard(s) via ${job.strategy} (${durationSec}).`,
          actionLabel: "DAG Topology",
          actionTarget: { type: "tab", tab: "processes" },
          toastable: true,
        });
      } else if (job.status === "cancelled") {
        pushAppNotification({
          id: `job-cancel-${job.jobId}`,
          dedupKey: `job-cancel-${job.jobId}`,
          kind: "warning",
          category: "job",
          title: `Job cancelled: ${job.name}`,
          detail: `Stopped remaining shards for ${job.jobId.slice(0, 10)}.`,
          actionLabel: "Processes",
          actionTarget: { type: "tab", tab: "processes" },
          toastable: true,
        });
      }
    }

    // Benchmarks: seed silently on initial load; alert only when a NEW benchmark completes live
    for (const bm of benchmarks.slice(0, 10)) {
      const key = `${bm.matrixSize}-${bm.workerCount}-${bm.distributedWallClockMs}`;
      if (!benchmarkKeysRef.current.has(key)) {
        benchmarkKeysRef.current.add(key);
        if (!isInitial) {
          pushAppNotification({
            id: `bench-${key}`,
            dedupKey: `bench-${key}`,
            kind: "success",
            category: "benchmark",
            title: `New benchmark complete (${bm.matrixSize}x${bm.matrixSize})`,
            detail: `${bm.speedup.toFixed(2)}x speedup across ${bm.workerCount} worker(s) · ${(bm.parallelEfficiency * 100).toFixed(1)}% efficiency.`,
            actionLabel: "Benchmarks",
            actionTarget: { type: "tab", tab: "benchmarks" },
            toastable: true,
          });
        }
      }
    }
  }, [overview, workers, jobs, benchmarks]);

  // 3. Security alert only when 2FA is not enabled
  useEffect(() => {
    if (!user || mfaInitializedRef.current) return;
    mfaInitializedRef.current = true;

    if (!user.userPreferences?.enable2FA) {
      pushAppNotification({
        id: "security-mfa-recommended",
        dedupKey: "security-mfa-recommended",
        kind: "warning",
        category: "security",
        title: "Two-Factor Authentication is not enabled",
        detail: `Protect ${user.email} and saved compute rooms by enabling authenticator 2FA.`,
        actionLabel: "Security & 2FA",
        actionTarget: { type: "sidebar", nav: "account" },
        toastable: false,
      });
    }
  }, [user]);
}
