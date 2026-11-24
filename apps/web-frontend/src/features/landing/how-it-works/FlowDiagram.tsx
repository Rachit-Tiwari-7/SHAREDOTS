'use client';

import React from 'react';

interface FlowDiagramProps {
  activeStep: number;
}

export default function FlowDiagram({ activeStep }: FlowDiagramProps) {
  return (
    <div className="w-full bg-[#0a0a0c] border border-[#1f1f1f] rounded-[24px] p-6 lg:p-8 relative overflow-hidden shadow-2xl min-h-[420px] flex flex-col justify-between">
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(#1f1f1f_1px,transparent_1px)] [background-size:16px_16px] opacity-40" />

      {/* Stage Header Indicator */}
      <div className="relative z-10 flex items-center justify-between border-b border-white/[0.08] pb-4">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-[#947afc] animate-ping" />
          <span className="text-[13px] font-mono uppercase tracking-widest text-[#c4b5fd]">
            Autonomous Browser Engine
          </span>
        </div>
        <span className="text-[12px] font-mono text-neutral-400">
          Phase {activeStep + 1} of 4
        </span>
      </div>

      {/* Active Phase Dynamic Visualization */}
      <div className="relative z-10 my-8 flex flex-col items-center justify-center">
        {activeStep === 0 && (
          <div className="flex flex-col items-center gap-6 w-full animate-in fade-in zoom-in-95 duration-300">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <span className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-neutral-300 text-[13px] font-medium flex items-center gap-2">
                <img src="/icons/Code/IconCode.svg" alt="" className="w-4 h-4 invert opacity-70" />
                Live DOM Tree
              </span>
              <span className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-neutral-300 text-[13px] font-medium flex items-center gap-2">
                <img src="/icons/Interface General/IconMagnifyingGlass.svg" alt="" className="w-4 h-4 invert opacity-70" />
                Accessibility Tree
              </span>
              <span className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-neutral-300 text-[13px] font-medium flex items-center gap-2">
                <img src="/icons/Photography & Video/IconMultiMedia.svg" alt="" className="w-4 h-4 invert opacity-70" />
                Viewport Pixels (High-DPI)
              </span>
            </div>
            <div className="h-8 w-0.5 bg-gradient-to-b from-[#947afc] to-white/20 animate-pulse" />
            <div className="px-6 py-3 rounded-2xl bg-[#947afc]/20 border border-[#947afc]/40 text-white text-[14px] font-medium shadow-[0_0_30px_rgba(148,122,252,0.3)]">
              ⚡ Multi-modal Perceptual Grounding (50ms)
            </div>
          </div>
        )}

        {activeStep === 1 && (
          <div className="w-full max-w-[480px] bg-black/60 border border-[#947afc]/30 rounded-2xl p-5 shadow-2xl animate-in fade-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400 mb-3 border-b border-white/10 pb-2">
              <span className="text-[#22c55e] flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22c55e]" />
                SLAB Core-1 Planner
              </span>
              <span>Step Latency: 94ms</span>
            </div>
            <div className="space-y-2 text-[13px] font-mono">
              <p className="text-neutral-300">
                <span className="text-[#947afc] font-semibold">Goal:</span> Reserve window seat on non-stop flight to Tokyo
              </p>
              <p className="text-neutral-300">
                <span className="text-[#22c55e] font-semibold">Action [01]:</span> Focus `#flight-search-input` & type &quot;NRT&quot;
              </p>
              <p className="text-neutral-300">
                <span className="text-[#f59e0b] font-semibold">Validation:</span> Check modal bounds before click
              </p>
            </div>
          </div>
        )}

        {activeStep === 2 && (
          <div className="grid grid-cols-2 gap-3 w-full max-w-[480px] animate-in fade-in zoom-in-95 duration-300">
            <div className="p-4 rounded-xl bg-white/[0.04] border border-[#f59e0b]/40 flex flex-col gap-1">
              <span className="text-[11px] font-mono uppercase text-[#f59e0b]">Actuation</span>
              <p className="text-[12px] text-neutral-300">Native mouse & keyboard events</p>
            </div>
            <div className="p-4 rounded-xl bg-white/[0.04] border border-[#22c55e]/40 flex flex-col gap-1">
              <span className="text-[11px] font-mono uppercase text-[#22c55e]">Anti-Bot</span>
              <p className="text-[12px] text-neutral-300">Stealth fingerprint bypass (Active)</p>
            </div>
            <div className="p-4 rounded-xl bg-white/[0.04] border border-[#947afc]/40 flex flex-col gap-1">
              <span className="text-[11px] font-mono uppercase text-[#947afc]">Multi-Tab</span>
              <p className="text-[12px] text-neutral-300">4 parallel tabs synchronized</p>
            </div>
            <div className="p-4 rounded-xl bg-white/[0.04] border border-[#008cff]/40 flex flex-col gap-1">
              <span className="text-[11px] font-mono uppercase text-[#008cff]">Checkout</span>
              <p className="text-[12px] text-neutral-300">Auto 2FA webhook resolution</p>
            </div>
          </div>
        )}

        {activeStep === 3 && (
          <div className="flex flex-col items-center gap-4 w-full animate-in fade-in zoom-in-95 duration-300">
            <span className="text-[12px] font-mono text-neutral-400">Self-Healing Trajectory Memory Cached</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-[500px]">
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-center text-[13px] font-medium text-white">
                JSON Payload
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-center text-[13px] font-medium text-white">
                Trajectory Cache
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-center text-[13px] font-medium text-white">
                Vector DB
              </div>
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-center text-[13px] font-medium text-white">
                Webhook Event
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Stage Bottom Caption */}
      <div className="relative z-10 pt-4 border-t border-white/[0.08] flex items-center justify-between text-[12px] text-neutral-400">
        <span>SLAB Autonomous Browser Execution Pipeline</span>
        <span className="text-[#947afc] font-mono">Status: Live &amp; Optimal</span>
      </div>
    </div>
  );
}

