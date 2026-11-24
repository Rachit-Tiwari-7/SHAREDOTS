"use client";

import React from "react";
import { ArrowLeft, Cpu, Globe, Search, Plus, Sparkles, Terminal } from "lucide-react";

interface GalaxyHeaderProps {
  lens: string;
  onLensChange: (newLens: string) => void;
  focus: any;
  totalTasks: number;
  onSelectNode: (node: any) => void;
  onStepOut: () => void;
  onOpenFind: () => void;
  onOpenConnect: () => void;
  onExit: () => void;
}

export function GalaxyHeader({
  lens,
  onLensChange,
  focus,
  totalTasks,
  onSelectNode,
  onStepOut,
  onOpenFind,
  onOpenConnect,
  onExit,
}: GalaxyHeaderProps) {
  const isFocused = Boolean(focus?.cls || focus?.weak || focus?.leaf || focus?.prog || focus?.group);
  const isNodesLens = lens === "programs";
  const isPartitionsLens = lens === "cves";
  const isClustersLens = lens === "classes";

  const focusGroup = focus?.group;
  const focusCls = focus?.cls;
  const focusWeak = focus?.weak;
  const focusLeaf = focus?.leaf;
  const focusProg = focus?.prog;

  return (
    <header className="xDyCiW_top flex items-center justify-between pointer-events-auto z-30">
      {/* Left: Exit Fullscreen & Breadcrumbs / Lenses */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onExit}
          className="flex items-center gap-1.5 rounded-lg bg-[#18191E] hover:bg-[#27272A] border border-[#2E333D] px-3 py-1.5 text-xs font-bold text-white transition shadow-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-[#B9F046]" />
          <span>Table View</span>
        </button>

        <nav className="xDyCiW_crumbs flex items-center gap-2" aria-label="Position in the mesh">
          {!isFocused && totalTasks > 0 && (
            <span className="xDyCiW_lens inline-flex bg-[#18191E] p-1 rounded-lg border border-[#2E333D]" role="group">
              <button
                type="button"
                className={`px-3 py-1 text-xs font-extrabold rounded-md transition ${
                  isClustersLens ? "bg-white text-black shadow-xs" : "text-[#94A3B8] hover:text-white"
                }`}
                onClick={() => onLensChange("classes")}
              >
                Compute Clusters
              </button>
              <button
                type="button"
                className={`px-3 py-1 text-xs font-extrabold rounded-md transition ${
                  isNodesLens ? "bg-white text-black shadow-xs" : "text-[#94A3B8] hover:text-white"
                }`}
                onClick={() => onLensChange("programs")}
              >
                Fleet Machines
              </button>
              <button
                type="button"
                className={`px-3 py-1 text-xs font-extrabold rounded-md transition ${
                  isPartitionsLens ? "bg-white text-black shadow-xs" : "text-[#94A3B8] hover:text-white"
                }`}
                onClick={() => onLensChange("cves")}
              >
                Task Partitions
              </button>
            </span>
          )}

          {isFocused && (
            <>
              <button
                type="button"
                className="text-[#94A3B8] hover:text-white text-xs font-semibold"
                onClick={() => onSelectNode(null)}
              >
                {isNodesLens ? "Fleet Machines" : isPartitionsLens ? "Task Partitions" : "Mesh Galaxy"}
              </button>
              <i className="text-neutral-500 font-mono">/</i>
            </>
          )}

          {focusGroup && (
            <>
              {focusCls ? (
                <button
                  type="button"
                  className="text-[#94A3B8] hover:text-white text-xs font-semibold"
                  onClick={() => onSelectNode(focusGroup)}
                >
                  {focusGroup.id}
                </button>
              ) : (
                <b className="text-white text-xs font-bold">{focusGroup.id}</b>
              )}
              {focusCls && <i className="text-neutral-500 font-mono">/</i>}
            </>
          )}

          {focusProg && <b className="text-[#B9F046] text-xs font-bold">{focusProg.name}</b>}

          {focusCls && (
            focusWeak ? (
              <button
                type="button"
                className="text-[#94A3B8] hover:text-white text-xs font-semibold"
                onClick={() => onSelectNode(focusCls)}
              >
                {focusCls.name}
              </button>
            ) : (
              <b className="text-white text-xs font-bold">{focusCls.name}</b>
            )
          )}

          {focusWeak && (
            <>
              <i className="text-neutral-500 font-mono">/</i>
              <b className="text-[#B9F046] text-xs font-bold">
                {isClustersLens ? focusWeak.tag || focusWeak.name : focusWeak.name}
              </b>
            </>
          )}
        </nav>
      </div>

      {/* Center: Brand Badge */}
      <div className="hidden lg:flex items-center gap-2">
        <span className="flex h-2 w-2 rounded-full bg-[#B9F046] animate-pulse" />
        <span className="font-mono text-xs font-black tracking-widest text-[#E2E8F0] uppercase">
          SHAREDOTS // ORBITAL MESH TOPOLOGY
        </span>
      </div>

      {/* Right: Search [F] & Connect [C] Shortcut Actions */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenFind}
          className="flex items-center gap-2 rounded-lg bg-[#18191E] hover:bg-[#27272A] border border-[#2E333D] px-3 py-1.5 text-xs font-semibold text-[#E2E8F0] transition shadow-sm"
          title="Search Mesh Fleet (Press F)"
        >
          <Search className="h-3.5 w-3.5 text-[#94A3B8]" />
          <span>Search Fleet</span>
          <kbd className="rounded bg-[#27272A] px-1.5 py-0.5 font-mono text-[10px] text-[#94A3B8]">F</kbd>
        </button>

        <button
          type="button"
          onClick={onOpenConnect}
          className="flex items-center gap-2 rounded-lg bg-[#B9F046] hover:bg-[#A3E635] text-[#0A0B0D] px-3.5 py-1.5 text-xs font-extrabold transition shadow-sm active:scale-95"
          title="Onboard Node to Mesh (Press C)"
        >
          <Plus className="h-3.5 w-3.5 text-black" />
          <span>Add Node</span>
          <kbd className="rounded bg-black/20 px-1.5 py-0.5 font-mono text-[10px] text-black">C</kbd>
        </button>
      </div>
    </header>
  );
}
