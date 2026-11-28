"use client";

import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Code2,
  Eye,
  Loader2,
  Play,
  Terminal,
  Trash2,
  XCircle,
} from "lucide-react";
import React, { useMemo, useState } from "react";
import { parseCellDirectives, type WorkspaceCell, type WorkspaceMetricPoint } from "./colabParser";

interface Props {
  cell: WorkspaceCell;
  index: number;
  totalCells: number;
  isAnyRunning: boolean;
  onChangeSource: (id: string, source: string) => void;
  onRunCell: (id: string) => void;
  onMoveCell: (id: string, dir: -1 | 1) => void;
  onDeleteCell: (id: string) => void;
  onToggleCollapse: (id: string) => void;
}

function MetricSparkline({ metrics }: { metrics: WorkspaceMetricPoint[] }) {
  if (metrics.length < 2) return null;

  const sorted = [...metrics].sort((a, b) => a.epoch - b.epoch || a.shard - b.shard);
  const maxLoss = Math.max(0.01, ...sorted.map((m) => m.loss));
  const width = 420;
  const height = 88;
  const pad = 10;

  const pointsLoss = sorted.map((m, idx) => {
    const x = pad + (idx / Math.max(1, sorted.length - 1)) * (width - pad * 2);
    const y = height - pad - (m.loss / maxLoss) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const accPoints = sorted
    .filter((m) => typeof m.accuracy === "number")
    .map((m, idx, arr) => {
      const x = pad + (idx / Math.max(1, arr.length - 1)) * (width - pad * 2);
      const y = height - pad - ((m.accuracy ?? 0) * (height - pad * 2));
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });

  const latest = sorted[sorted.length - 1]!;

  return (
    <div className="mb-2.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="font-bold text-[#101828]">Live Mesh Training Curve</span>
        <div className="flex items-center gap-3 font-mono">
          <span className="text-rose-600 font-semibold">Loss: {latest.loss.toFixed(4)}</span>
          {typeof latest.accuracy === "number" && (
            <span className="text-emerald-700 font-semibold">
              Val Acc: {(latest.accuracy * 100).toFixed(1)}%
            </span>
          )}
          {latest.device && (
            <span className="rounded bg-[#153026] px-1.5 py-0.5 text-[10px] text-[#B9F046]">
              {latest.device}
            </span>
          )}
        </div>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-20 w-full overflow-visible">
        <line x1={pad} y1={height - pad} x2={width - pad} y2={height - pad} stroke="#CBD5E1" strokeWidth="1" />
        <polyline
          fill="none"
          stroke="#E11D48"
          strokeWidth="2"
          strokeLinejoin="round"
          points={pointsLoss.join(" ")}
        />
        {accPoints.length >= 2 && (
          <polyline
            fill="none"
            stroke="#10B981"
            strokeWidth="2"
            strokeLinejoin="round"
            points={accPoints.join(" ")}
          />
        )}
      </svg>
    </div>
  );
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={idx} className="font-extrabold text-[#101828]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={idx}
          className="rounded bg-[#E2E8F0] px-1 py-0.5 font-mono text-[11px] text-[#153026]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

/** Individual Google Colab-style code or markdown cell with magic badges & streaming output. */
export function NotebookCellCard({
  cell,
  index,
  totalCells,
  isAnyRunning,
  onChangeSource,
  onRunCell,
  onMoveCell,
  onDeleteCell,
  onToggleCollapse,
}: Props) {
  const [editingMarkdown, setEditingMarkdown] = useState(false);

  const directives = useMemo(
    () => (cell.kind === "code" ? parseCellDirectives(cell.source) : null),
    [cell.kind, cell.source],
  );

  const lineCount = Math.max(3, Math.min(24, cell.source.split(/\r?\n/).length + 1));

  return (
    <div
      className={`group rounded-xl border bg-white transition-shadow ${
        cell.status === "running"
          ? "border-[#153026] ring-2 ring-[#B9F046]/60 shadow-sm"
          : "border-[#D8DCE3] hover:border-[#94A3B8] shadow-xs"
      }`}
    >
      {/* Cell Header & Action Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-[#EEF2F6] px-3 py-1.5 bg-[#FAFBFC] rounded-t-xl">
        <div className="flex items-center gap-2">
          {cell.kind === "code" ? (
            <button
              type="button"
              disabled={isAnyRunning}
              onClick={() => onRunCell(cell.id)}
              title="Run cell across connected mesh"
              className="flex h-6 w-6 items-center justify-center rounded-full bg-[#153026] text-[#B9F046] hover:bg-[#1E4235] disabled:opacity-50 cursor-pointer"
            >
              {cell.status === "running" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Play className="h-3 w-3 fill-current" />
              )}
            </button>
          ) : (
            <span className="rounded bg-[#E2E8F0] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#475467]">
              MD
            </span>
          )}

          <span className="font-mono text-[11px] font-bold text-[#64748B]">
            {cell.kind === "code" ? `[${cell.executionCount ?? " "}]` : `Cell ${index + 1}`}
          </span>

          {/* Detected Colab Directive Pills */}
          {directives && directives.pipPackages.length > 0 && (
            <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-700 border border-indigo-200">
              !pip ({directives.pipPackages.length})
            </span>
          )}
          {directives &&
            (directives.kaggleDatasets.length > 0 || directives.kaggleCompetitions.length > 0) && (
              <span className="rounded bg-sky-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-700 border border-sky-200">
                !kaggle API
              </span>
            )}
          {cell.status === "success" && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
              <CheckCircle2 className="h-3 w-3" />
              Done
            </span>
          )}
          {cell.status === "error" && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-600">
              <XCircle className="h-3 w-3" />
              Failed
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {cell.kind === "markdown" && (
            <button
              type="button"
              onClick={() => setEditingMarkdown((v) => !v)}
              className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold text-[#475467] hover:bg-[#E2E8F0] cursor-pointer"
            >
              {editingMarkdown ? <Eye className="h-3 w-3" /> : <Code2 className="h-3 w-3" />}
              <span>{editingMarkdown ? "Preview" : "Edit"}</span>
            </button>
          )}
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMoveCell(cell.id, -1)}
            title="Move cell up"
            className="rounded p-1 text-[#64748B] hover:bg-[#E2E8F0] disabled:opacity-30 cursor-pointer"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={index === totalCells - 1}
            onClick={() => onMoveCell(cell.id, 1)}
            title="Move cell down"
            className="rounded p-1 text-[#64748B] hover:bg-[#E2E8F0] disabled:opacity-30 cursor-pointer"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onToggleCollapse(cell.id)}
            title="Collapse or expand output"
            className="rounded p-1 text-[#64748B] hover:bg-[#E2E8F0] cursor-pointer"
          >
            {cell.collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
          <button
            type="button"
            onClick={() => onDeleteCell(cell.id)}
            title="Delete cell"
            className="rounded p-1 text-[#64748B] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Cell Body */}
      <div className="p-3">
        {cell.kind === "markdown" && !editingMarkdown ? (
          <div
            onDoubleClick={() => setEditingMarkdown(true)}
            className="prose prose-sm max-w-none cursor-text rounded-lg bg-[#F8FAFC] px-3.5 py-2.5 text-xs leading-relaxed text-[#1E293B]"
          >
            {cell.source.split("\n").map((line, i) => {
              if (line.startsWith("### ")) {
                return (
                  <h3 key={i} className="mb-1 text-sm font-extrabold text-[#101828]">
                    {renderInlineMarkdown(line.slice(4))}
                  </h3>
                );
              }
              return (
                <p key={i} className="my-0.5 text-xs text-[#334155]">
                  {renderInlineMarkdown(line)}
                </p>
              );
            })}
          </div>
        ) : (
          <textarea
            value={cell.source}
            onChange={(e) => onChangeSource(cell.id, e.target.value)}
            rows={lineCount}
            spellCheck={false}
            aria-label={`Notebook ${cell.kind} cell ${index + 1}`}
            className={`w-full resize-y rounded-lg border px-3.5 py-2.5 font-mono text-xs leading-5 focus:outline-none ${
              cell.kind === "code"
                ? "border-[#1E293B] bg-[#0B0F17] text-[#E2E8F0] focus:border-[#B9F046]"
                : "border-[#D0D5DD] bg-[#F8FAFC] text-[#101828] focus:border-[#153026]"
            }`}
          />
        )}

        {/* Collapsible Cell Output Console + Sparkline */}
        {cell.kind === "code" && !cell.collapsed && (cell.outputLines.length > 0 || cell.metrics.length > 0) && (
          <div className="mt-2.5">
            <MetricSparkline metrics={cell.metrics} />
            {cell.outputLines.length > 0 && (
              <div className="rounded-lg border border-[#E2E8F0] bg-[#0F172A] p-3 font-mono text-[11px] leading-5 text-[#CBD5E1] max-h-60 overflow-y-auto">
                <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                  <Terminal className="h-3 w-3 text-[#B9F046]" />
                  <span>Mesh Output Stream</span>
                </div>
                {cell.outputLines.map((line, idx) => (
                  <div key={idx} className="whitespace-pre-wrap break-all">
                    {line}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
