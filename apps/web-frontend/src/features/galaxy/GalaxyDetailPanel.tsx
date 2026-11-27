"use client";

import React, { useState, useMemo } from "react";
import { X, Cpu, FileText, CheckCircle2, Network } from "lucide-react";
import { fmtNum, fmtCount, fmtBounty } from "./engine";

const SEVERITY_NAMES = ["background", "standard", "elevated", "high-compute", "gpu-burst"];

interface GalaxyDetailPanelProps {
  focus: any;
  panelFilter?: string | null;
  layoutData: any;
  onSelectNode: (node: any) => void;
  onClearPanelFilter: () => void;
  onClose: () => void;
  onViewReport: (reportId: string | number) => void;
}

export function GalaxyDetailPanel({
  focus,
  panelFilter,
  layoutData,
  onSelectNode,
  onClearPanelFilter,
  onClose,
  onViewReport,
}: GalaxyDetailPanelProps) {
  const isFocused = Boolean(
    focus?.cls || focus?.weak || focus?.leaf || focus?.prog || focus?.group
  );
  const isOpen = isFocused || Boolean(panelFilter);

  const [filterQuery, setFilterQuery] = useState("");

  // Filtered programs list
  const filteredPrograms = useMemo(() => {
    if (!layoutData?.progs) return [];
    const q = filterQuery.trim().toLowerCase();
    if (!q) return layoutData.progs;
    return layoutData.progs.filter((p: any) => p.name.toLowerCase().includes(q));
  }, [layoutData?.progs, filterQuery]);

  const focusGroup = focus?.group;
  const focusCls = focus?.cls;
  const focusWeak = focus?.weak;
  const focusLeaf = focus?.leaf;
  const focusProg = focus?.prog;

  if (!isOpen) return null;

  return (
    <aside
      className={`xDyCiW_panel ${isOpen ? "xDyCiW_open" : ""}`}
      aria-hidden={!isOpen}
    >
      <button
        type="button"
        onClick={onClose}
        className="absolute top-4 right-4 p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
        aria-label="Close inspector"
      >
        <X className="h-4 w-4" />
      </button>

      {/* 1. All Fleet Machines Directory */}
      {(panelFilter === "programs" || panelFilter === "computers") && !isFocused && (
        <div className="space-y-4">
          <p className="xDyCiW_tag">Fleet Directory</p>
          <h2 className="text-xl font-bold text-white">
            {fmtNum(layoutData?.progs?.length || 0)} Machines & Nodes
          </h2>
          <p className="xDyCiW_figure text-xs text-neutral-400">
            Every connected machine and compute engine in the mesh
          </p>
          <input
            className="xDyCiW_filter w-full bg-[#121316] border border-[#27272A] rounded-lg px-3 py-2 text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-[#B9F046]"
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter by machine hostname or engine..."
            aria-label="Filter machines"
          />
          <div className="max-h-[calc(100vh-220px)] overflow-y-auto dark-scrollbar space-y-1 pr-1">
            {filteredPrograms.map((prog: any) => (
              <button
                key={prog.name}
                type="button"
                className="xDyCiW_row w-full flex items-center justify-between p-2 rounded-lg hover:bg-neutral-800/60 text-left transition group"
                onClick={() => {
                  onSelectNode(prog);
                  onClearPanelFilter();
                }}
              >
                <span className="xDyCiW_withIcon flex items-center gap-2 text-xs text-neutral-200 group-hover:text-white font-medium">
                  {prog.logo ? (
                    <img
                      src={prog.logo}
                      alt=""
                      width={20}
                      height={20}
                      className="rounded-full bg-neutral-900 object-contain"
                      loading="lazy"
                    />
                  ) : (
                    <span className="w-5 h-5 rounded-full bg-neutral-800 flex items-center justify-center text-[10px] text-neutral-400 font-mono">
                      {prog.name.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                  <span className="truncate max-w-[200px]">{prog.name}</span>
                </span>
                <small className="text-[11px] font-mono text-neutral-400">
                  {fmtNum(prog.count)} tasks
                </small>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. All Clusters Directory */}
      {(panelFilter === "weaknesses" || panelFilter === "pools") && !isFocused && (
        <div className="space-y-4">
          <p className="xDyCiW_tag">Compute Clusters Directory</p>
          <h2 className="text-xl font-bold text-white">
            {fmtNum(layoutData?.classes?.length || 0)} Compute Clusters
          </h2>
          <p className="xDyCiW_figure text-xs text-neutral-400">
            Partitioned parallel workloads and algorithmic kernels
          </p>
          <div className="max-h-[calc(100vh-180px)] overflow-y-auto dark-scrollbar space-y-4 pr-1">
            {(layoutData?.classes || []).map((cls: any) => (
              <div key={cls.id} className="space-y-1">
                <h3 className="text-xs font-bold text-[#B9F046] tracking-wide uppercase px-2">
                  {cls.name} · {fmtNum(cls.count)}
                </h3>
                {[...(cls.weaks || [])]
                  .sort((a: any, b: any) => b.count - a.count)
                  .map((w: any) => (
                    <button
                      key={w.name}
                      type="button"
                      className="xDyCiW_row w-full flex items-center justify-between p-2 rounded-lg hover:bg-neutral-800/60 text-left transition text-xs text-neutral-300"
                      onClick={() => {
                        onSelectNode(w);
                        onClearPanelFilter();
                      }}
                    >
                      <span className="truncate max-w-[220px]">{w.name}</span>
                      <small className="font-mono text-neutral-500">{fmtNum(w.count)}</small>
                    </button>
                  ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 3. Program / Machine Node Selected */}
      {focusProg && (
        <div className="space-y-4">
          <p className="xDyCiW_tag text-xs font-mono text-neutral-400">{focusProg.tag} · Machine Node</p>
          <h2 className="xDyCiW_withLogo flex items-center gap-3 text-lg font-bold text-white">
            {focusProg.logo ? (
              <img
                src={focusProg.logo}
                alt=""
                width={36}
                height={36}
                className="rounded-full bg-neutral-900 border border-neutral-700 object-contain p-0.5"
              />
            ) : (
              <span className="w-9 h-9 rounded-full bg-neutral-800 border border-neutral-700 flex items-center justify-center text-sm font-bold text-[#B9F046]">
                {focusProg.name.slice(0, 1).toUpperCase()}
              </span>
            )}
            <span className="truncate">{focusProg.name}</span>
          </h2>
          <p className="xDyCiW_figure text-xs text-neutral-300 font-mono">
            {fmtCount(focusProg.count, "task partition")}
            {focusProg.bounty ? ` · ${fmtBounty(focusProg.bounty)} GFLOPS compute` : ""}
          </p>

          <div className="pt-2">
            <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">
              Executed Workload Partitions
            </h3>
            <div className="space-y-1.5">
              {(focusProg.all || []).slice(0, 8).map(([cId, count]: [string, number]) => (
                <div
                  key={cId}
                  className="xDyCiW_row flex items-center justify-between p-2 rounded-md bg-[#121316] border border-[#27272A] text-xs"
                >
                  <span className="font-mono text-neutral-300">{cId}</span>
                  <small className="font-mono text-[#B9F046] font-semibold">{fmtNum(count)} tasks</small>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. Cluster / Class Selected */}
      {focusCls && !focusWeak && (
        <div className="space-y-4">
          <p className="xDyCiW_tag text-xs font-mono text-neutral-400">{focusCls.tag} · Compute Cluster</p>
          <h2 className="text-lg font-bold text-white">{focusCls.name}</h2>
          <p className="xDyCiW_figure text-xs text-neutral-300 font-mono">
            {fmtCount(focusCls.count, "task partition")}
            {focusCls.bounty ? ` · ${fmtBounty(focusCls.bounty)} GFLOPS cluster pool` : ""}
          </p>

          <div className="pt-2">
            <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">
              Partition Kernels in this Cluster
            </h3>
            <div className="space-y-1 max-h-[340px] overflow-y-auto dark-scrollbar pr-1">
              {[...(focusCls.weaks || [])]
                .sort((a: any, b: any) => b.count - a.count)
                .map((w: any) => (
                  <button
                    key={w.name}
                    type="button"
                    className="xDyCiW_row w-full flex items-center justify-between p-2 rounded-md bg-[#121316] hover:bg-[#1C1D22] border border-[#27272A] text-left transition group"
                    onClick={() => onSelectNode(w)}
                  >
                    <span className="text-xs text-neutral-300 group-hover:text-white truncate max-w-[210px]">
                      {w.name}
                    </span>
                    <small className="font-mono text-[#B9F046]">{fmtNum(w.count)}</small>
                  </button>
                ))}
            </div>
          </div>

          {focusCls.shared?.size > 0 && (
            <div className="pt-2">
              <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">
                P2P Mesh Interconnects
              </h3>
              <div className="space-y-1">
                {[...focusCls.shared.entries()]
                  .sort((a: any, b: any) => b[1] - a[1])
                  .slice(0, 5)
                  .map(([otherCls, count]: [any, number]) => (
                    <button
                      key={otherCls.id}
                      type="button"
                      className="xDyCiW_row w-full flex items-center justify-between p-2 rounded-md hover:bg-neutral-800 text-xs text-neutral-400 hover:text-white transition"
                      onClick={() => onSelectNode(otherCls)}
                    >
                      <span className="truncate max-w-[200px]">{otherCls.name}</span>
                      <small className="font-mono">{fmtCount(count, "link")}</small>
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 5. Weakness / Kernel Selected */}
      {focusWeak && !focusLeaf && (
        <div className="space-y-4">
          <p className="xDyCiW_tag text-xs font-mono text-neutral-400">
            {focusWeak.tag || "C-01"} · Partition Kernel in {focusCls?.name || "Cluster"}
          </p>
          <h2 className="text-lg font-bold text-white">{focusWeak.name}</h2>
          <p className="xDyCiW_figure text-xs text-[#B9F046] font-mono">
            {fmtCount(focusWeak.count, "task partition")}
            {focusWeak.bounty ? ` · ${fmtBounty(focusWeak.bounty)} GFLOPS` : ""}
          </p>

          <p className="text-xs text-neutral-400 leading-relaxed bg-[#121316] border border-[#27272A] p-3 rounded-lg">
            Every one of the <strong className="text-white">{fmtNum(focusWeak.n || focusWeak.count)}</strong> tasks is a point on the orbit dial. Click any dot on the radial strip to inspect its full distributed computation write-up and verification proof.
          </p>

          {focusWeak.leaves?.length > 0 && (
            <div className="pt-2">
              <h3 className="text-xs font-semibold text-neutral-400 uppercase tracking-wider mb-2">
                Sample Task Partitions
              </h3>
              <div className="space-y-1.5 max-h-[300px] overflow-y-auto dark-scrollbar pr-1">
                {focusWeak.leaves.slice(0, 10).map((leaf: any) => (
                  <button
                    key={leaf.d[0]}
                    type="button"
                    className="w-full text-left p-2 rounded-lg bg-[#121316] hover:bg-[#1E1F24] border border-[#27272A] transition group"
                    onClick={() => onSelectNode(leaf)}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono text-neutral-400 mb-0.5">
                      <span className="text-[#B9F046]">#{leaf.d[0]}</span>
                      <span>{leaf.d[5]}</span>
                    </div>
                    <div className="text-xs text-neutral-200 group-hover:text-white truncate">
                      {leaf.d[1]}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. Specific Leaf Task Report Selected */}
      {focusLeaf && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono text-[#B9F046]">
            <CheckCircle2 className="h-4 w-4" />
            <span>Task Partition #{focusLeaf.d?.[0]}</span>
            {focusLeaf.d?.[5] && (
              <span className="text-neutral-400">· {focusLeaf.d[5]}</span>
            )}
          </div>

          <h2 className="text-base font-bold text-white leading-snug">
            {focusLeaf.d?.[1] || "Distributed Computation Write-up"}
          </h2>

          <p className="xDyCiW_figure text-xs font-mono text-neutral-400">
            {[
              focusLeaf.d?.[2] !== undefined ? `${SEVERITY_NAMES[focusLeaf.d[2]] || "standard"} tier` : null,
              focusLeaf.d?.[3] ? `${fmtBounty(focusLeaf.d[3])} CU compute` : null,
              focusLeaf.d?.[4] ? `${focusLeaf.d[4]} peer acks` : null,
            ]
              .filter(Boolean)
              .join(" · ") || "Verified execution state"}
          </p>

          <p className="text-xs text-neutral-300 leading-relaxed bg-[#121316] border border-[#27272A] p-3 rounded-lg">
            Executed on mesh computer <strong className="text-white">{focusLeaf.d?.[5] || "mesh-worker"}</strong> inside kernel <strong className="text-[#B9F046]">{focusLeaf.w?.name || focusWeak?.name || "Parallel Kernel"}</strong>. Verified via quorum digest across interconnected peers.
          </p>

          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              onClick={() => onViewReport(focusLeaf.d?.[0])}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#B9F046] text-black text-xs font-bold hover:bg-[#a6db3b] transition shadow-sm"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Inspect Multi-Node Execution Logs</span>
            </button>
            {focusLeaf.w && (
              <button
                type="button"
                onClick={() => onSelectNode(focusLeaf.w)}
                className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-[#18191E] border border-[#2E333D] text-xs font-semibold text-neutral-300 hover:text-white hover:bg-neutral-800 transition"
              >
                <Network className="h-3.5 w-3.5 text-[#B9F046]" />
                <span>Back to Kernel Partitions</span>
              </button>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
