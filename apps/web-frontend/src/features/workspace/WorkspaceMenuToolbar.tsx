"use client";

import {
  ChevronDown,
  Code2,
  Cpu,
  Download,
  FilePlus2,
  FolderOpen,
  Layers,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from "lucide-react";
import React, { useRef } from "react";
import type { AcceleratorTarget, MeshDistributionMode } from "./colabParser";
import { WORKSPACE_TEMPLATES, type NotebookTemplatePreset } from "./notebookTemplates";

interface Props {
  title: string;
  onChangeTitle: (next: string) => void;
  totalGpus: number;
  totalVramGb: number;
  onlineWorkersCount: number;
  accelerator: AcceleratorTarget;
  onChangeAccelerator: (acc: AcceleratorTarget) => void;
  distributionMode: MeshDistributionMode;
  onChangeDistributionMode: (mode: MeshDistributionMode) => void;
  shardCount: number;
  onChangeShardCount: (n: number) => void;
  isRunning: boolean;
  onRunAll: () => void;
  onAddCell: (kind: "code" | "markdown") => void;
  onClearOutputs: () => void;
  onImportIpynb: (file: File) => void;
  onExportIpynb: () => void;
  onLoadTemplate: (template: NotebookTemplatePreset) => void;
  onResetRuntime: () => void;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
}

/** Authentic Google Colab-style menu & runtime strip styled for Sharedots Control Plane. */
export function WorkspaceMenuToolbar({
  title,
  onChangeTitle,
  totalGpus,
  totalVramGb,
  onlineWorkersCount,
  accelerator,
  onChangeAccelerator,
  distributionMode,
  onChangeDistributionMode,
  shardCount,
  onChangeShardCount,
  isRunning,
  onRunAll,
  onAddCell,
  onClearOutputs,
  onImportIpynb,
  onExportIpynb,
  onLoadTemplate,
  onResetRuntime,
  drawerOpen,
  onToggleDrawer,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="rounded-xl border border-[#D8DCE3] bg-white shadow-xs overflow-hidden">
      {/* Row 1: Notebook Title, File Actions & Connected Mesh GPU Runtime Badge */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E7EB] bg-[#F8FAFC] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#153026] text-[#B9F046] font-mono text-xs font-black">
            .py
          </span>
          <input
            type="text"
            value={title}
            onChange={(e) => onChangeTitle(e.target.value)}
            aria-label="Notebook title"
            className="min-w-[180px] sm:min-w-[260px] rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-bold text-[#101828] hover:border-[#D0D5DD] focus:border-[#153026] focus:bg-white focus:outline-none"
          />
          <span className="hidden md:inline-flex items-center rounded bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-bold text-[#153026] border border-[#A7F3D0]">
            Colab Compatible
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Live Mesh GPU Hardware Status Pill */}
          <div
            className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
              totalGpus > 0
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-amber-200 bg-amber-50 text-amber-900"
            }`}
            title="Aggregated GPU resources across all connected online mesh nodes"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                totalGpus > 0 ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
              }`}
            />
            <Cpu className="h-3.5 w-3.5" />
            <span className="font-mono text-[11px] font-bold">
              {totalGpus > 0
                ? `${totalGpus} Mesh GPU${totalGpus > 1 ? "s" : ""} · ${totalVramGb.toFixed(1)} GB VRAM`
                : `${onlineWorkersCount} CPU Node${onlineWorkersCount === 1 ? "" : "s"} (No GPU reported)`}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleDrawer}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
              drawerOpen
                ? "border-[#153026] bg-[#153026] text-[#B9F046]"
                : "border-[#D0D5DD] bg-white text-[#334155] hover:bg-[#F2F4F7]"
            }`}
          >
            <FolderOpen className="h-3.5 w-3.5" />
            <span>Kaggle &amp; Files</span>
          </button>
        </div>
      </div>

      {/* Row 2: Colab Action Toolbar (+Code, +Text, Templates, Distribute Mode, Run All, Export) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-white">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onAddCell("code")}
            className="inline-flex items-center gap-1 rounded-md border border-[#D0D5DD] bg-[#F8FAFC] px-2.5 py-1 text-xs font-bold text-[#101828] hover:bg-[#EEF2F6] cursor-pointer"
          >
            <Code2 className="h-3.5 w-3.5 text-[#153026]" />
            <span>+ Code</span>
          </button>

          <button
            type="button"
            onClick={() => onAddCell("markdown")}
            className="inline-flex items-center gap-1 rounded-md border border-[#D0D5DD] bg-[#F8FAFC] px-2.5 py-1 text-xs font-bold text-[#101828] hover:bg-[#EEF2F6] cursor-pointer"
          >
            <Type className="h-3.5 w-3.5 text-[#475467]" />
            <span>+ Text</span>
          </button>

          <div className="relative inline-flex items-center">
            <select
              aria-label="Load starter notebook template"
              defaultValue=""
              onChange={(e) => {
                const tpl = WORKSPACE_TEMPLATES.find((t) => t.id === e.target.value);
                if (tpl) onLoadTemplate(tpl);
                e.currentTarget.value = "";
              }}
              className="appearance-none rounded-md border border-[#D0D5DD] bg-white pl-2.5 pr-7 py-1 text-xs font-bold text-[#334155] hover:bg-[#F8FAFC] cursor-pointer focus:outline-none focus:border-[#153026]"
            >
              <option value="" disabled>
                Templates...
              </option>
              {WORKSPACE_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-[#64748B]" />
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".ipynb,application/json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportIpynb(file);
              e.currentTarget.value = "";
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-md border border-[#D0D5DD] bg-white px-2.5 py-1 text-xs font-semibold text-[#475467] hover:bg-[#F8FAFC] cursor-pointer"
            title="Import Google Colab .ipynb notebook"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import .ipynb</span>
          </button>

          <button
            type="button"
            onClick={onExportIpynb}
            className="inline-flex items-center gap-1 rounded-md border border-[#D0D5DD] bg-white px-2.5 py-1 text-xs font-semibold text-[#475467] hover:bg-[#F8FAFC] cursor-pointer"
            title="Download notebook as .ipynb"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export .ipynb</span>
          </button>

          <button
            type="button"
            onClick={onClearOutputs}
            className="inline-flex items-center gap-1 rounded-md border border-transparent px-2 py-1 text-xs font-semibold text-[#64748B] hover:bg-[#F2F4F7] hover:text-[#101828] cursor-pointer"
            title="Clear all cell outputs"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Clear</span>
          </button>

          <button
            type="button"
            onClick={onResetRuntime}
            className="inline-flex items-center gap-1 rounded-md border border-transparent px-2 py-1 text-xs font-semibold text-[#64748B] hover:bg-[#F2F4F7] hover:text-[#101828] cursor-pointer"
            title="Reset execution counters"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Right: Multi-GPU Distribution Selector + Run All */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-2 py-1 text-[11px]">
            <Layers className="h-3.5 w-3.5 text-[#153026]" />
            <select
              aria-label="Mesh distribution strategy"
              value={distributionMode}
              onChange={(e) => onChangeDistributionMode(e.target.value as MeshDistributionMode)}
              className="bg-transparent font-bold text-[#101828] focus:outline-none cursor-pointer"
            >
              <option value="fedavg">Data-Parallel (FedAvg Sync)</option>
              <option value="sweep">Hyperparameter Sweep</option>
              <option value="single">Single Best GPU</option>
            </select>
            <span className="text-[#CBD5E1]">|</span>
            <select
              aria-label="Hardware runtime target"
              value={accelerator}
              onChange={(e) => onChangeAccelerator(e.target.value as AcceleratorTarget)}
              className="bg-transparent font-bold text-[#153026] focus:outline-none cursor-pointer"
            >
              <option value="mesh-gpu">Pool All GPUs</option>
              <option value="single-gpu">Best GPU</option>
              <option value="cpu">CPU Only</option>
            </select>
            <span className="text-[#CBD5E1]">|</span>
            <label className="flex items-center gap-1 text-[#475467] font-semibold">
              <span>Shards:</span>
              <input
                type="number"
                min={1}
                max={16}
                value={distributionMode === "single" ? 1 : shardCount}
                disabled={distributionMode === "single"}
                onChange={(e) => onChangeShardCount(Math.max(1, Math.min(16, Number(e.target.value) || 1)))}
                className="w-10 rounded border border-[#D0D5DD] bg-white px-1 py-0.5 text-center font-mono text-[11px] font-bold text-[#101828]"
              />
            </label>
          </div>

          <button
            type="button"
            disabled={isRunning}
            onClick={onRunAll}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#153026] px-3.5 py-1.5 text-xs font-extrabold text-[#B9F046] hover:bg-[#1E4235] disabled:opacity-60 transition-colors cursor-pointer shadow-xs"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Distributing...</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Run All on Mesh</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
