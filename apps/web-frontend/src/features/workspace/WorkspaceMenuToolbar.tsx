"use client";

import {
  ChevronDown,
  Code2,
  Cpu,
  Database,
  Download,
  Key,
  Layers,
  Loader2,
  Play,
  RotateCcw,
  Trash2,
  Type,
  Upload,
} from "lucide-react";
import React, { useRef, useState } from "react";
import type { RoomSummary } from "@/lib/types";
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
  rooms: RoomSummary[];
  selectedRoomId: string;
  onChangeRoomId: (roomId: string) => void;
  roomToken: string;
  onChangeRoomToken: (token: string) => void;
  onOpenKaggle: () => void;
}

/** Seamless two-line Colab top header & toolbar integrated flush into the Workspace canvas. */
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
  rooms,
  selectedRoomId,
  onChangeRoomId,
  roomToken,
  onChangeRoomToken,
  onOpenKaggle,
}: Props) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [roomOpen, setRoomOpen] = useState(false);

  return (
    <header className="relative border-b border-[#E5E7EB] bg-white">
      {/* Line 1: Notebook Title, Quick Room Auth Popover & Mesh GPU Status */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-b border-[#F1F5F9]">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-[#153026] text-[#B9F046] font-mono text-[10px] font-black">
            .py
          </span>
          <input
            type="text"
            value={title}
            onChange={(e) => onChangeTitle(e.target.value)}
            aria-label="Notebook title"
            className="min-w-[180px] sm:min-w-[260px] rounded px-1.5 py-0.5 text-sm font-bold text-[#101828] hover:bg-[#F8FAFC] focus:bg-[#F8FAFC] focus:outline-none"
          />

          <div className="relative">
            <button
              type="button"
              onClick={() => setRoomOpen((v) => !v)}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[11px] font-mono font-semibold text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#101828] cursor-pointer"
            >
              <Key className="h-3 w-3" />
              <span>{selectedRoomId || "default-room"}</span>
              <ChevronDown className="h-3 w-3" />
            </button>

            {roomOpen && (
              <div className="absolute left-0 top-full z-30 mt-1 w-64 rounded-lg border border-[#D8DCE3] bg-white p-3 shadow-lg space-y-2.5">
                <label className="block text-[10px] font-bold uppercase text-[#64748B]">
                  Room
                  <select
                    value={selectedRoomId}
                    onChange={(e) => onChangeRoomId(e.target.value)}
                    className="mt-1 w-full rounded border border-[#D0D5DD] bg-[#F8FAFC] px-2 py-1 font-mono text-xs font-bold text-[#101828]"
                  >
                    {rooms.length === 0 ? (
                      <option value="default-room">default-room</option>
                    ) : (
                      rooms.map((r) => (
                        <option key={r.roomId} value={r.roomId}>
                          {r.name ? `${r.name} (${r.roomId})` : r.roomId}
                        </option>
                      ))
                    )}
                  </select>
                </label>
                <label className="block text-[10px] font-bold uppercase text-[#64748B]">
                  Room Secret
                  <input
                    type="password"
                    value={roomToken}
                    onChange={(e) => onChangeRoomToken(e.target.value)}
                    className="mt-1 w-full rounded border border-[#D0D5DD] bg-[#F8FAFC] px-2 py-1 font-mono text-xs text-[#101828]"
                  />
                </label>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenKaggle}
            className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold text-[#334155] hover:bg-[#F1F5F9] cursor-pointer"
          >
            <Database className="h-3.5 w-3.5 text-[#153026]" />
            <span>Kaggle API</span>
          </button>

          <div
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-mono text-[11px] font-bold ${
              totalGpus > 0
                ? "bg-emerald-50 text-emerald-900"
                : "bg-[#F8FAFC] text-[#475467]"
            }`}
            title="Aggregated GPU hardware across connected online mesh nodes"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                totalGpus > 0 ? "bg-emerald-500 animate-pulse" : "bg-amber-500"
              }`}
            />
            <Cpu className="h-3.5 w-3.5" />
            <span>
              {totalGpus > 0
                ? `${totalGpus} GPU${totalGpus > 1 ? "s" : ""} · ${totalVramGb.toFixed(1)} GB VRAM`
                : `${onlineWorkersCount} Peer${onlineWorkersCount === 1 ? "" : "s"} · CPU`}
            </span>
          </div>
        </div>
      </div>

      {/* Line 2: Clean Inline Action Bar (Zero Box Clutter) */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-1.5 bg-[#FAFBFC]">
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => onAddCell("code")}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-[#101828] hover:bg-[#E2E8F0]/60 cursor-pointer"
          >
            <Code2 className="h-3.5 w-3.5 text-[#153026]" />
            <span>+ Code</span>
          </button>
          <button
            type="button"
            onClick={() => onAddCell("markdown")}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-[#475467] hover:bg-[#E2E8F0]/60 cursor-pointer"
          >
            <Type className="h-3.5 w-3.5" />
            <span>+ Text</span>
          </button>

          <span className="mx-1 h-4 w-px bg-[#E2E8F0]" />

          <div className="relative inline-flex items-center">
            <select
              aria-label="Load starter notebook template"
              defaultValue=""
              onChange={(e) => {
                const tpl = WORKSPACE_TEMPLATES.find((t) => t.id === e.target.value);
                if (tpl) onLoadTemplate(tpl);
                e.currentTarget.value = "";
              }}
              className="appearance-none rounded bg-transparent pl-2 pr-6 py-1 text-xs font-semibold text-[#334155] hover:bg-[#E2E8F0]/60 cursor-pointer focus:outline-none"
            >
              <option value="" disabled>
                Templates
              </option>
              {WORKSPACE_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-1.5 h-3.5 w-3.5 text-[#64748B]" />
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
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-[#475467] hover:bg-[#E2E8F0]/60 cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import</span>
          </button>
          <button
            type="button"
            onClick={onExportIpynb}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-[#475467] hover:bg-[#E2E8F0]/60 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export</span>
          </button>
          <button
            type="button"
            onClick={onClearOutputs}
            title="Clear all outputs"
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-[#64748B] hover:bg-[#E2E8F0]/60 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onResetRuntime}
            title="Restart runtime"
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold text-[#64748B] hover:bg-[#E2E8F0]/60 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <Layers className="h-3.5 w-3.5 text-[#64748B]" />
          <select
            aria-label="Mesh distribution strategy"
            value={distributionMode}
            onChange={(e) => onChangeDistributionMode(e.target.value as MeshDistributionMode)}
            className="rounded px-1.5 py-0.5 font-semibold text-[#101828] hover:bg-[#E2E8F0]/60 focus:outline-none cursor-pointer"
          >
            <option value="fedavg">Data-Parallel (FedAvg)</option>
            <option value="sweep">Hyperparam Sweep</option>
            <option value="single">Single Node</option>
          </select>
          <select
            aria-label="Hardware runtime target"
            value={accelerator}
            onChange={(e) => onChangeAccelerator(e.target.value as AcceleratorTarget)}
            className="rounded px-1.5 py-0.5 font-semibold text-[#153026] hover:bg-[#E2E8F0]/60 focus:outline-none cursor-pointer"
          >
            <option value="mesh-gpu">Pool All GPUs</option>
            <option value="single-gpu">Best GPU</option>
            <option value="cpu">CPU Only</option>
          </select>
          <label className="flex items-center gap-1 text-[#64748B] font-semibold">
            <span>Shards</span>
            <input
              type="number"
              min={1}
              max={16}
              value={distributionMode === "single" ? 1 : shardCount}
              disabled={distributionMode === "single"}
              onChange={(e) => onChangeShardCount(Math.max(1, Math.min(16, Number(e.target.value) || 1)))}
              className="w-9 rounded border border-[#D0D5DD] bg-white px-1 py-0.5 text-center font-mono text-[11px] font-bold text-[#101828]"
            />
          </label>

          <button
            type="button"
            disabled={isRunning}
            onClick={onRunAll}
            className="ml-1 inline-flex items-center gap-1.5 rounded-md bg-[#153026] px-3 py-1 text-xs font-extrabold text-[#B9F046] hover:bg-[#1E4235] disabled:opacity-60 cursor-pointer"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Running...</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Run All</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
