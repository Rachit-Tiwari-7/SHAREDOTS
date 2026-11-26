"use client";

import React, { useEffect, useRef, type MutableRefObject } from "react";
import { initCanvasEngine, type FocusTarget, type GalaxyLayout, type GalaxyNode } from "./engine";

interface HexBrainCanvasProps {
  layoutData: GalaxyLayout;
  focusRef: MutableRefObject<FocusTarget>;
  lensRef: MutableRefObject<string>;
  colPageRef?: MutableRefObject<number>;
  dataVerRef?: MutableRefObject<number>;
  footprintRef?: MutableRefObject<Map<any, any>>;
  onSelectNode: (node: GalaxyNode) => void;
  onStepOut: () => void;
  onOpenReport?: (reportId: string) => void;
}

export function HexBrainCanvas({
  layoutData,
  focusRef,
  lensRef,
  colPageRef,
  dataVerRef,
  footprintRef,
  onSelectNode,
  onStepOut,
  onOpenReport,
}: HexBrainCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const cbRef = useRef({ onSelectNode, onStepOut, onOpenReport });
  cbRef.current = { onSelectNode, onStepOut, onOpenReport };

  useEffect(() => {
    if (!canvasRef.current || !svgRef.current || !layoutData) return;

    const cleanup = initCanvasEngine(
      canvasRef.current,
      svgRef.current,
      layoutData,
      {
        focus: focusRef,
        lens: lensRef,
        colPage: colPageRef || { current: 0 },
        dataVer: dataVerRef || { current: 0 },
        footprint: footprintRef || { current: new Map() },
      },
      {
        setFocus: (node: GalaxyNode) => cbRef.current.onSelectNode?.(node),
        stepOut: () => cbRef.current.onStepOut?.(),
        open: (id: string) => cbRef.current.onOpenReport?.(id),
      }
    );

    return cleanup;
  }, [layoutData, focusRef, lensRef, colPageRef, dataVerRef, footprintRef]);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="xDyCiW_canvas"
        aria-label="Interactive mesh map. Use Find to inspect any cluster, computer, workload or task."
      />
      <svg
        ref={svgRef}
        className="xDyCiW_labels"
        aria-hidden="true"
      />
    </>
  );
}
