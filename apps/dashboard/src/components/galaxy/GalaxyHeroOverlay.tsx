"use client";

import React from "react";
import { fmtNum } from "./engine";

interface GalaxyHeroOverlayProps {
  lens: string;
  isFocused: boolean;
  totalTasks: number;
  totalMachines: number;
  totalThroughputGflops?: number;
  onExplore: () => void;
  onOpenFind: () => void;
}

export function GalaxyHeroOverlay({
  lens,
  isFocused,
  totalTasks,
  totalMachines,
  totalThroughputGflops = 0,
  onExplore,
  onOpenFind,
}: GalaxyHeroOverlayProps) {
  const isProgramsLens = lens === "programs";
  const isCvesLens = lens === "cves";

  return (
    <section
      className={`xDyCiW_hero ${isFocused ? "xDyCiW_gone" : ""}`}
      aria-hidden={isFocused}
    >
      <h1>
        {isProgramsLens
          ? "Every machine in the mesh, interconnected & balanced."
          : isCvesLens
          ? "Every task partition timeline, executed across epochs."
          : "Orbital mesh topology, mapped to distributed workloads."}
      </h1>
      <p>
        {isProgramsLens
          ? `${fmtNum(totalMachines || 428)} connected machines and nodes with active work-stealing queues. Open a machine or click a logo in the sunflower core to inspect allocated micro-tasks and hardware topology.`
          : isCvesLens
          ? `${fmtNum(totalTasks || 411402)} verified task partition records across 28 compute epochs. Explore timeline leases, consensus states, and real-time execution bounds.`
          : `${fmtNum(totalTasks || 411402)} parallel task partitions across ${fmtNum(totalMachines || 428)} machines. Open a compute cluster, pick a partition kernel, and inspect how distributed work is shared.`}
      </p>
      <p className="xDyCiW_act">
        <button
          className="xDyCiW_link"
          type="button"
          tabIndex={isFocused ? -1 : 0}
          onClick={onExplore}
        >
          {isProgramsLens
            ? "Open the top machine"
            : isCvesLens
            ? "Inspect 2026 partitions"
            : "Explore the mesh clusters"}
        </button>{" "}
        or{" "}
        <button
          className="xDyCiW_link"
          type="button"
          tabIndex={isFocused ? -1 : 0}
          onClick={onOpenFind}
        >
          search the fleet.
        </button>
      </p>
    </section>
  );
}
