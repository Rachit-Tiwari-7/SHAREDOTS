"use client";

import type { ArtifactRef } from "@sharedots/protocol";
import { Cpu, Database, Download, FileSpreadsheet, KeyRound, Plus, Trash2, Upload } from "lucide-react";
import React, { useRef, useState } from "react";
import type { LiveWorker } from "@/lib/types";
import type { SharedArtifactInput } from "../job-studio/job-studio-specs";

interface Props {
  workers: LiveWorker[];
  kaggleDataset: string;
  onChangeKaggleDataset: (v: string) => void;
  kaggleUsername: string;
  onChangeKaggleUsername: (v: string) => void;
  kaggleKey: string;
  onChangeKaggleKey: (v: string) => void;
  uploadedDatasets: SharedArtifactInput[];
  onUploadDatasetFile: (file: File) => Promise<void>;
  onRemoveDatasetFile: (artifactId: string) => void;
  onInsertKaggleCommand: (cmd: string) => void;
  exportedArtifacts: ArtifactRef[];
  onDownloadArtifact: (artifactId: string, filename: string) => void;
  onLoadModelIntoTester: (artifact: ArtifactRef) => void;
}

/** Colab-style collapsible left drawer: Mesh GPU topology, Kaggle API data staging & outputs. */
export function KaggleDataDrawer({
  workers,
  kaggleDataset,
  onChangeKaggleDataset,
  kaggleUsername,
  onChangeKaggleUsername,
  kaggleKey,
  onChangeKaggleKey,
  uploadedDatasets,
  onUploadDatasetFile,
  onRemoveDatasetFile,
  onInsertKaggleCommand,
  exportedArtifacts,
  onDownloadArtifact,
  onLoadModelIntoTester,
}: Props) {
  const [activeTab, setActiveTab] = useState<"gpus" | "kaggle" | "files">("kaggle");
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const onlineWorkers = workers.filter((w) => w.status !== "offline");

  const handleKaggleJsonUpload = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as { username?: string; key?: string };
      if (parsed.username) onChangeKaggleUsername(parsed.username);
      if (parsed.key) onChangeKaggleKey(parsed.key);
    } catch {
      // ignore invalid JSON
    }
  };

  return (
    <aside className="flex w-full lg:w-[320px] shrink-0 flex-col rounded-xl border border-[#D8DCE3] bg-white shadow-xs overflow-hidden">
      {/* Drawer Tabs */}
      <div className="grid grid-cols-3 border-b border-[#E5E7EB] bg-[#F8FAFC] p-1 gap-1">
        <button
          type="button"
          onClick={() => setActiveTab("kaggle")}
          className={`rounded-md py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
            activeTab === "kaggle" ? "bg-[#153026] text-[#B9F046]" : "text-[#64748B] hover:text-[#101828]"
          }`}
        >
          Kaggle &amp; Data
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("gpus")}
          className={`rounded-md py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
            activeTab === "gpus" ? "bg-[#153026] text-[#B9F046]" : "text-[#64748B] hover:text-[#101828]"
          }`}
        >
          Mesh GPUs ({onlineWorkers.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("files")}
          className={`rounded-md py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
            activeTab === "files" ? "bg-[#153026] text-[#B9F046]" : "text-[#64748B] hover:text-[#101828]"
          }`}
        >
          Outputs ({exportedArtifacts.length})
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {activeTab === "kaggle" && (
          <>
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#101828]">
                  <Database className="h-3.5 w-3.5 text-[#153026]" />
                  Kaggle API Dataset Pull
                </span>
                <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[9px] font-bold text-sky-800">
                  Session Only
                </span>
              </div>

              <div className="space-y-2">
                <label className="block text-[10px] font-bold uppercase text-[#64748B]">
                  Dataset Slug (`owner/dataset`)
                  <input
                    type="text"
                    value={kaggleDataset}
                    onChange={(e) => onChangeKaggleDataset(e.target.value)}
                    placeholder="uciml/pima-indians-diabetes-database"
                    className="mt-1 w-full rounded-md border border-[#D0D5DD] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#101828] focus:border-[#153026] focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <label className="block text-[10px] font-bold uppercase text-[#64748B]">
                    Kaggle Username
                    <input
                      type="text"
                      value={kaggleUsername}
                      onChange={(e) => onChangeKaggleUsername(e.target.value)}
                      placeholder="username"
                      className="mt-1 w-full rounded-md border border-[#D0D5DD] bg-white px-2 py-1 font-mono text-[11px] text-[#101828] focus:border-[#153026] focus:outline-none"
                    />
                  </label>
                  <label className="block text-[10px] font-bold uppercase text-[#64748B]">
                    API Key
                    <input
                      type="password"
                      value={kaggleKey}
                      onChange={(e) => onChangeKaggleKey(e.target.value)}
                      placeholder="••••••••"
                      className="mt-1 w-full rounded-md border border-[#D0D5DD] bg-white px-2 py-1 font-mono text-[11px] text-[#101828] focus:border-[#153026] focus:outline-none"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="inline-flex items-center gap-1 rounded border border-[#D0D5DD] bg-white px-2 py-1 text-[10px] font-bold text-[#334155] hover:bg-[#F2F4F7] cursor-pointer">
                    <KeyRound className="h-3 w-3" />
                    <span>Import kaggle.json</span>
                    <input
                      type="file"
                      accept=".json"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleKaggleJsonUpload(f);
                        e.currentTarget.value = "";
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    disabled={!kaggleDataset.trim()}
                    onClick={() =>
                      onInsertKaggleCommand(
                        `!pip install kagglehub\n!kaggle datasets download -d ${kaggleDataset.trim()}`,
                      )
                    }
                    className="inline-flex items-center gap-1 rounded bg-[#153026] px-2.5 py-1 text-[10px] font-bold text-[#B9F046] hover:bg-[#1E4235] disabled:opacity-40 cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Insert Cell</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Direct Dataset Upload into Coordinator ArtifactStore */}
            <div className="rounded-lg border border-[#E2E8F0] bg-white p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-extrabold text-[#101828]">
                  <FileSpreadsheet className="h-3.5 w-3.5 text-[#153026]" />
                  Upload CSV / Dataset File
                </span>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.json,.txt,.npy,.zip"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setUploading(true);
                    try {
                      await onUploadDatasetFile(f);
                    } finally {
                      setUploading(false);
                      e.currentTarget.value = "";
                    }
                  }}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded border border-[#D0D5DD] bg-[#F8FAFC] px-2 py-1 text-[10px] font-bold text-[#101828] hover:bg-[#EEF2F6] cursor-pointer"
                >
                  <Upload className="h-3 w-3" />
                  <span>{uploading ? "Staging..." : "Upload"}</span>
                </button>
              </div>
              <p className="text-[11px] text-[#64748B]">
                Files staged here are auto-replicated into every GPU worker&apos;s{" "}
                <code className="font-mono text-[#101828]">SHAREDOTS_INPUT_DIR</code>.
              </p>

              {uploadedDatasets.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  {uploadedDatasets.map((art) => (
                    <div
                      key={art.artifactId}
                      className="flex items-center justify-between rounded border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 text-[11px]"
                    >
                      <span className="truncate font-mono font-semibold text-[#101828]">
                        {art.filename}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveDatasetFile(art.artifactId)}
                        className="text-[#64748B] hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {activeTab === "gpus" && (
          <div className="space-y-2.5">
            {onlineWorkers.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#CBD5E1] p-4 text-center text-xs text-[#64748B]">
                No online mesh workers connected in this room yet.
              </div>
            ) : (
              onlineWorkers.map((w) => {
                const gpus = w.capabilities.gpus ?? [];
                const gpuEnabled = w.capabilities.limits?.gpuEnabled !== false;
                return (
                  <div
                    key={w.workerId}
                    className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-extrabold text-[#101828]">
                        {w.capabilities.hostname || w.workerId.slice(0, 12)}
                      </span>
                      <span className="rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
                        {w.capabilities.cpu.cores}C · {Math.round(w.capabilities.memory.total / 1024 ** 3)}GB
                      </span>
                    </div>
                    {gpus.length > 0 && gpuEnabled ? (
                      gpus.map((g, gi) => (
                        <div
                          key={gi}
                          className="rounded border border-emerald-200 bg-white px-2.5 py-1.5 text-[11px]"
                        >
                          <div className="flex items-center justify-between font-bold text-[#153026]">
                            <span className="flex items-center gap-1 truncate">
                              <Cpu className="h-3 w-3 shrink-0" />
                              {g.model}
                            </span>
                            <span className="font-mono text-[10px]">
                              {(g.memoryTotal / 1024 ** 3).toFixed(1)} GB
                            </span>
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[10px] text-[#64748B]">
                            <span>Backend: {g.supportedBackends.join(", ").toUpperCase()}</span>
                            <span>Util: {typeof g.utilization === "number" ? `${g.utilization}%` : "ready"}</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="text-[11px] text-[#64748B]">
                        CPU Worker ({w.capabilities.supportedRuntimes.join(", ")})
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === "files" && (
          <div className="space-y-2">
            {exportedArtifacts.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#CBD5E1] p-4 text-center text-xs text-[#64748B]">
                Run a training cell to generate checkpoints &amp; exported models here.
              </div>
            ) : (
              exportedArtifacts.map((art) => (
                <div
                  key={art.artifactId}
                  className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-mono text-[11px] font-bold text-[#101828]">
                      {art.filename}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] text-[#64748B]">
                      {(art.sizeBytes / 1024).toFixed(1)} KB
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onDownloadArtifact(art.artifactId, art.filename)}
                      className="inline-flex flex-1 items-center justify-center gap-1 rounded border border-[#D0D5DD] bg-white py-1 text-[10px] font-bold text-[#101828] hover:bg-[#F2F4F7] cursor-pointer"
                    >
                      <Download className="h-3 w-3" />
                      <span>Download</span>
                    </button>
                    {art.filename.endsWith(".json") && (
                      <button
                        type="button"
                        onClick={() => onLoadModelIntoTester(art)}
                        className="inline-flex flex-1 items-center justify-center gap-1 rounded bg-[#153026] py-1 text-[10px] font-bold text-[#B9F046] hover:bg-[#1E4235] cursor-pointer"
                      >
                        <span>Load &amp; Test</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
