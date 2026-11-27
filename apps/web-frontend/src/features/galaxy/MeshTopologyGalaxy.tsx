"use client";

import React, { useState, useRef, useMemo, useCallback, useEffect } from "react";
import { computeLayout, EMPTY_FOCUS } from "./engine";
import rawGraphData from "@/data/graph.json";
import { HexBrainCanvas } from "./HexBrainCanvas";
import { GalaxyHeader } from "./GalaxyHeader";
import { GalaxyHeroOverlay } from "./GalaxyHeroOverlay";
import { GalaxyStatsBar } from "./GalaxyStatsBar";
import { GalaxyDetailPanel } from "./GalaxyDetailPanel";
import { GalaxyFindModal } from "./GalaxyFindModal";
import { GalaxyReportModal } from "./GalaxyReportModal";
import { NodeOnboardingModal } from "@/features/onboarding";
import type { LiveWorker, LiveJob, RoomSummary } from "@/lib/types";
import { DEFAULT_COORDINATOR_URL } from "@/lib/siteConfig";

interface MeshTopologyGalaxyProps {
  onExit: () => void;
  workers?: LiveWorker[];
  jobs?: LiveJob[];
  rooms?: RoomSummary[];
  online?: boolean;
  hasSnapshot?: boolean;
  currentRoomId?: string;
  roomToken?: string;
  coordinatorUrl?: string;
}

