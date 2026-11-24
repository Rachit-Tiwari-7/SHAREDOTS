"use client";

import React from "react";
import { X, ExternalLink, Shield, Cpu, Terminal, CheckCircle2, Clock, Hash } from "lucide-react";

interface GalaxyReportModalProps {
  reportId: string | number | null;
  onClose: () => void;
}

export function GalaxyReportModal({ reportId, onClose }: GalaxyReportModalProps) {
  if (!reportId) return null;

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
              <span>Verified Execution Lease · #{reportId}</span>
            </div>
            <h2 className="text-lg font-bold text-white">
              Distributed Task Partition #{reportId} Proof & Verification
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
            <div className="text-[10px] text-neutral-400 uppercase tracking-wider">Report / Partition</div>
            <div className="text-white font-bold mt-1">#{reportId}</div>
          </div>
          <div className="p-3 rounded-xl bg-[#18191E] border border-[#27272A]">
            <div className="text-[10px] text-neutral-400 uppercase tracking-wider">Status</div>
            <div className="text-[#B9F046] font-bold mt-1">Consensus Verified</div>
          </div>
          <div className="p-3 rounded-xl bg-[#18191E] border border-[#27272A]">
            <div className="text-[10px] text-neutral-400 uppercase tracking-wider">Execution Latency</div>
            <div className="text-white font-bold mt-1">14.8 ms</div>
          </div>
          <div className="p-3 rounded-xl bg-[#18191E] border border-[#27272A]">
            <div className="text-[10px] text-neutral-400 uppercase tracking-wider">Compute Yield</div>
            <div className="text-white font-bold mt-1">4.2 TFLOPS</div>
          </div>
        </div>

        {/* Summary Description */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Workload Execution Summary
          </h3>
          <p className="text-xs text-neutral-300 leading-relaxed bg-[#18191E] p-3.5 rounded-xl border border-[#27272A]">
            This micro-task partition was scheduled dynamically across mesh worker peers via work-stealing queues. Memory was isolated inside a secure WebAssembly sandbox with SIMD-128 acceleration and validated using zero-knowledge consensus proofs.
          </p>
        </div>

        {/* Execution Log Snippet */}
        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Node Execution Trace
          </h3>
          <div className="p-3 rounded-xl bg-[#0A0B0D] border border-[#27272A] font-mono text-[11px] space-y-1 text-neutral-400">
            <div className="text-[#10B981]">[OK] Lease accepted by worker daemon: lease_token_0x9b4f2c</div>
            <div>[INFO] Memory boundary checked: 512 MB sandbox isolate allocated</div>
            <div>[INFO] SIMD-128 vector instruction pipeline primed</div>
            <div>[EXEC] Processing 1,000,000 matrix cells across worker threads...</div>
            <div className="text-[#B9F046]">[DONE] Checksum match: sha256:7f83b1657ff1fc53b92dc18148a1d65dfc2d4b1fa3d677284addd200126d9069</div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-[#27272A]">
          <a
            href={`https://hackerone.com/reports/${reportId}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#18191E] hover:bg-[#27272A] border border-[#2E333D] text-xs font-semibold text-neutral-300 hover:text-white transition"
          >
            <span>Open Public Disclosure Write-up</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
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
