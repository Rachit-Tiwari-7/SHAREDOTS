"use client";

import {
  AlertCircle,
  Box,
  Brain,
  Calculator,
  Cpu,
  Download,
  Flame,
  Globe,
  Grid,
  Key,
  Loader2,
  Play,
  StopCircle,
  Terminal,
  Zap,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { CircuitLogoSvg } from "@/components/logo";
import { pushAppNotification } from "@/lib/notificationsStore";
import type { LiveJob, LiveJobLog, LiveWorker, RoomSummary } from "@/lib/types";
import { JobExecutionMonitor } from "./JobExecutionMonitor";
import {
  buildJobStudioSpec,
  getJobStudioScriptTemplate,
  type JobStudioPresetType,
  type SharedArtifactInput,
} from "./job-studio-specs";
import { MacPythonEditor } from "./MacPythonEditor";
import { DEFAULT_PYTHON_SNIPPET } from "./pythonFormatter";
import { SegmentedControl } from "./SegmentedControl";

interface Props {
  rooms: RoomSummary[];
  workers: LiveWorker[];
  onJobSubmitted?: () => void;
  initialRoomId?: string;
  initialToken?: string;
  initialCoordinator?: string;
}

export function JobStudioPanel({
  rooms,
  workers,
  onJobSubmitted,
  initialRoomId,
  initialToken,
  initialCoordinator,
}: Props) {
  const [preset, setPreset] = useState<JobStudioPresetType>("python");
  const [selectedRoomId, setSelectedRoomId] = useState<string>(initialRoomId || "");
  const [roomToken, setRoomToken] = useState<string>(initialToken || "sec_default");

  // Preset parameters
  const [stressDuration, setStressDuration] = useState<number>(30);
  const [mlEpochs, setMlEpochs] = useState<number>(15);
  const [matrixDim, setMatrixDim] = useState<number>(2048);
  const [samplesCount, setSamplesCount] = useState<number>(20000000);
  const [financePaths, setFinancePaths] = useState<number>(10000000);
  const [partitions, setPartitions] = useState<number>(4);
  const [customCode, setCustomCode] = useState<string>(DEFAULT_PYTHON_SNIPPET);
  const [cpuReq, setCpuReq] = useState<number>(1);
  const [memReqMb, setMemReqMb] = useState<number>(512);

  // Execution state
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [jobDetail, setJobDetail] = useState<LiveJob | null>(null);
  const [jobLogs, setJobLogs] = useState<LiveJobLog[]>([]);

  useEffect(() => {
    if (initialRoomId) {
      setSelectedRoomId(initialRoomId);
    } else if (rooms.length > 0 && !selectedRoomId) {
      setSelectedRoomId(rooms[0]?.roomId || "default-room");
    }
  }, [rooms, selectedRoomId, initialRoomId]);

  useEffect(() => {
    if (initialToken) {
      setRoomToken(initialToken);
    }
  }, [initialToken]);

  // Poll active job status & logs
  useEffect(() => {
    if (!activeJobId) return;

    let active = true;
    const poll = async () => {
      try {
        const headers: Record<string, string> = {};
        if (initialCoordinator) {
          headers["x-sharedots-coordinator"] = initialCoordinator;
        }
        const [jobRes, logsRes] = await Promise.all([
          fetch(`/api/coordinator/jobs/${encodeURIComponent(activeJobId)}`, { headers }),
          fetch(`/api/coordinator/jobs/${encodeURIComponent(activeJobId)}/logs`, { headers }),
        ]);

        if (jobRes.ok && active) {
          const data = (await jobRes.json()) as LiveJob;
          setJobDetail(data);
        }
        if (logsRes.ok && active) {
          const data = (await logsRes.json()) as { logs: LiveJobLog[] };
          const logsList = data.logs ?? [];
          setJobLogs(logsList);
          const fallbackLog = logsList.find(
            (l) =>
              l.message?.includes("PyTorch not installed") ||
              l.message?.includes("reverted to NumPy fallback"),
          );
          if (fallbackLog) {
            pushAppNotification({
              kind: "warning",
              category: "job",
              dedupKey: `ml-numpy-fallback-${activeJobId}`,
              toastable: true,
              title: "PyTorch not installed — reverted to NumPy fallback",
              detail: fallbackLog.message,
              actionLabel: "Jobs",
              actionTarget: { type: "tab", tab: "jobs" },
            });
          }
        }
      } catch {
        // ignore poll errors
      }
    };

    void poll();
    const interval = setInterval(poll, 1500);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [activeJobId]);

  const handleRunJob = async () => {
    setIsSubmitting(true);
    setSubmitError(null);
    setJobLogs([]);

    const currentRoom = selectedRoomId || (rooms[0]?.roomId ?? "default-room");

    const { scriptFilename, scriptCode } = getJobStudioScriptTemplate(preset, customCode);

    try {
      let sharedArtifacts: SharedArtifactInput[] = [];
      if (scriptCode) {
        const upHeaders: Record<string, string> = {
          "content-type": "text/plain",
          "x-sharedots-room": currentRoom,
          "x-sharedots-token": roomToken,
        };
        if (initialCoordinator) {
          upHeaders["x-sharedots-coordinator"] = initialCoordinator;
        }

        const upRes = await fetch(`/api/coordinator/artifacts/upload?filename=${encodeURIComponent(scriptFilename)}`, {
          method: "POST",
          headers: upHeaders,
          body: scriptCode,
        });

        if (upRes.ok) {
          const art = (await upRes.json()) as { artifactId: string; sha256?: string; sizeBytes?: number };
          sharedArtifacts = [
            {
              artifactId: art.artifactId,
              filename: scriptFilename,
              sha256: art.sha256,
              sizeBytes: art.sizeBytes,
            },
          ];
        }
      }

      const spec = buildJobStudioSpec({
        preset,
        partitions,
        cpuReq,
        memReqMb,
        stressDuration,
        mlEpochs,
        financePaths,
        matrixDim,
        samplesCount,
        scriptFilename,
        sharedArtifacts,
      });

      const headers: Record<string, string> = {
        "content-type": "application/json",
        "x-sharedots-room": currentRoom,
        "x-sharedots-token": roomToken,
      };
      if (initialCoordinator) {
        headers["x-sharedots-coordinator"] = initialCoordinator;
      }

      const res = await fetch("/api/coordinator/jobs", {
        method: "POST",
        headers,
        body: JSON.stringify({
          roomId: currentRoom,
          token: roomToken,
          spec,
        }),
      });

      if (!res.ok) {
        const errData = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
        const rawErr = errData.error || errData.message || `HTTP ${res.status}`;
        if (rawErr.includes("HMAC-SHA256")) {
          throw new Error(
            `${rawErr} — paste the room's secret token into the Secret field above (or open the dashboard with [w] Web from the CLI).`,
          );
        }
        throw new Error(rawErr);
      }

      const submitted = (await res.json()) as { jobId: string };
      setActiveJobId(submitted.jobId);
      pushAppNotification({
        id: `job-submit-${submitted.jobId}`,
        kind: "info",
        category: "job",
        title: `Dispatched job "${spec.name}"`,
        detail: `Submitted ${spec.runtime} job (${submitted.jobId.slice(0, 10)}) to room "${currentRoom}" using ${spec.execution.strategy}.`,
        actionLabel: "Processes",
        actionTarget: { type: "tab", tab: "processes" },
      });
      if (onJobSubmitted) onJobSubmitted();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelJob = async () => {
    if (!activeJobId) return;
    const currentRoom = selectedRoomId || (rooms[0]?.roomId ?? "default-room");
    try {
      const headers: Record<string, string> = {
        "content-type": "application/json",
        "x-sharedots-room": currentRoom,
        "x-sharedots-token": roomToken,
      };
      if (initialCoordinator) {
        headers["x-sharedots-coordinator"] = initialCoordinator;
      }

      await fetch(`/api/coordinator/jobs/${encodeURIComponent(activeJobId)}/cancel`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          roomId: currentRoom,
          token: roomToken,
          reason: "User cancelled from Job Studio",
        }),
      });
      pushAppNotification({
        kind: "warning",
        category: "job",
        title: `Cancellation requested (${activeJobId.slice(0, 10)})`,
        detail: `Sent stop signal to coordinator for room "${currentRoom}".`,
        actionLabel: "Processes",
        actionTarget: { type: "tab", tab: "processes" },
      });
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5">
      {/* Studio Header & Configuration */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-6 shadow-xs">
        {/* Top Title + Compact Room / Secret Pill */}
        <div className="mb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <CircuitLogoSvg size="36px" />
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-[#101828] tracking-tight">
                Distributed Job Studio
              </h2>
              <p className="hidden md:block text-xs text-[#64748B]">
                Parallel workload dispatch &amp; work-stealing across mesh nodes
              </p>
            </div>
          </div>

          <div className="flex w-full flex-col sm:w-auto sm:inline-flex sm:flex-row shrink-0 sm:items-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] divide-y sm:divide-y-0 sm:divide-x divide-[#E2E8F0] text-xs self-start lg:self-auto">
            <label className="flex min-w-0 items-center gap-2 px-3 py-1.5 cursor-pointer">
              <Globe className="h-3.5 w-3.5 text-[#64748B] shrink-0" />
              <span className="shrink-0 text-[11px] font-semibold text-[#64748B]">Room</span>
              <select
                value={selectedRoomId}
                onChange={(e) => setSelectedRoomId(e.target.value)}
                className="min-w-0 flex-1 sm:flex-initial truncate bg-transparent font-mono text-xs font-bold text-[#101828] focus:outline-none cursor-pointer"
              >
                {rooms.map((r) => (
                  <option key={r.roomId} value={r.roomId}>
                    {r.name ? `${r.name} (${r.roomId.slice(0, 8)})` : r.roomId}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex min-w-0 items-center gap-2 px-3 py-1.5">
              <Key className="h-3.5 w-3.5 text-[#64748B] shrink-0" />
              <span className="shrink-0 text-[11px] font-semibold text-[#64748B]">Secret</span>
              <input
                type="text"
                value={roomToken}
                onChange={(e) => setRoomToken(e.target.value)}
                placeholder="sec_..."
                className="min-w-0 flex-1 sm:flex-initial sm:w-24 bg-transparent font-mono text-xs font-bold text-[#101828] focus:outline-none"
              />
            </label>
          </div>
        </div>

        {/* Clean Pro Underlined Workload Tab Bar (Matches NodeOnboardingModal) */}
        <div className="mb-5 grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1 border-b border-[#E2E8F0]">
          {(
            [
              { id: "python", label: "Custom Python", icon: Terminal },
              { id: "stress", label: "Sustained Stress", icon: Flame },
              { id: "ml_train", label: "ML Training", icon: Brain },
              { id: "finance", label: "Financial Risk", icon: Zap },
              { id: "matmul", label: "Matrix MatMul", icon: Grid },
              { id: "pi", label: "Monte Carlo Pi", icon: Calculator },
              { id: "wasm", label: "WASM Sandbox", icon: Box },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const isActive = preset === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setPreset(tab.id)}
                className={`relative flex items-center gap-2 px-2.5 sm:px-3.5 py-2 sm:py-2.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  isActive ? "text-[#153026]" : "text-[#64748B] hover:text-[#101828]"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${isActive ? "text-[#153026]" : "text-[#94A3B8]"}`} />
                <span className="truncate">{tab.label}</span>
                {isActive && (
                  <span className="absolute inset-x-0 -bottom-px h-0.5 bg-[#153026] rounded-full" />
                )}
              </button>
            );
          })}
        </div>

        {/* Workspace Configuration Area */}
        <div className="space-y-5">
          {preset === "python" && (
            <MacPythonEditor code={customCode} onChange={setCustomCode} />
          )}

          {preset === "wasm" && (
            <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3.5 text-xs text-[#475467]">
              <Box className="h-4 w-4 text-[#153026] shrink-0" />
              <span>
                Pre-packaged WASI Mandelbrot &amp; linear algebraic benchmark module executing across sandboxed Wasmtime workers.
              </span>
            </div>
          )}

          {/* Clean Aligned 2-Column Adjustment Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-5 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC]/70 p-3.5 sm:p-5">
            {preset === "stress" && (
              <SegmentedControl
                label="Sustained Duration"
                hint="100% core lock"
                value={stressDuration}
                onChange={setStressDuration}
                options={[
                  { value: 10, label: "10s" },
                  { value: 20, label: "20s" },
                  { value: 30, label: "30s", tag: "Rec" },
                  { value: 45, label: "45s" },
                  { value: 60, label: "60s" },
                ]}
              />
            )}

            {preset === "ml_train" && (
              <SegmentedControl
                label="Training Epochs"
                hint="PyTorch -> NumPy fallback"
                value={mlEpochs}
                onChange={setMlEpochs}
                options={[
                  { value: 10, label: "10" },
                  { value: 15, label: "15", tag: "Rec" },
                  { value: 25, label: "25" },
                  { value: 40, label: "40" },
                ]}
              />
            )}

            {preset === "finance" && (
              <SegmentedControl
                label="Monte Carlo Paths"
                hint="VaR simulation scale"
                value={financePaths}
                onChange={setFinancePaths}
                options={[
                  { value: 2_000_000, label: "2M" },
                  { value: 10_000_000, label: "10M", tag: "Rec" },
                  { value: 20_000_000, label: "20M" },
                  { value: 40_000_000, label: "40M" },
                ]}
              />
            )}

            {preset === "matmul" && (
              <SegmentedControl
                label="Matrix Dimension"
                hint="Square float32"
                value={matrixDim}
                onChange={setMatrixDim}
                options={[
                  { value: 512, label: "512" },
                  { value: 1024, label: "1024" },
                  { value: 2048, label: "2048", tag: "Rec" },
                  { value: 4096, label: "4096" },
                  { value: 8192, label: "8192" },
                ]}
              />
            )}

            {preset === "pi" && (
              <SegmentedControl
                label="Random Samples"
                hint="Stochastic trials"
                value={samplesCount}
                onChange={setSamplesCount}
                options={[
                  { value: 5_000_000, label: "5M" },
                  { value: 20_000_000, label: "20M", tag: "Rec" },
                  { value: 50_000_000, label: "50M" },
                  { value: 100_000_000, label: "100M" },
                ]}
              />
            )}

            <SegmentedControl
              label="Cluster Shards"
              hint="Work-stealing partitions"
              value={partitions}
              onChange={setPartitions}
              options={
                preset === "matmul"
                  ? [
                      { value: 1, label: "1" },
                      { value: 4, label: "4" },
                      { value: 8, label: "8" },
                      { value: 16, label: "16" },
                    ]
                  : [
                      { value: 2, label: "2" },
                      { value: 4, label: "4" },
                      { value: 8, label: "8" },
                      { value: 16, label: "16" },
                    ]
              }
            />

            <SegmentedControl
              label="CPU Core Request"
              hint="Per-worker reservation"
              value={cpuReq}
              onChange={setCpuReq}
              options={[
                { value: 1, label: "1 Core" },
                { value: 2, label: "2 Cores" },
                { value: 4, label: "4 Cores" },
                { value: 8, label: "8 Cores" },
              ]}
            />

            <SegmentedControl
              label="Memory Limit"
              hint="Container / process cap"
              value={memReqMb}
              onChange={setMemReqMb}
              options={[
                { value: 256, label: "256 MB" },
                { value: 512, label: "512 MB" },
                { value: 1024, label: "1 GB" },
                { value: 2048, label: "2 GB" },
              ]}
            />
          </div>
        </div>

        {submitError && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 font-medium">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>Submission error: {submitError}</span>
          </div>
        )}

        {/* Flush Action Bar */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#F1F5F9] pt-4">
          <div className="flex items-center gap-2 font-mono text-xs">
            <span
              className={`h-2 w-2 rounded-full ${
                workers.filter((w) => w.status !== "offline").length > 0
                  ? "bg-emerald-500 animate-pulse"
                  : "bg-[#94A3B8]"
              }`}
            />
            <span className="text-[#475467]">
              Fleet Readiness:{" "}
              <strong className="text-[#101828]">
                {workers.filter((w) => w.status !== "offline").length} nodes ready
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {activeJobId && (
              <button
                type="button"
                onClick={handleCancelJob}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer"
              >
                <StopCircle className="h-3.5 w-3.5" />
                <span>Cancel Job</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleRunJob}
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#111315] hover:bg-black px-5 py-2 text-xs font-extrabold text-[#B9F046] shadow-xs transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#B9F046]" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-[#B9F046] text-[#B9F046]" />
              )}
              <span>Run on Mesh Cluster</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live Execution Panel */}
      {activeJobId && (
        <JobExecutionMonitor
          activeJobId={activeJobId}
          jobDetail={jobDetail}
          jobLogs={jobLogs}
          partitions={partitions}
        />
      )}
    </div>
  );
}
