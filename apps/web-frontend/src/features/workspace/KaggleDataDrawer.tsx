"use client";

import type { ArtifactRef } from "@sharedots/protocol";
import { Cpu, Download, FileSpreadsheet, KeyRound, Plus, Trash2, Upload } from "lucide-react";
import React, { useRef, useState } from "react";
import type { LiveWorker } from "@/lib/types";
import type { SharedArtifactInput } from "../job-studio/job-studio-specs";

interface Props {
  section: "kaggle" | "gpus" | "files";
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

/** Flush full-height drawer content controlled by the slim Colab activity rail. */
export function KaggleDataDrawer({
  section,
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
    <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
      {section === "kaggle" && (
        <>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                Kaggle API Loader
              </span>
              <span className="text-[10px] font-semibold text-sky-700">Session Only</span>
            </div>

            <label className="block text-[11px] font-semibold text-[#334155]">
              Dataset Slug
              <input
                type="text"
                value={kaggleDataset}
                onChange={(e) => onChangeKaggleDataset(e.target.value)}
                placeholder="uciml/pima-indians-diabetes-database"
                className="mt-1 w-full rounded border border-[#D0D5DD] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#101828] focus:border-[#153026] focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-[11px] font-semibold text-[#334155]">
                Username
                <input
                  type="text"
                  value={kaggleUsername}
                  onChange={(e) => onChangeKaggleUsername(e.target.value)}
                  placeholder="username"
                  className="mt-1 w-full rounded border border-[#D0D5DD] bg-white px-2 py-1 font-mono text-[11px] text-[#101828] focus:border-[#153026] focus:outline-none"
                />
              </label>
              <label className="block text-[11px] font-semibold text-[#334155]">
                API Key
                <input
                  type="password"
                  value={kaggleKey}
                  onChange={(e) => onChangeKaggleKey(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1 w-full rounded border border-[#D0D5DD] bg-white px-2 py-1 font-mono text-[11px] text-[#101828] focus:border-[#153026] focus:outline-none"
                />
              </label>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <label className="inline-flex items-center gap-1 rounded border border-[#D0D5DD] bg-white px-2 py-1 text-[10px] font-bold text-[#334155] hover:bg-[#F2F4F7] cursor-pointer">
                <KeyRound className="h-3 w-3" />
                <span>kaggle.json</span>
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

          <hr className="border-[#E5E7EB]" />

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#64748B]">
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Local CSV Stage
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
                className="inline-flex items-center gap-1 rounded border border-[#D0D5DD] bg-white px-2 py-1 text-[10px] font-bold text-[#101828] hover:bg-[#F2F4F7] cursor-pointer"
              >
                <Upload className="h-3 w-3" />
                <span>{uploading ? "Staging..." : "Upload"}</span>
              </button>
            </div>
            <p className="text-[11px] text-[#64748B]">
              Synced automatically into each GPU worker&apos;s <code className="font-mono">SHAREDOTS_INPUT_DIR</code>.
            </p>

            {uploadedDatasets.map((art) => (
              <div
                key={art.artifactId}
                className="flex items-center justify-between border-b border-[#E5E7EB] py-1.5 text-[11px]"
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
        </>
      )}

      {section === "gpus" && (
        <div className="space-y-2.5">
          {onlineWorkers.length === 0 ? (
            <p className="text-xs text-[#64748B]">No online mesh workers connected yet.</p>
          ) : (
            onlineWorkers.map((w) => {
              const gpus = w.capabilities.gpus ?? [];
              const gpuEnabled = w.capabilities.limits?.gpuEnabled !== false;
              return (
                <div key={w.workerId} className="border-b border-[#E5E7EB] pb-2.5 space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-[#101828]">
                    <span className="truncate">{w.capabilities.hostname || w.workerId.slice(0, 12)}</span>
                    <span className="font-mono text-[10px] text-emerald-700">
                      {w.capabilities.cpu.cores}C · {Math.round(w.capabilities.memory.total / 1024 ** 3)}GB
                    </span>
                  </div>
                  {gpus.length > 0 && gpuEnabled ? (
                    gpus.map((g, gi) => (
                      <div key={gi} className="text-[11px] text-[#153026] font-mono flex items-center justify-between">
                        <span className="flex items-center gap-1 truncate">
                          <Cpu className="h-3 w-3 shrink-0" />
                          {g.model}
                        </span>
                        <span>{(g.memoryTotal / 1024 ** 3).toFixed(1)}G</span>
                      </div>
                    ))
                  ) : (
                    <div className="text-[11px] text-[#64748B]">
                      CPU ({w.capabilities.supportedRuntimes.join(", ")})
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {section === "files" && (
        <div className="space-y-2">
          {exportedArtifacts.length === 0 ? (
            <p className="text-xs text-[#64748B]">
              Run a training cell to inspect or download exported model weights.
            </p>
          ) : (
            exportedArtifacts.map((art) => (
              <div key={art.artifactId} className="border-b border-[#E5E7EB] pb-2 space-y-1.5">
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
                      <span>Test</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
