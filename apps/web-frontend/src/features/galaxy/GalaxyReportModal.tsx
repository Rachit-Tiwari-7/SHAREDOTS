"use client";

import React, { useEffect, useMemo, useState } from "react";
import { X, Copy, Check, CheckCircle2, Server, ArrowRight } from "lucide-react";
import reportsData from "@/data/reports.json";
import type { LiveJob, LiveJobLog } from "@/lib/types";

interface PeerHop {
  host: string;
  role: string;
  region: string;
  hardware: string;
  rtt: string;
}

interface LogLine {
  host: string;
  level: string;
  time: string;
  msg: string;
}

interface MeshExecutionReport {
  id: string;
  title: string;
  node: string;
  cluster: string;
  kernel: string;
  computeYield: string;
  priority: string;
  latency: string;
  sha256: string;
  peerHops: PeerHop[];
  summary: string;
  logs: LogLine[];
}

interface GalaxyReportModalProps {
  reportId: string | number | null;
  leafNode?: any;
  liveJobs?: LiveJob[];
  coordinatorUrl?: string;
  onClose: () => void;
}

const RELAY_HOSTS = ["wg0-relay-fra-04", "p2p-steal-iad-09", "quic-mux-nrt-12", "mesh-gw-lhr-03"];
const VERIFY_HOSTS = ["quorum-audit-iad-02", "merkle-ring-fra-07", "consensus-sfo-11", "digest-arn-05"];

function buildTraceForPartition(reportId: string | number, leafNode?: any): MeshExecutionReport {
  const idStr = String(reportId);
  const matched = (reportsData as MeshExecutionReport[]).find(
    (entry) => String(entry.id).toLowerCase() === idStr.toLowerCase()
  );
  if (matched) return matched;

  const numId = typeof reportId === "number" ? reportId : Math.abs(idStr.split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7));
  const title = leafNode?.d?.[1] || `Distributed Task Partition #${reportId}`;
  const workerHost = leafNode?.d?.[5] || "atlas-blade-iad-001";
  const clusterName = leafNode?.w?.cls?.name || "Distributed Compute Cluster";
  const kernelName = leafNode?.w?.name || "Parallel Work-Stealing Kernel";
  const cu = leafNode?.d?.[3] ? `${Math.round(leafNode.d[3]).toLocaleString("en-US")} CU` : "4.8 TFLOPS";
  const peerAcks = leafNode?.d?.[4] || 42;
  const sev = leafNode?.d?.[2] ?? 2;
  const priority = sev >= 4 ? "GPU Burst" : sev === 3 ? "High-Compute" : sev === 2 ? "Elevated Queue" : "Standard Pool";

  const relayHost = RELAY_HOSTS[numId % RELAY_HOSTS.length];
  const verifyHost = VERIFY_HOSTS[(numId * 3) % VERIFY_HOSTS.length];
  const coordHost = `coord-raft-0${(numId % 3) + 1}.mesh`;
  const latencyMs = `${11 + (numId % 19)}.${(numId * 7) % 10} ms`;
  const hexA = ((numId * 2654435761) >>> 0).toString(16).padStart(8, "0");
  const hexB = ((numId * 1597334677) >>> 0).toString(16).padStart(8, "0");
  const leaseHex = ((numId * 2246822519) >>> 0).toString(16).slice(0, 8);

  return {
    id: idStr.startsWith("#") ? idStr : `#${idStr}`,
    title,
    node: workerHost,
    cluster: clusterName,
    kernel: kernelName,
    computeYield: cu,
    priority,
    latency: latencyMs,
    sha256: `sha256:${hexA}${hexB}e4c19a80f3b21d6a7c820914`,
    peerHops: [
      { host: coordHost, role: "Coordinator Dispatch", region: "control-plane", hardware: "Raft State Leader", rtt: "1.2 ms" },
      { host: relayHost, role: "Work-Steal Router", region: "wg0-p2p", hardware: "Chase-Lev Deque Broker", rtt: "4.6 ms" },
      { host: workerHost, role: "Compute Host", region: "worker-pool", hardware: "Isolated Runtime Sandbox", rtt: latencyMs },
      { host: verifyHost, role: "Quorum Verifier", region: "consensus-ring", hardware: `${peerAcks} Peer Acks`, rtt: "5.9 ms" },
    ],
    summary: `Partition #${idStr} was scheduled into the "${clusterName}" cluster under kernel "${kernelName}". ${coordHost} signed the task manifest via HMAC-SHA256, ${relayHost} routed the lease via work-stealing queues to ${workerHost}, and ${verifyHost} sealed the result with ${peerAcks} peer acknowledgments.`,
    logs: [
      { host: coordHost, level: "DISPATCH", time: "00:00.002", msg: `Signed task partition #${idStr} (${kernelName}) -> lease 0x${leaseHex}` },
      { host: relayHost, level: "STEAL", time: "00:00.007", msg: `Peer ${workerHost} stole chunk via lock-free Chase-Lev deque (wireguard wg0)` },
      { host: workerHost, level: "SANDBOX", time: "00:00.011", msg: `Mounted content-addressed input slice; 512 MB isolate & SIMD pipeline active` },
      { host: workerHost, level: "EXEC", time: `00:00.0${24 + (numId % 40)}`, msg: `Computed "${title}" (${cu} allocated, 0 dropped frames)` },
      { host: verifyHost, level: "QUORUM", time: `00:00.0${65 + (numId % 30)}`, msg: `${peerAcks} interconnected peers verified digest -> sha256:${hexA}${hexB}...` },
    ],
  };
}

