"use client";

import React from "react";
import { fmtNum, fmtBounty } from "./engine";

interface GalaxyStatsBarProps {
  lens: string;
  isFocused: boolean;
  panelFilter?: string | null;
  totalTasks: number;
  totalMachines: number;
  totalClusters: number;
  totalThroughputGflops: number;
  weaknessCount?: number;
  onOpenPanelList?: (filter: string) => void;
}

export function GalaxyStatsBar({
  lens,
  isFocused,
  panelFilter = null,
  totalTasks,
  totalMachines,
  totalClusters,
  totalThroughputGflops,
  weaknessCount = 215,
  onOpenPanelList,
}: GalaxyStatsBarProps) {
  const isGone = isFocused || Boolean(panelFilter);
  const isProgramsLens = lens === "programs";
  const isCvesLens = lens === "cves";
  const isClassesLens = lens === "classes";

  return (
    <div
      className={`xDyCiW_stats ${isGone ? "xDyCiW_gone" : ""}`}
      style={{ "--n": isClassesLens ? 5 : 4 } as React.CSSProperties}
    >
      {isProgramsLens ? (
        <>
          <button
            type="button"
            className="xDyCiW_stat text-left group cursor-pointer"
            onClick={() => onOpenPanelList?.("programs")}
          >
            <b className="group-hover:text-[#B9F046] transition">{fmtNum(totalMachines)}</b>
            <span>connected machines</span>
          </button>
          <div className="xDyCiW_stat">
            <b>{fmtNum(totalTasks)}</b>
            <span>partitioned tasks</span>
          </div>
          <div className="xDyCiW_stat">
            <b>145</b>
            <span>mesh subnets</span>
          </div>
          <div className="xDyCiW_stat">
            <b>54,200</b>
            <span>P2P channels</span>
          </div>
        </>
      ) : isCvesLens ? (
        <>
          <div className="xDyCiW_stat">
            <b>{fmtNum(totalTasks)}</b>
            <span>registered tasks</span>
          </div>
          <div className="xDyCiW_stat">
            <b className="xDyCiW_red">482</b>
            <span>high priority chunks</span>
          </div>
          <div className="xDyCiW_stat">
            <b>186</b>
            <span>active leases</span>
          </div>
          <div className="xDyCiW_stat">
            <b>1,380</b>
            <span>ready to pull</span>
          </div>
        </>
      ) : (
        <>
          <div className="xDyCiW_stat">
            <b>{fmtNum(totalTasks)}</b>
            <span>partitions</span>
          </div>
          <div className="xDyCiW_stat">
            <b>{fmtNum(totalClusters)}</b>
            <span>clusters</span>
          </div>
          <button
            type="button"
            className="xDyCiW_stat text-left group cursor-pointer"
            onClick={() => onOpenPanelList?.("weaknesses")}
          >
            <b className="group-hover:text-[#B9F046] transition">{fmtNum(weaknessCount)}</b>
            <span>kernels</span>
          </button>
          <button
            type="button"
            className="xDyCiW_stat text-left group cursor-pointer"
            onClick={() => onOpenPanelList?.("programs")}
          >
            <b className="group-hover:text-[#B9F046] transition">{fmtNum(totalMachines)}</b>
            <span>nodes</span>
          </button>
          <div className="xDyCiW_stat">
            <b className="text-[#B9F046]">
              {totalThroughputGflops ? `${fmtBounty(totalThroughputGflops)} GFLOPS` : "506,574 GFLOPS"}
            </b>
            <span>throughput</span>
          </div>
        </>
      )}

      <p>
        {isCvesLens
          ? "Each key is an epoch and each strip a chronological batch of task partitions, highlighted at the root where burst leases are active. Click a dot or an epoch."
          : isProgramsLens
          ? "Each hub is an alphanumeric group and each strip a connected machine. Every badge inside is an active compute node too: click a letter or badge to open its lane dial."
          : "Each strip is a partition kernel and each dot a distributed task chunk. Arcs through the core join clusters that co-execute across mesh peers."}
      </p>
    </div>
  );
}
