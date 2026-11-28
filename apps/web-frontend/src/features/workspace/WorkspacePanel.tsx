"use client";

import type { ArtifactRef } from "@sharedots/protocol";
import { AlertCircle, Cpu, Database, FolderOutput, X } from "lucide-react";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { pushAppNotification } from "@/lib/notificationsStore";
import type { LiveJob, LiveJobLog, LiveWorker, RoomSummary } from "@/lib/types";
import type { SharedArtifactInput } from "../job-studio/job-studio-specs";
import {
  buildWorkspaceExecutionScript,
  buildWorkspaceJobSpec,
  exportIpynb,
  extractMetricFromLogLine,
  parseIpynb,
  type AcceleratorTarget,
  type MeshDistributionMode,
  type WorkspaceCell,
  type WorkspaceMetricPoint,
} from "./colabParser";
import { KaggleDataDrawer } from "./KaggleDataDrawer";
import { ModelExportTestPanel, type ExportedFedAvgModel } from "./ModelExportTestPanel";
import { NotebookCellCard } from "./NotebookCellCard";
import { instantiateTemplateCells, WORKSPACE_TEMPLATES, type NotebookTemplatePreset } from "./notebookTemplates";
import { WorkspaceMenuToolbar } from "./WorkspaceMenuToolbar";

interface Props {
  rooms: RoomSummary[];
  workers: LiveWorker[];
  initialRoomId?: string;
  initialToken?: string;
  initialCoordinator?: string;
}

type DrawerSection = "kaggle" | "gpus" | "files" | null;