export function MeshTopologyGalaxy({
  onExit,
  workers = [],
  jobs = [],
  rooms = [],
  online = true,
  hasSnapshot = true,
  currentRoomId = "default-room",
  roomToken = "sec_default",
  coordinatorUrl = DEFAULT_COORDINATOR_URL,
}: MeshTopologyGalaxyProps) {
  const workersRef = useRef(workers);
  const jobsRef = useRef(jobs);
  workersRef.current = workers;
  jobsRef.current = jobs;

  // Compute structural topology signature so 2.5s heartbeat ticks never tear down/reload the 60fps canvas
  const topologySignature = useMemo(() => {
    const wKey = (workers || [])
      .map((w) => `${w.workerId}:${w.capabilities?.hostname || ""}:${w.capabilities?.cpu?.cores || 4}:${w.completedTasks || 0}`)
      .join("|");
    const jKey = (jobs || [])
      .slice(0, 6)
      .map((j) => `${j.jobId}:${j.name}:${j.status}:${j.progress?.completedTasks ?? 0}/${j.progress?.totalTasks ?? 1}`)
      .join("|");
    return `${wKey}##${jKey}`;
  }, [workers, jobs]);

  // Generate compute layout only when nodes or job progress structurally change
  const rawData = useMemo(() => {
    const curWorkers = workersRef.current || [];
    const curJobs = jobsRef.current || [];
    const hasWorkers = curWorkers.length > 0;
    const hasJobs = curJobs.length > 0;
    if (!hasWorkers && !hasJobs) return rawGraphData;

    const liveMachines = curWorkers.map((w, idx) => {
      const cores = w.capabilities?.cpu?.cores || 4;
      const tasksCount = Math.max(w.completedTasks || 0, 10 + (idx + 1) * 15);
      const estGflops = Math.max(1200, cores * 420 + (w.completedTasks || 0) * 85);
      return {
        name: w.capabilities?.hostname || w.workerId,
        count: tasksCount,
        bounty: estGflops,
        logo: null,
        classes: [["BLAS", 12], ["WASM", 8], ["PYRT", 5]],
        byClass: [["BLAS", "433432343234"], ["WASM", "33223432"], ["PYRT", "43322"]],
      };
    });

    const existingNames = new Set(liveMachines.map((m) => m.name.toLowerCase()));
    const rest = (rawGraphData.topPrograms || []).filter(
      (p) => !existingNames.has(p.name.toLowerCase())
    );

    const liveWaveEntries = curJobs.slice(0, 6).map((j) => ({
      id: j.jobId,
      name: `${j.name} (${j.status} · ${j.progress?.completedTasks ?? 0}/${j.progress?.totalTasks ?? 1} tasks)`,
    }));
    const mergedRing = [
      ...liveWaveEntries,
      ...(rawGraphData.cveRing || []).slice(0, Math.max(0, 26 - liveWaveEntries.length)),
    ];

    return {
      ...rawGraphData,
      programs: (rawGraphData.programs || 428) + liveMachines.length,
      topPrograms: [...liveMachines, ...rest],
      cveRing: mergedRing,
    };
  }, [topologySignature]);
  const layoutData = useMemo(() => computeLayout(rawData), [rawData]);

  // View state
  const [lens, setLens] = useState("classes"); // 'classes' (clusters) | 'programs' (fleet nodes) | 'cves' (partitions)
  const [focus, setFocus] = useState(EMPTY_FOCUS);
  const [panelFilter, setPanelFilter] = useState<string | null>(null);
  const [isFindOpen, setIsFindOpen] = useState(false);
  const [isConnectOpen, setIsConnectOpen] = useState(false);
  const [activeReportId, setActiveReportId] = useState<string | number | null>(null);

  // Mutable refs passed to the 60fps canvas engine
  const focusRef = useRef(focus);
  const lensRef = useRef(lens);
  const colPageRef = useRef(0);
  const dataVerRef = useRef(0);
  const footprintRef = useRef(new Map());

  focusRef.current = focus;
  lensRef.current = lens;

  const isFocused = Boolean(
    focus?.cls || focus?.weak || focus?.leaf || focus?.prog || focus?.group
  );

  // Keyboard shortcut listener for F, C, Esc
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (["INPUT", "TEXTAREA"].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        setIsFindOpen(true);
      } else if (e.key === "c" || e.key === "C") {
        e.preventDefault();
        setIsConnectOpen(true);
      } else if (e.key === "Escape") {
        if (activeReportId) setActiveReportId(null);
        else if (isFindOpen) setIsFindOpen(false);
        else if (isConnectOpen) setIsConnectOpen(false);
        else if (panelFilter) setPanelFilter(null);
        else if (isFocused) handleStepOut();
        else onExit();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isFindOpen, isConnectOpen, isFocused, panelFilter, activeReportId, onExit]);

  // Node selection handler
  const handleSelectNode = useCallback((node: any) => {
    if (!node) {
      setFocus(EMPTY_FOCUS);
      return;
    }
    if (node.k === "cls") {
      if (node.dial === "p" || node.dial === "y") {
        setFocus({ ...EMPTY_FOCUS, group: node });
      } else {
        setFocus({ ...EMPTY_FOCUS, group: node.group ?? null, cls: node });
      }
    } else if (node.k === "weak") {
      setFocus({
        ...EMPTY_FOCUS,
        group: node.cls?.group ?? null,
        cls: node.cls ?? null,
        weak: node,
      });
    } else if (node.k === "leaf") {
      setFocus({
        ...EMPTY_FOCUS,
        group: node.weak?.cls?.group ?? null,
        cls: node.weak?.cls ?? null,
        weak: node.weak ?? null,
        leaf: node,
      });
    } else if (node.k === "prog") {
      setFocus({ ...EMPTY_FOCUS, prog: node });
    } else {
      setFocus({ ...EMPTY_FOCUS, cls: node });
    }
  }, []);

  const handleStepOut = useCallback(() => {
    setFocus((prev) => {
      if (prev.leaf) return { ...prev, leaf: null };
      if (prev.weak) return { ...prev, weak: null };
      if (prev.cls && prev.group) return { ...prev, cls: null };
      return EMPTY_FOCUS;
    });
  }, []);

  const handleLensChange = useCallback((newLens: string) => {
    setLens(newLens);
    lensRef.current = newLens;
    setFocus(EMPTY_FOCUS);
    setPanelFilter(null);
  }, []);

  const handleExplore = useCallback(() => {
    if (lens === "programs") {
      const topProg = layoutData.progs[0];
      if (topProg) handleSelectNode(topProg);
    } else if (lens === "cves") {
      const latestYear = layoutData.cve?.classes?.find((c: any) => c.id === "2026") || layoutData.cve?.classes[layoutData.cve.classes.length - 1];
      if (latestYear) handleSelectNode(latestYear);
    } else {
      const topCls = layoutData.classes[0];
      if (topCls) handleSelectNode(topCls);
    }
  }, [lens, layoutData, handleSelectNode]);

  return (
    <div className="xDyCiW_root bg-[#0A0B0D] text-[#F1F5F9] select-none fixed inset-0 z-50 overflow-hidden">
      {/* 1. Underlying 60FPS Authentic Polar Canvas Visualization Engine */}
      <HexBrainCanvas
        layoutData={layoutData}
        focusRef={focusRef}
        lensRef={lensRef}
        colPageRef={colPageRef}
        dataVerRef={dataVerRef}
        footprintRef={footprintRef}
        onSelectNode={handleSelectNode}
        onStepOut={handleStepOut}
        onOpenReport={(id) => setActiveReportId(id)}
      />

      {/* 2. Reticle Corner Tick Accents */}
      <span className="xDyCiW_corner xDyCiW_tl border-t border-l border-[#B9F046]/40" />
      <span className="xDyCiW_corner xDyCiW_tr border-t border-r border-[#B9F046]/40" />
      <span className="xDyCiW_corner xDyCiW_bl border-b border-l border-[#B9F046]/40" />
      <span className="xDyCiW_corner xDyCiW_br border-b border-r border-[#B9F046]/40" />

      {/* 3. Top Header Bar */}
      <GalaxyHeader
        lens={lens}
        onLensChange={handleLensChange}
        focus={focus}
        totalTasks={rawData.total}
        onSelectNode={handleSelectNode}
        onStepOut={handleStepOut}
        onOpenFind={() => setIsFindOpen(true)}
        onOpenConnect={() => setIsConnectOpen(true)}
        onExit={onExit}
      />

      {/* 4. Bottom-Left Hero Narrative Overlay */}
      <GalaxyHeroOverlay
        lens={lens}
        isFocused={isFocused || Boolean(panelFilter)}
        totalTasks={rawData.total}
        totalMachines={rawData.programs}
        totalThroughputGflops={rawData.totalBounty}
        onExplore={handleExplore}
        onOpenFind={() => setIsFindOpen(true)}
      />

      {/* 5. Bottom-Right Stats HUD */}
      <GalaxyStatsBar
        lens={lens}
        isFocused={isFocused}
        panelFilter={panelFilter}
        totalTasks={rawData.total}
        totalMachines={rawData.programs}
        totalClusters={rawData.classes.length}
        totalThroughputGflops={rawData.totalBounty}
        weaknessCount={rawData.weaknessCount || 215}
        onOpenPanelList={(filter) => setPanelFilter(filter)}
      />

      {/* 6. Slide-out Inspector Detail Drawer */}
      <GalaxyDetailPanel
        focus={focus}
        panelFilter={panelFilter}
        layoutData={layoutData}
        onSelectNode={handleSelectNode}
        onClearPanelFilter={() => setPanelFilter(null)}
        onClose={() => {
          setFocus(EMPTY_FOCUS);
          setPanelFilter(null);
        }}
        onViewReport={(id) => setActiveReportId(id)}
      />

      {/* 7. Search Fleet Command Palette Modal */}
      <GalaxyFindModal
        isOpen={isFindOpen}
        onClose={() => setIsFindOpen(false)}
        graphData={rawData}
        onSelectNode={(node) => {
          setIsFindOpen(false);
          handleSelectNode(node);
        }}
      />

      {/* 8. Multi-Node Distributed Execution Log & Trace Modal */}
      <GalaxyReportModal
        reportId={activeReportId}
        leafNode={focus?.leaf}
        liveJobs={jobs}
        coordinatorUrl={coordinatorUrl}
        onClose={() => setActiveReportId(null)}
      />

      {/* 9. 1-Click Worker Onboard Modal */}
      <NodeOnboardingModal
        isOpen={isConnectOpen}
        onClose={() => setIsConnectOpen(false)}
        currentRoom={currentRoomId}
        defaultToken={roomToken}
        coordinatorUrl={coordinatorUrl}
      />
    </div>
  );
}