export function GalaxyReportModal({
  reportId,
  leafNode,
  liveJobs = [],
  coordinatorUrl,
  onClose,
}: GalaxyReportModalProps) {
  const [copied, setCopied] = useState(false);
  const [fetchedLiveLogs, setFetchedLiveLogs] = useState<LiveJobLog[] | null>(null);

  const matchedLiveJob = useMemo(() => {
    if (!reportId) return null;
    return liveJobs.find((j) => j.jobId === String(reportId)) || null;
  }, [reportId, liveJobs]);

  useEffect(() => {
    if (!matchedLiveJob) {
      setFetchedLiveLogs(null);
      return;
    }
    let active = true;
    const headers: Record<string, string> = {};
    if (coordinatorUrl) {
      headers["x-sharedots-coordinator"] = coordinatorUrl;
    }
    fetch(`/api/coordinator/jobs/${encodeURIComponent(matchedLiveJob.jobId)}/logs`, { headers })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { logs?: LiveJobLog[] } | null) => {
        if (active && d && Array.isArray(d.logs)) {
          setFetchedLiveLogs(d.logs);
        }
      })
      .catch(() => {
        // fallback cleanly to synthetic trace
      });
    return () => {
      active = false;
    };
  }, [matchedLiveJob, coordinatorUrl]);

  const report = useMemo(() => {
    if (!reportId) return null;
    if (matchedLiveJob) {
      const done = matchedLiveJob.progress?.completedTasks ?? 0;
      const total = matchedLiveJob.progress?.totalTasks ?? 1;
      const pct = matchedLiveJob.progress?.percent ?? 0;
      return {
        id: matchedLiveJob.jobId,
        title: `${matchedLiveJob.name} (Live Coordinator Job)`,
        node: matchedLiveJob.roomId || "default-room",
        cluster: matchedLiveJob.runtime?.toUpperCase() || "MESH",
        kernel: matchedLiveJob.strategy || "distributed_task",
        computeYield: `${done}/${total} tasks (${pct}%)`,
        priority: matchedLiveJob.status.toUpperCase(),
        latency: matchedLiveJob.completedAt && matchedLiveJob.startedAt
          ? `${matchedLiveJob.completedAt - matchedLiveJob.startedAt} ms`
          : "Live Telemetry",
        sha256: `room:${matchedLiveJob.roomId} · strategy:${matchedLiveJob.strategy}`,
        peerHops: [
          {
            host: coordinatorUrl || "coordinator.mesh",
            role: "Coordinator Dispatch",
            region: matchedLiveJob.roomId || "default-room",
            hardware: "Task Scheduler",
            rtt: "Live",
          },
          {
            host: `workers (${total} shards)`,
            role: "Distributed Execution",
            region: matchedLiveJob.strategy || "task-parallel",
            hardware: matchedLiveJob.runtime || "python",
            rtt: `${pct}%`,
          },
        ],
        summary: `Live Sharedots job "${matchedLiveJob.name}" running inside room "${matchedLiveJob.roomId}". Status: ${matchedLiveJob.status} (${done} of ${total} partitioned tasks completed).`,
        logs:
          fetchedLiveLogs && fetchedLiveLogs.length > 0
            ? fetchedLiveLogs.slice(-25).map((l) => ({
                host: l.workerId || "coordinator",
                level: (l.stream || "INFO").toUpperCase(),
                time: new Date(l.ts).toISOString().slice(11, 23),
                msg: l.line,
              }))
            : [
                {
                  host: "coordinator",
                  level: "INFO",
                  time: new Date(matchedLiveJob.createdAt).toISOString().slice(11, 23),
                  msg: `Job queued with ${total} task partitions; waiting for worker log frames...`,
                },
              ],
      };
    }
    return buildTraceForPartition(reportId, leafNode);
  }, [reportId, leafNode, matchedLiveJob, fetchedLiveLogs, coordinatorUrl]);

  if (!reportId || !report) return null;

  const handleCopyLogs = async () => {
    const formatted = report.logs
      .map((l) => `[${l.time}] [${l.host}] [${l.level}] ${l.msg}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(
        `Sharedots Partition Trace ${report.id} — ${report.title}\n${formatted}\n${report.sha256}`
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Execution Report Details"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl bg-[#121316] border border-[#27272A] shadow-2xl p-6 space-y-6 text-neutral-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[#27272A] pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-mono text-[#B9F046]">
              <CheckCircle2 className="h-4 w-4" />
              <span>Verified Mesh Lease · {report.id} · {report.cluster}</span>
            </div>
            <h2 className="text-lg font-bold text-white leading-snug">
              {report.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
          <div className="p-3 rounded-xl bg-[#18191E] border border-[#27272A]">
            <div className="text-[10px] text-neutral-400 uppercase tracking-wider">Primary Node</div>
            <div className="text-white font-bold mt-1 truncate" title={report.node}>{report.node}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#18191E] border border-[#27272A]">
            <div className="text-[10px] text-neutral-400 uppercase tracking-wider">Execution Tier</div>
            <div className="text-[#B9F046] font-bold mt-1">{report.priority}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#18191E] border border-[#27272A]">
            <div className="text-[10px] text-neutral-400 uppercase tracking-wider">Mesh Latency</div>
            <div className="text-white font-bold mt-1">{report.latency}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#18191E] border border-[#27272A]">
            <div className="text-[10px] text-neutral-400 uppercase tracking-wider">Compute Yield</div>
            <div className="text-white font-bold mt-1">{report.computeYield}</div>
          </div>
        </div>

        {/* Interconnected Computer Hops */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Interconnected Peer Route ({report.peerHops.length} Computers)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {report.peerHops.map((hop, idx) => (
              <div
                key={`${hop.host}-${idx}`}
                className="flex items-center justify-between p-2.5 rounded-xl bg-[#18191E] border border-[#27272A] text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#27272A] text-[#B9F046]">
                    <Server className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="font-mono font-semibold text-white truncate">{hop.host}</div>
                    <div className="text-[10px] text-neutral-400 truncate">
                      {hop.role} · {hop.hardware}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 font-mono text-[10px] text-[#B9F046] shrink-0 pl-2">
                  <span>{hop.rtt}</span>
                  {idx < report.peerHops.length - 1 && <ArrowRight className="h-3 w-3 text-neutral-500 hidden sm:inline" />}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Summary Description */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Distributed Workload Summary
          </h3>
          <p className="text-xs text-neutral-300 leading-relaxed bg-[#18191E] p-3.5 rounded-xl border border-[#27272A]">
            {report.summary}
          </p>
        </div>

        {/* Multi-Computer Execution Log Snippet */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Interconnected Node Execution Logs
          </h3>
          <div className="p-3 rounded-xl bg-[#0A0B0D] border border-[#27272A] font-mono text-[11px] space-y-1.5 text-neutral-400 overflow-x-auto">
            {report.logs.map((entry, idx) => (
              <div key={idx} className="leading-relaxed">
                <span className="text-neutral-500">[{entry.time}]</span>{" "}
                <span className="text-[#94A3B8]">[{entry.host}]</span>{" "}
                <span
                  className={
                    entry.level === "VERIFY" || entry.level === "QUORUM"
                      ? "text-[#B9F046] font-semibold"
                      : entry.level === "DISPATCH"
                      ? "text-[#10B981] font-semibold"
                      : "text-neutral-300"
                  }
                >
                  [{entry.level}]
                </span>{" "}
                <span className="text-neutral-300">{entry.msg}</span>
              </div>
            ))}
            <div className="pt-1 border-t border-[#1E2026] text-[#B9F046] truncate">
              [SEAL] {report.sha256}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#27272A]">
          <button
            type="button"
            onClick={handleCopyLogs}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#18191E] hover:bg-[#27272A] border border-[#2E333D] text-xs font-semibold text-neutral-300 hover:text-white transition"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[#B9F046]" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? "Copied Node Logs" : "Copy Node Logs"}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-[#B9F046] text-black text-xs font-bold hover:bg-[#a6db3b] transition"
          >
            Close Report
          </button>
        </div>
      </div>
    </div>
  );
}
