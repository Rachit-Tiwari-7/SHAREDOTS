"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Check, Copy, Search } from "lucide-react";
import { CircuitLogoSvg } from "@/components/logo";
import { formatBytes, formatDuration, formatHeartbeatAge } from "@/lib/format";
import type { LiveJob, LiveWorker } from "@/lib/types";

interface Props {
  worker?: LiveWorker;
  workers?: LiveWorker[];
  jobs?: LiveJob[];
  onSelectWorker?: (workerId: string) => void;
}

/** Detailed per-laptop services, runtime stack, mesh diagnostics, and OS/task process inspector. */
export function WorkerProcessInspector({
  worker,
  workers = [],
  jobs = [],
  onSelectWorker,
}: Props) {
  const [procQuery, setProcQuery] = useState("");
  const [activeView, setActiveView] = useState<"services" | "processes" | "tasks">("services");
  const [copiedCmd, setCopiedCmd] = useState(false);

  const targetWorker = worker || workers[0];

  const assignedTasks = useMemo(() => {
    if (!targetWorker) return [];
    const list: Array<{
      jobId: string;
      jobName: string;
      runtime: string;
      taskId: string;
      taskIndex: number;
      status: string;
      attempt: number;
      durationMs: number | null;
      computeMs: number | null;
    }> = [];
    for (const j of jobs) {
      for (const t of j.tasks || []) {
        if (t.workerId === targetWorker.workerId || targetWorker.activeTaskIds.includes(t.taskId)) {
          list.push({
            jobId: j.jobId,
            jobName: j.name,
            runtime: j.runtime,
            taskId: t.taskId,
            taskIndex: t.taskIndex,
            status: t.status,
            attempt: t.attempt,
            durationMs: t.durationMs,
            computeMs: t.computeMs,
          });
        }
      }
    }
    return list;
  }, [jobs, targetWorker]);

  const caps = targetWorker?.capabilities;
  const sys = caps?.systemTelemetry;

  const hostProcesses = useMemo(() => {
    const raw = sys?.processes ?? [];
    const q = procQuery.trim().toLowerCase();
    if (!q) return raw;
    return raw.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        String(p.pid).includes(q) ||
        (p.role || "").toLowerCase().includes(q),
    );
  }, [sys?.processes, procQuery]);

  if (!targetWorker || !caps) {
    return null;
  }

  const ramPct = Math.round(caps.memory.utilization ?? 0);
  const cpuPct = Math.round(caps.cpu.utilization ?? 0);
  const jitter = targetWorker.heartbeatJitterMs ?? 0;
  const isOnline = targetWorker.status !== "offline";

  const derivedServices =
    sys?.services && sys.services.length > 0
      ? sys.services
      : [
          {
            name: "coordinator-ws-channel",
            status: (isOnline ? "running" : "stopped") as "running" | "ready" | "stopped",
            detail: `${targetWorker.ip || "—"} · last heartbeat ${formatHeartbeatAge(targetWorker.lastHeartbeatAt)} · jitter ${jitter}ms`,
          },
          {
            name: "work-stealing-task-puller",
            status: (targetWorker.status === "busy" ? "running" : isOnline ? "ready" : "stopped") as
              | "running"
              | "ready"
              | "stopped",
            detail: `${targetWorker.activeTaskIds.length} active · ${targetWorker.completedTasks} done / ${targetWorker.failedTasks} failed`,
          },
          {
            name: "runtime-executors",
            status: (caps.supportedRuntimes.length > 0 && isOnline ? "running" : "ready") as
              | "running"
              | "ready"
              | "stopped",
            detail:
              caps.supportedRuntimes.length > 0
                ? caps.supportedRuntimes.join(", ")
                : "No runtimes advertised",
          },
          {
            name: "gpu-accelerator-probe",
            status: (caps.gpus.length > 0 ? "running" : "ready") as "running" | "ready" | "stopped",
            detail:
              caps.gpus.length > 0
                ? caps.gpus.map((g) => `${g.vendor} ${g.model}`).join(", ")
                : "CPU-only mode (pass --gpu to expose CUDA / ROCm / Metal)",
          },
          {
            name: "resource-guardrail-limits",
            status: "ready" as const,
            detail: [
              caps.limits?.cpuLimitPercent ? `CPU cap ${caps.limits.cpuLimitPercent}%` : "Uncapped CPU",
              caps.limits?.memoryLimitBytes
                ? `RAM ceiling ${formatBytes(caps.limits.memoryLimitBytes)}`
                : "System RAM shared",
            ].join(" · "),
          },
        ];

  const guardrailWarnings: string[] = [];
  if (ramPct >= 85) {
    guardrailWarnings.push(
      `Host memory is at ${ramPct}% (${formatBytes(caps.memory.available)} free) — apply --memory-limit 4096 to avoid OOM eviction.`,
    );
  }
  if (jitter >= 300) {
    guardrailWarnings.push(
      `Heartbeat jitter is elevated (${jitter}ms) — check Wi-Fi stability or run a local coordinator for latency-sensitive tasks.`,
    );
  }

  const upgradeCmd = "sharedots worker start --cpu-limit 75 --memory-limit 4096";

  return (
    <div className="rounded-xl bg-white border border-[#E2E8F0] shadow-xs divide-y divide-[#EAECF0]">
      {/* Header + Laptop Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex items-center gap-3">
          <CircuitLogoSvg size="30px" />
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-extrabold text-[#101828]">
                Node Services &amp; Process Inspector
              </h3>
              <span className="font-mono text-[11px] font-bold text-[#153026] bg-[#B9F046]/25 px-2 py-0.5 rounded-full">
                {caps.hostname || targetWorker.workerId}
              </span>
            </div>
            <p className="hidden md:block text-[11px] text-[#64748B]">
              {caps.operatingSystem} ({caps.architecture}) · {caps.cpu.cores} cores · CPU {cpuPct}% · RAM {ramPct}%
              {sys?.uptimeSec ? ` · Uptime ${Math.floor(sys.uptimeSec / 3600)}h` : ""}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {workers.length > 1 && onSelectWorker && (
            <select
              value={targetWorker.workerId}
              onChange={(e) => onSelectWorker(e.target.value)}
              aria-label="Select laptop node"
              className="rounded-lg border border-[#D0D5DD] bg-[#F9FAFB] px-2.5 py-1 text-xs font-mono font-semibold text-[#101828] outline-none"
            >
              {workers.map((w) => (
                <option key={w.workerId} value={w.workerId}>
                  {w.capabilities.hostname || w.workerId} ({w.status})
                </option>
              ))}
            </select>
          )}

          <div className="inline-flex rounded-lg bg-[#F1F5F9] p-0.5 border border-[#E2E8F0] text-[11px] font-bold">
            {(
              [
                { id: "services", label: `Services (${derivedServices.length})` },
                { id: "processes", label: `OS Processes (${sys?.processes?.length ?? 0})` },
                { id: "tasks", label: `Mesh Tasks (${assignedTasks.length})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveView(tab.id)}
                className={`rounded-md px-2.5 py-1 transition cursor-pointer ${
                  activeView === tab.id
                    ? "bg-[#153026] text-[#B9F046]"
                    : "text-[#64748B] hover:text-[#101828]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Health / Guardrail Warnings if any */}
      {guardrailWarnings.length > 0 && (
        <div className="px-5 py-3 bg-amber-50/70 space-y-1.5">
          {guardrailWarnings.map((warn, idx) => (
            <div key={idx} className="flex items-start gap-2 text-xs text-amber-950">
              <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
              <span>{warn}</span>
            </div>
          ))}
        </div>
      )}

      {/* Body View */}
      <div className="px-5 py-4">
        {activeView === "services" && (
          <div className="divide-y divide-[#F1F5F9]">
            {derivedServices.map((svc) => (
              <div
                key={svc.name}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`h-2 w-2 rounded-full shrink-0 ${
                      svc.status === "running"
                        ? "bg-emerald-500"
                        : svc.status === "ready"
                          ? "bg-[#B9F046]"
                          : "bg-rose-500"
                    }`}
                  />
                  <span className="font-mono font-bold text-[#101828]">{svc.name}</span>
                </div>
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-[11px] text-[#64748B] truncate max-w-md">
                    {svc.detail}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase shrink-0 ${
                      svc.status === "running"
                        ? "bg-emerald-50 text-emerald-700"
                        : svc.status === "ready"
                          ? "bg-[#F2F4F7] text-[#344054]"
                          : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {svc.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeView === "processes" && (
          <div className="space-y-3">
            {sys?.processes && sys.processes.length > 0 ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="relative flex-1 max-w-xs">
                    <Search className="h-3.5 w-3.5 text-[#94A3B8] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={procQuery}
                      onChange={(e) => setProcQuery(e.target.value)}
                      placeholder="Filter processes or PID..."
                      className="w-full rounded-lg border border-[#D0D5DD] bg-[#F9FAFB] pl-8 pr-3 py-1.5 text-xs text-[#101828] outline-none focus:border-[#153026]"
                    />
                  </div>
                  {sys.loadAvg && sys.loadAvg.length > 0 && (
                    <span className="font-mono text-[11px] text-[#64748B]">
                      Load Avg: {sys.loadAvg.join(" / ")}
                    </span>
                  )}
                </div>

                {/* Mobile Host Process Cards */}
                <div className="md:hidden space-y-2">
                  {hostProcesses.map((p) => (
                    <div
                      key={`${p.pid}-${p.name}`}
                      className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-mono text-xs font-bold text-[#101828]">
                          {p.name}
                        </span>
                        <span className="shrink-0 whitespace-nowrap font-mono text-[10px] text-[#64748B]">
                          PID {p.pid}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                        <span className="font-sans text-[#475467]">{p.role || "host-process"}</span>
                        <div className="flex items-center gap-3">
                          <span className="text-[#101828]">
                            {p.memoryMb !== undefined ? `${p.memoryMb} MB` : "—"}
                          </span>
                          <span className="text-[#64748B]">
                            {p.cpuPct !== undefined ? `${p.cpuPct.toFixed(1)}%` : "—"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Host Processes Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-[11px] font-bold uppercase text-[#64748B]">
                        <th className="py-2 pr-4">PID</th>
                        <th className="py-2 pr-4">Process Name</th>
                        <th className="py-2 pr-4">Role</th>
                        <th className="py-2 pr-4">Memory</th>
                        <th className="py-2">CPU</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] font-mono">
                      {hostProcesses.map((p) => (
                        <tr key={`${p.pid}-${p.name}`} className="hover:bg-[#F9FAFB]">
                          <td className="py-2 pr-4 text-[#64748B]">{p.pid}</td>
                          <td className="py-2 pr-4 font-bold text-[#101828]">{p.name}</td>
                          <td className="py-2 pr-4 text-[11px] text-[#475467]">
                            {p.role || "host-process"}
                          </td>
                          <td className="py-2 pr-4 text-[#101828]">
                            {p.memoryMb !== undefined ? `${p.memoryMb} MB` : "—"}
                          </td>
                          <td className="py-2 text-[#64748B]">
                            {p.cpuPct !== undefined ? `${p.cpuPct.toFixed(1)}%` : "—"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="rounded-lg border border-dashed border-[#D0D5DD] bg-[#F9FAFB] p-4 space-y-2.5 text-xs">
                <p className="font-bold text-[#101828]">
                  Live OS process streaming is not reported by this daemon session yet
                </p>
                <p className="text-[#64748B]">
                  Hardware metrics, jitter, and mesh services above are updating live. Restarting the node worker daemon with the updated `@sharedots/cli` package streams top host processes (`PID`, `RAM`, `role`) every 5s:
                </p>
                <div className="flex items-center justify-between gap-2 rounded-md bg-[#111315] px-3 py-2 font-mono text-[11px] text-[#B9F046]">
                  <span className="truncate">{upgradeCmd}</span>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(upgradeCmd);
                      setCopiedCmd(true);
                      setTimeout(() => setCopiedCmd(false), 1600);
                    }}
                    className="inline-flex items-center gap-1 rounded bg-white/10 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-white/20 cursor-pointer shrink-0"
                  >
                    {copiedCmd ? <Check className="h-3 w-3 text-[#B9F046]" /> : <Copy className="h-3 w-3" />}
                    {copiedCmd ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeView === "tasks" && (
          <div>
            {assignedTasks.length === 0 ? (
              <p className="py-4 text-xs text-[#64748B]">
                No Sharedots task shards have been assigned to{" "}
                <strong className="text-[#101828]">{caps.hostname || targetWorker.workerId}</strong> yet.
                Submit a job from <strong>Job Shards</strong> to watch partitions execute here.
              </p>
            ) : (
              <>
                {/* Mobile Assigned Shard Cards */}
                <div className="md:hidden space-y-2">
                  {assignedTasks.map((t) => (
                    <div
                      key={t.taskId}
                      className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2 font-mono"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-[#101828]">{t.jobName}</div>
                          <div className="truncate text-[10px] text-[#64748B]">
                            shard #{t.taskIndex + 1} · {t.taskId}
                          </div>
                        </div>
                        <span className="shrink-0 whitespace-nowrap rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10px] font-bold uppercase text-[#153026]">
                          {t.status}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 border-t border-[#E2E8F0]/80 pt-2 text-[10px]">
                        <div>
                          <span className="block font-sans text-[9px] font-bold uppercase text-[#94A3B8]">
                            Runtime
                          </span>
                          <span className="text-[#475467]">{t.runtime}</span>
                        </div>
                        <div>
                          <span className="block font-sans text-[9px] font-bold uppercase text-[#94A3B8]">
                            Attempt
                          </span>
                          <span className="text-[#64748B]">#{t.attempt}</span>
                        </div>
                        <div>
                          <span className="block font-sans text-[9px] font-bold uppercase text-[#94A3B8]">
                            Compute / Total
                          </span>
                          <span className="text-[#101828]">
                            {formatDuration(t.computeMs)} / {formatDuration(t.durationMs)}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Assigned Shards Table */}
                <div className="hidden md:block overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#E2E8F0] text-[11px] font-bold uppercase text-[#64748B]">
                        <th className="py-2 pr-4">Job / Shard</th>
                        <th className="py-2 pr-4">Runtime</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2 pr-4">Attempt</th>
                        <th className="py-2">Compute / Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F1F5F9] font-mono">
                      {assignedTasks.map((t) => (
                        <tr key={t.taskId} className="hover:bg-[#F9FAFB]">
                          <td className="py-2 pr-4">
                            <div className="font-bold text-[#101828]">{t.jobName}</div>
                            <div className="text-[10px] text-[#64748B]">
                              shard #{t.taskIndex + 1} · {t.taskId}
                            </div>
                          </td>
                          <td className="py-2 pr-4 text-[#475467]">{t.runtime}</td>
                          <td className="py-2 pr-4 uppercase font-bold text-[#153026]">{t.status}</td>
                          <td className="py-2 pr-4 text-[#64748B]">#{t.attempt}</td>
                          <td className="py-2 text-[#101828]">
                            {formatDuration(t.computeMs)} / {formatDuration(t.durationMs)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
