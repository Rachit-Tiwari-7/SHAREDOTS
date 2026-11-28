"use client";

import React, { useEffect, useId, useState } from "react";

interface Props {
  chart: string;
  caption?: string;
}

/** Client-side Mermaid SVG diagram renderer styled for Sharedots documentation panels. */
export function MermaidDiagram({ chart, caption }: Props) {
  const rawId = useId();
  const safeId = `sd-mermaid-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [svgHtml, setSvgHtml] = useState<string | null>(null);
  const [renderFailed, setRenderFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setRenderFailed(false);

    (async () => {
      try {
        const mermaidMod = await import("mermaid");
        const mermaid = mermaidMod.default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "base",
          themeVariables: {
            background: "#FFFFFF",
            primaryColor: "#F0FDF4",
            primaryBorderColor: "#153026",
            primaryTextColor: "#101828",
            secondaryColor: "#F8FAFC",
            tertiaryColor: "#ECFDF5",
            lineColor: "#153026",
            fontFamily: "ui-sans-serif, system-ui, -apple-system, sans-serif",
            fontSize: "12px",
          },
          flowchart: {
            curve: "basis",
            htmlLabels: true,
            nodeSpacing: 26,
            rankSpacing: 36,
          },
        });

        const { svg } = await mermaid.render(safeId, chart);
        if (!cancelled) {
          setSvgHtml(svg);
        }
      } catch {
        if (!cancelled) {
          setRenderFailed(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [chart, safeId]);

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 overflow-x-auto">
      {caption && (
        <div className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-[#153026]">
          {caption}
        </div>
      )}
      {svgHtml ? (
        <div
          className="flex justify-center [&_svg]:max-w-full [&_svg]:h-auto"
          dangerouslySetInnerHTML={{ __html: svgHtml }}
        />
      ) : renderFailed ? (
        <pre className="font-mono text-[11px] text-[#475467] whitespace-pre-wrap">{chart}</pre>
      ) : (
        <div className="flex h-28 items-center justify-center text-xs font-mono text-[#94A3B8]">
          Rendering architecture diagram...
        </div>
      )}
    </div>
  );
}