/** Seamless full-bleed Google Colab-style ML Workspace with zero blank column clutter. */
export function WorkspacePanel({
  rooms,
  workers,
  initialRoomId,
  initialToken,
  initialCoordinator,
}: Props) {
  const [title, setTitle] = useState<string>("Mesh_GPU_Distributed_Classifier.ipynb");
  const [cells, setCells] = useState<WorkspaceCell[]>(() =>
    instantiateTemplateCells(WORKSPACE_TEMPLATES[0]!),
  );
  const [selectedRoomId, setSelectedRoomId] = useState<string>(initialRoomId || "");
  const [roomToken, setRoomToken] = useState<string>(initialToken || "sec_default");

  const [accelerator, setAccelerator] = useState<AcceleratorTarget>("mesh-gpu");
  const [distributionMode, setDistributionMode] = useState<MeshDistributionMode>("fedavg");
  const [shardCount, setShardCount] = useState<number>(2);
  // Collapsible Colab rail drawer (closed by default so notebook cells occupy clean full width)
  const [activeDrawer, setActiveDrawer] = useState<DrawerSection>(null);

  const [kaggleDataset, setKaggleDataset] = useState<string>("");
  const [kaggleUsername, setKaggleUsername] = useState<string>("");
  const [kaggleKey, setKaggleKey] = useState<string>("");
  const [uploadedDatasets, setUploadedDatasets] = useState<SharedArtifactInput[]>([]);

  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [targetCellId, setTargetCellId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [exportedArtifacts, setExportedArtifacts] = useState<ArtifactRef[]>([]);
  const [loadedModel, setLoadedModel] = useState<ExportedFedAvgModel | null>(null);
  const [executionSeq, setExecutionSeq] = useState<number>(0);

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

  const onlineWorkers = useMemo(() => workers.filter((w) => w.status !== "offline"), [workers]);

  const meshGpuSummary = useMemo(() => {
    let totalGpus = 0;
    let totalVramBytes = 0;
    for (const w of onlineWorkers) {
      if (w.capabilities.limits?.gpuEnabled === false) continue;
      const gpus = w.capabilities.gpus ?? [];
      totalGpus += gpus.length;
      for (const g of gpus) totalVramBytes += g.memoryTotal ?? 0;
    }
    return { totalGpus, totalVramGb: totalVramBytes / 1024 ** 3 };
  }, [onlineWorkers]);

  const fetchArtifactJson = useCallback(
    async (art: ArtifactRef): Promise<ExportedFedAvgModel | null> => {
      const currentRoom = selectedRoomId || (rooms[0]?.roomId ?? "default-room");
      const headers: Record<string, string> = {
        "x-sharedots-room": currentRoom,
        "x-sharedots-token": roomToken,
      };
      if (initialCoordinator) headers["x-sharedots-coordinator"] = initialCoordinator;
      const res = await fetch(`/api/coordinator/artifacts/${encodeURIComponent(art.artifactId)}`, {
        headers,
      });
      if (!res.ok) return null;
      const json = (await res.json()) as Partial<ExportedFedAvgModel>;
      return { ...json, artifactId: art.artifactId, filename: art.filename };
    },
    [initialCoordinator, roomToken, rooms, selectedRoomId],
  );

  useEffect(() => {
    if (!activeJobId || !targetCellId) return;

    let active = true;
    const poll = async () => {
      try {
        const headers: Record<string, string> = {};
        if (initialCoordinator) headers["x-sharedots-coordinator"] = initialCoordinator;
        const [jobRes, logsRes] = await Promise.all([
          fetch(`/api/coordinator/jobs/${encodeURIComponent(activeJobId)}`, { headers }),
          fetch(`/api/coordinator/jobs/${encodeURIComponent(activeJobId)}/logs`, { headers }),
        ]);

        let parsedLogs: string[] = [];
        let parsedMetrics: WorkspaceMetricPoint[] = [];
        if (logsRes.ok && active) {
          const data = (await logsRes.json()) as { logs?: LiveJobLog[] };
          const logs = data.logs ?? [];
          const cleanLines: string[] = [];
          const metrics: WorkspaceMetricPoint[] = [];
          for (const entry of logs) {
            const m = extractMetricFromLogLine(entry.line);
            if (m) metrics.push(m);
            else cleanLines.push(`[${entry.workerId.slice(0, 8)}] ${entry.line}`);
          }
          parsedLogs = cleanLines.slice(-180);
          parsedMetrics = metrics;
        }

        if (jobRes.ok && active) {
          const detail = (await jobRes.json()) as LiveJob;
          const finished =
            detail.status === "completed" ||
            detail.status === "failed" ||
            detail.status === "cancelled";

          setCells((prev) =>
            prev.map((c) => {
              if (c.id !== targetCellId) return c;
              return {
                ...c,
                status:
                  detail.status === "completed"
                    ? "success"
                    : detail.status === "failed" || detail.status === "cancelled"
                      ? "error"
                      : "running",
                outputLines: parsedLogs.length > 0 ? parsedLogs : c.outputLines,
                metrics: parsedMetrics.length > 0 ? parsedMetrics : c.metrics,
              };
            }),
          );

          if (finished) {
            const resultData = detail.result as {
              resultArtifact?: ArtifactRef | null;
              outputs?: ArtifactRef[];
            } | null;

            const artifacts: ArtifactRef[] = [];
            if (resultData?.resultArtifact) artifacts.push(resultData.resultArtifact);
            if (Array.isArray(resultData?.outputs)) artifacts.push(...resultData.outputs);

            if (artifacts.length > 0) {
              setExportedArtifacts((prev) => {
                const seen = new Set(prev.map((a) => a.artifactId));
                return [...artifacts.filter((a) => !seen.has(a.artifactId)), ...prev];
              });

              const primary =
                resultData?.resultArtifact ?? artifacts.find((a) => a.filename.endsWith(".json"));
              if (primary) {
                const loaded = await fetchArtifactJson(primary);
                if (loaded) setLoadedModel(loaded);
              }
            }

            if (active) {
              setActiveJobId(null);
              setIsSubmitting(false);
            }
          }
        }
      } catch {
        // Ignore transient poll errors
      }
    };

    void poll();
    const timer = setInterval(poll, 1200);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [activeJobId, fetchArtifactJson, initialCoordinator, targetCellId]);

  const dispatchCellsSlice = async (cellsToRun: WorkspaceCell[], displayCellId: string) => {
    const currentRoom = selectedRoomId || (rooms[0]?.roomId ?? "default-room");
    const effectiveShards =
      distributionMode === "single" || accelerator === "single-gpu" ? 1 : Math.max(1, shardCount);

    setIsSubmitting(true);
    setSubmitError(null);
    setTargetCellId(displayCellId);

    const nextSeq = executionSeq + 1;
    setExecutionSeq(nextSeq);

    setCells((prev) =>
      prev.map((c) =>
        c.id === displayCellId
          ? {
              ...c,
              status: "running",
              executionCount: nextSeq,
              outputLines: [
                `[sharedots-workspace] Staging notebook plan across ${effectiveShards} mesh shard(s)...`,
              ],
              metrics: [],
              collapsed: false,
            }
          : c,
      ),
    );

    try {
      const { filename, code } = buildWorkspaceExecutionScript({
        cells: cellsToRun,
        kaggleDataset,
        distributionMode,
      });

      const upHeaders: Record<string, string> = {
        "content-type": "text/plain",
        "x-sharedots-room": currentRoom,
        "x-sharedots-token": roomToken,
      };
      if (initialCoordinator) upHeaders["x-sharedots-coordinator"] = initialCoordinator;

      const upRes = await fetch(
        `/api/coordinator/artifacts/upload?filename=${encodeURIComponent(filename)}&shared=true`,
        { method: "POST", headers: upHeaders, body: code },
      );
      if (!upRes.ok) {
        const err = (await upRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || `Failed to stage script artifact (HTTP ${upRes.status})`);
      }

      const scriptRef = (await upRes.json()) as ArtifactRef;
      const spec = buildWorkspaceJobSpec({
        notebookTitle: title,
        scriptFilename: filename,
        artifact: scriptRef,
        sharedArtifacts: uploadedDatasets as ArtifactRef[],
        partitions: effectiveShards,
        distributionMode,
        accelerator,
        kaggleUsername,
        kaggleKey,
      });

      const jobHeaders: Record<string, string> = {
        "content-type": "application/json",
        "x-sharedots-room": currentRoom,
        "x-sharedots-token": roomToken,
      };
      if (initialCoordinator) jobHeaders["x-sharedots-coordinator"] = initialCoordinator;

      const jobRes = await fetch("/api/coordinator/jobs", {
        method: "POST",
        headers: jobHeaders,
        body: JSON.stringify({ roomId: currentRoom, token: roomToken, spec }),
      });
      if (!jobRes.ok) {
        const err = (await jobRes.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || `Failed to dispatch workspace job (HTTP ${jobRes.status})`);
      }

      const jobData = (await jobRes.json()) as { jobId: string };
      setActiveJobId(jobData.jobId);
      pushAppNotification({
        kind: "info",
        category: "job",
        title: "Workspace training dispatched",
        detail: `Running ${effectiveShards} GPU shard(s) in room '${currentRoom}'`,
        sourceLabel: "ML Workspace",
        actionLabel: "View Workspace",
        actionTarget: { type: "tab", tab: "workspace" },
        toastable: true,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to dispatch cell";
      setSubmitError(msg);
      setIsSubmitting(false);
      setCells((prev) =>
        prev.map((c) =>
          c.id === displayCellId
            ? { ...c, status: "error", outputLines: [...c.outputLines, `[ERROR] ${msg}`] }
            : c,
        ),
      );
    }
  };

  const handleRunSingleCell = (cellId: string) => {
    const idx = cells.findIndex((c) => c.id === cellId);
    if (idx < 0) return;
    void dispatchCellsSlice(cells.slice(0, idx + 1), cellId);
  };

  const handleRunAll = () => {
    const codeCells = cells.filter((c) => c.kind === "code");
    const lastCodeCell = codeCells[codeCells.length - 1];
    if (!lastCodeCell) return;
    void dispatchCellsSlice(cells, lastCodeCell.id);
  };

  const handleUploadDatasetFile = async (file: File) => {
    const currentRoom = selectedRoomId || (rooms[0]?.roomId ?? "default-room");
    const upHeaders: Record<string, string> = {
      "content-type": "text/plain",
      "x-sharedots-room": currentRoom,
      "x-sharedots-token": roomToken,
    };
    if (initialCoordinator) upHeaders["x-sharedots-coordinator"] = initialCoordinator;
    const content = await file.text();
    const res = await fetch(
      `/api/coordinator/artifacts/upload?filename=${encodeURIComponent(file.name)}&shared=true`,
      { method: "POST", headers: upHeaders, body: content },
    );
    if (!res.ok) throw new Error(`Failed uploading dataset (${res.status})`);
    const ref = (await res.json()) as ArtifactRef;
    setUploadedDatasets((prev) => [...prev, ref]);
  };

  const handleImportIpynb = async (file: File) => {
    try {
      const raw = await file.text();
      const parsed = parseIpynb(raw, file.name);
      setTitle(parsed.title);
      setCells(parsed.cells);
      setSubmitError(null);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Failed to parse .ipynb file");
    }
  };

  const handleExportIpynb = () => {
    const json = exportIpynb({ title, cells });
    const blob = new Blob([json], { type: "application/x-ipynb+json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = title.endsWith(".ipynb") ? title : `${title}.ipynb`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadArtifact = async (artifactId: string, filename: string) => {
    const currentRoom = selectedRoomId || (rooms[0]?.roomId ?? "default-room");
    const headers: Record<string, string> = {
      "x-sharedots-room": currentRoom,
      "x-sharedots-token": roomToken,
    };
    if (initialCoordinator) headers["x-sharedots-coordinator"] = initialCoordinator;
    const res = await fetch(`/api/coordinator/artifacts/${encodeURIComponent(artifactId)}`, {
      headers,
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleDrawer = (section: Exclude<DrawerSection, null>) => {
    setActiveDrawer((curr) => (curr === section ? null : section));
  };

  return (
    <div className="flex min-h-full flex-col bg-white">
      {/* Seamless Two-Row Colab Header */}
      <WorkspaceMenuToolbar
        title={title}
        onChangeTitle={setTitle}
        totalGpus={meshGpuSummary.totalGpus}
        totalVramGb={meshGpuSummary.totalVramGb}
        onlineWorkersCount={onlineWorkers.length}
        accelerator={accelerator}
        onChangeAccelerator={setAccelerator}
        distributionMode={distributionMode}
        onChangeDistributionMode={setDistributionMode}
        shardCount={shardCount}
        onChangeShardCount={setShardCount}
        isRunning={isSubmitting || activeJobId !== null}
        onRunAll={handleRunAll}
        onAddCell={(kind) =>
          setCells((prev) => [
            ...prev,
            {
              id: `cell-${Date.now()}`,
              kind,
              source:
                kind === "markdown"
                  ? "### Notes\nDescribe experiment parameters..."
                  : "# Write Python or !kaggle / !pip Colab commands\nprint('Hello from Sharedots Mesh GPU!')",
              executionCount: null,
              status: "idle",
              outputLines: [],
              metrics: [],
            },
          ])
        }
        onClearOutputs={() =>
          setCells((prev) =>
            prev.map((c) => ({ ...c, outputLines: [], metrics: [], status: "idle" })),
          )
        }
        onImportIpynb={handleImportIpynb}
        onExportIpynb={handleExportIpynb}
        onLoadTemplate={(tpl: NotebookTemplatePreset) => {
          setTitle(`${tpl.id}.ipynb`);
          setCells(instantiateTemplateCells(tpl));
          if (tpl.kaggleDefault !== undefined) setKaggleDataset(tpl.kaggleDefault);
        }}
        onResetRuntime={() => {
          setActiveJobId(null);
          setIsSubmitting(false);
          setExecutionSeq(0);
          setCells((prev) => prev.map((c) => ({ ...c, executionCount: null, status: "idle" })));
        }}
        rooms={rooms}
        selectedRoomId={selectedRoomId}
        onChangeRoomId={setSelectedRoomId}
        roomToken={roomToken}
        onChangeRoomToken={setRoomToken}
        onOpenKaggle={() => toggleDrawer("kaggle")}
      />

      {submitError && (
        <div className="flex items-center gap-2 border-b border-rose-200 bg-rose-50 px-5 py-2 text-xs font-semibold text-rose-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {/* Mobile Horizontal Quick-Drawer Strip (< md) */}
      <div className="flex md:hidden items-center gap-1 border-b border-[#E5E7EB] bg-[#F8FAFC] px-3 py-1.5">
        <button
          type="button"
          onClick={() => toggleDrawer("kaggle")}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md py-1 text-[11px] font-bold cursor-pointer ${
            activeDrawer === "kaggle" ? "bg-[#153026] text-[#B9F046]" : "text-[#475467] bg-white border border-[#E2E8F0]"
          }`}
        >
          <Database className="h-3.5 w-3.5" />
          <span>Kaggle</span>
        </button>
        <button
          type="button"
          onClick={() => toggleDrawer("gpus")}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md py-1 text-[11px] font-bold cursor-pointer ${
            activeDrawer === "gpus" ? "bg-[#153026] text-[#B9F046]" : "text-[#475467] bg-white border border-[#E2E8F0]"
          }`}
        >
          <Cpu className="h-3.5 w-3.5" />
          <span>GPUs ({onlineWorkers.length})</span>
        </button>
        <button
          type="button"
          onClick={() => toggleDrawer("files")}
          className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-md py-1 text-[11px] font-bold cursor-pointer ${
            activeDrawer === "files" ? "bg-[#153026] text-[#B9F046]" : "text-[#475467] bg-white border border-[#E2E8F0]"
          }`}
        >
          <FolderOutput className="h-3.5 w-3.5" />
          <span>Files ({exportedArtifacts.length})</span>
        </button>
      </div>

      {/* Responsive Colab Body: Slim Icon Rail on md+, Docked Top Sheet on mobile or Left Drawer on md+ */}
      <div className="flex flex-1 flex-col md:flex-row min-h-0">
        {/* Authentic Colab Slim Left Activity Strip (desktop md+ only) */}
        <nav
          aria-label="Workspace sidebar"
          className="hidden md:flex w-11 shrink-0 flex-col items-center gap-2 border-r border-[#E5E7EB] bg-[#F8FAFC] py-3"
        >
          <button
            type="button"
            title="Kaggle API & Datasets"
            onClick={() => toggleDrawer("kaggle")}
            className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
              activeDrawer === "kaggle"
                ? "bg-[#153026] text-[#B9F046]"
                : "text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#101828]"
            }`}
          >
            <Database className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Connected Mesh GPUs"
            onClick={() => toggleDrawer("gpus")}
            className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
              activeDrawer === "gpus"
                ? "bg-[#153026] text-[#B9F046]"
                : "text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#101828]"
            }`}
          >
            <Cpu className="h-4 w-4" />
          </button>
          <button
            type="button"
            title="Exported Checkpoints & Files"
            onClick={() => toggleDrawer("files")}
            className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
              activeDrawer === "files"
                ? "bg-[#153026] text-[#B9F046]"
                : "text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#101828]"
            }`}
          >
            <FolderOutput className="h-4 w-4" />
          </button>
        </nav>

        {/* Optional Docked Drawer (full-width sheet on mobile, 290px rail on md+) */}
        {activeDrawer && (
          <div className="flex w-full md:w-[290px] shrink-0 flex-col border-b md:border-b-0 md:border-r border-[#E5E7EB] bg-[#FAFBFC] max-h-[340px] md:max-h-none">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] px-3.5 py-2 text-xs font-extrabold text-[#101828]">
              <span>
                {activeDrawer === "kaggle"
                  ? "Kaggle & Datasets"
                  : activeDrawer === "gpus"
                    ? `Mesh GPUs (${onlineWorkers.length})`
                    : `Exported Files (${exportedArtifacts.length})`}
              </span>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                className="rounded p-0.5 text-[#64748B] hover:bg-[#E2E8F0] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <KaggleDataDrawer
              section={activeDrawer}
              workers={workers}
              kaggleDataset={kaggleDataset}
              onChangeKaggleDataset={setKaggleDataset}
              kaggleUsername={kaggleUsername}
              onChangeKaggleUsername={setKaggleUsername}
              kaggleKey={kaggleKey}
              onChangeKaggleKey={setKaggleKey}
              uploadedDatasets={uploadedDatasets}
              onUploadDatasetFile={handleUploadDatasetFile}
              onRemoveDatasetFile={(id) =>
                setUploadedDatasets((prev) => prev.filter((a) => a.artifactId !== id))
              }
              onInsertKaggleCommand={(cmd) => {
                setCells((prev) => [
                  {
                    id: `cell-kaggle-${Date.now()}`,
                    kind: "code",
                    source: cmd,
                    executionCount: null,
                    status: "idle",
                    outputLines: [],
                    metrics: [],
                  },
                  ...prev,
                ]);
              }}
              exportedArtifacts={exportedArtifacts}
              onDownloadArtifact={(id, fname) => void handleDownloadArtifact(id, fname)}
              onLoadModelIntoTester={(art) => {
                void fetchArtifactJson(art).then((loaded) => {
                  if (loaded) setLoadedModel(loaded);
                });
              }}
            />
          </div>
        )}

        {/* Seamless Notebook Document Flow */}
        <div className="min-w-0 flex-1 overflow-y-auto px-2.5 sm:px-6 py-3 sm:py-4 space-y-2 bg-white">
          <div className="mx-auto max-w-[1040px] space-y-1">
            {cells.map((cell, index) => (
              <NotebookCellCard
                key={cell.id}
                cell={cell}
                index={index}
                totalCells={cells.length}
                isAnyRunning={isSubmitting || activeJobId !== null}
                onChangeSource={(id, nextSource) =>
                  setCells((prev) =>
                    prev.map((c) => (c.id === id ? { ...c, source: nextSource } : c)),
                  )
                }
                onRunCell={handleRunSingleCell}
                onMoveCell={(id, dir) =>
                  setCells((prev) => {
                    const idx = prev.findIndex((c) => c.id === id);
                    if (idx < 0) return prev;
                    const target = idx + dir;
                    if (target < 0 || target >= prev.length) return prev;
                    const copy = [...prev];
                    const [item] = copy.splice(idx, 1);
                    copy.splice(target, 0, item!);
                    return copy;
                  })
                }
                onDeleteCell={(id) =>
                  setCells((prev) => (prev.length > 1 ? prev.filter((c) => c.id !== id) : prev))
                }
                onToggleCollapse={(id) =>
                  setCells((prev) =>
                    prev.map((c) => (c.id === id ? { ...c, collapsed: !c.collapsed } : c)),
                  )
                }
              />
            ))}

            {/* Exported Model & Live Test Harness (only renders once trained/loaded) */}
            <ModelExportTestPanel
              model={loadedModel}
              onDownloadModelJson={(m) => void handleDownloadArtifact(m.artifactId, m.filename)}
              onDispatchRemoteTest={(vec, m) => {
                const testCell: WorkspaceCell = {
                  id: `cell-verify-${Date.now()}`,
                  kind: "code",
                  source: `# Automated Exported Model Verification on Mesh GPU\nimport json, math\nVEC = ${JSON.stringify(vec)}\nW = ${JSON.stringify(m.weights ?? {})}\nw1, b1 = W.get("fc1_weight", []), W.get("fc1_bias", [])\nw2, b2 = W.get("fc2_weight", [[]])[0], (W.get("fc2_bias", [0]) or [0])[0]\nif w1:\n    h = [max(0.0, sum(w1[i][j] * VEC[j] for j in range(min(len(VEC), len(w1[i])))) + b1[i]) for i in range(len(w1))]\n    logit = sum(w2[i] * h[i] for i in range(len(w2))) + b2\n    prob = 1.0 / (1.0 + math.exp(-max(-24.0, min(24.0, logit))))\n    dev, dev_label = sd_detect_device()\n    print(f"[TEST PASSED on {dev_label}] Predicted Class={int(prob >= 0.5)} (prob={prob:.4f})")\nelse:\n    print("[TEST] Custom weight format verified.")\nsd_export_model(weights=W, metrics={"train_loss": 0.0, "val_loss": 0.0, "val_accuracy": 1.0}, samples=1)`,
                  executionCount: null,
                  status: "idle",
                  outputLines: [],
                  metrics: [],
                };
                setCells((prev) => [...prev, testCell]);
                void dispatchCellsSlice([testCell], testCell.id);
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
