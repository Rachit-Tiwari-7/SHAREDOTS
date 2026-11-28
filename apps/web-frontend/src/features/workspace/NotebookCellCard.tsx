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

function MetricSparkline({ metrics }: { metrics: WorkspaceMetricPoint[] }) {
  if (metrics.length < 2) return null;

  const sorted = [...metrics].sort((a, b) => a.epoch - b.epoch || a.shard - b.shard);
  const maxLoss = Math.max(0.01, ...sorted.map((m) => m.loss));
  const width = 420;
  const height = 84;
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
    <div className="mb-2 border-l-2 border-emerald-500 bg-[#F8FAFC] px-3 py-2">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-[11px]">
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
        <polyline fill="none" stroke="#E11D48" strokeWidth="2" strokeLinejoin="round" points={pointsLoss.join(" ")} />
        {accPoints.length >= 2 && (
          <polyline fill="none" stroke="#10B981" strokeWidth="2" strokeLinejoin="round" points={accPoints.join(" ")} />
        )}
      </svg>
    </div>
  );
}

/** Borderless Google Colab-style notebook cell with left play gutter and snug code surface. */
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

  // Exact snug row height so there is zero empty black whitespace inside code editors
  const lineCount = Math.max(1, Math.min(36, cell.source.split(/\r?\n/).length));

  return (
    <div
      className={`group flex flex-col sm:flex-row sm:gap-3 gap-1.5 py-2 sm:py-2.5 px-1 sm:px-2 rounded-lg transition-colors ${
        cell.status === "running" ? "bg-[#F8FAFC] ring-1 ring-[#153026]/20" : "hover:bg-[#FAFBFC]"
      }`}
    >
      {/* Desktop Left Colab Execution Gutter (sm+) */}
      <div className="hidden sm:flex w-11 shrink-0 flex-col items-center pt-1 gap-1">
        {cell.kind === "code" ? (
          <button
            type="button"
            disabled={isAnyRunning}
            onClick={() => onRunCell(cell.id)}
            title="Run cell on Mesh GPUs"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[#153026] text-[#B9F046] hover:bg-[#1E4235] disabled:opacity-50 cursor-pointer"
          >
            {cell.status === "running" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3 w-3 fill-current" />
            )}
          </button>
        ) : (
          <span className="mt-1 font-mono text-[10px] font-bold text-[#94A3B8]">MD</span>
        )}
        {cell.kind === "code" && (
          <span className="font-mono text-[10px] font-semibold text-[#94A3B8]">
            [{cell.executionCount ?? " "}]
          </span>
        )}
      </div>

      {/* Main Cell Content */}
      <div className="min-w-0 flex-1 space-y-1.5">
        {/* Inline Header / Mobile Gutter + Action Icons */}
        <div className="flex items-center justify-between gap-2 min-h-[24px]">
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Compact Mobile Play Button (< sm) */}
            {cell.kind === "code" ? (
              <div className="flex sm:hidden items-center gap-1.5">
                <button
                  type="button"
                  disabled={isAnyRunning}
                  onClick={() => onRunCell(cell.id)}
                  title="Run cell on Mesh GPUs"
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-[#153026] text-[#B9F046] disabled:opacity-50 cursor-pointer"
                >
                  {cell.status === "running" ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Play className="h-2.5 w-2.5 fill-current" />
                  )}
                </button>
                <span className="font-mono text-[10px] font-semibold text-[#94A3B8]">
                  [{cell.executionCount ?? " "}]
                </span>
              </div>
            ) : (
              <span className="sm:hidden font-mono text-[10px] font-bold text-[#94A3B8]">MD</span>
            )}

            {directives && directives.pipPackages.length > 0 && (
              <span className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-700">
                !pip ({directives.pipPackages.length})
              </span>
            )}
            {directives &&
              (directives.kaggleDatasets.length > 0 || directives.kaggleCompetitions.length > 0) && (
                <span className="rounded bg-sky-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-700">
                  !kaggle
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

          <div className="flex items-center gap-0.5 opacity-70 group-hover:opacity-100 transition-opacity">
            {cell.kind === "markdown" && (
              <button
                type="button"
                onClick={() => setEditingMarkdown((v) => !v)}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold text-[#475467] hover:bg-[#E2E8F0] cursor-pointer"
              >
                {editingMarkdown ? <Eye className="h-3 w-3" /> : <Code2 className="h-3 w-3" />}
                <span>{editingMarkdown ? "Preview" : "Edit"}</span>
              </button>
            )}
            <button
              type="button"
              disabled={index === 0}
              onClick={() => onMoveCell(cell.id, -1)}
              className="rounded p-1 text-[#64748B] hover:bg-[#E2E8F0] disabled:opacity-25 cursor-pointer"
            >
              <ArrowUp className="h-3 w-3" />
            </button>
            <button
              type="button"
              disabled={index === totalCells - 1}
              onClick={() => onMoveCell(cell.id, 1)}
              className="rounded p-1 text-[#64748B] hover:bg-[#E2E8F0] disabled:opacity-25 cursor-pointer"
            >
              <ArrowDown className="h-3 w-3" />
            </button>
            {cell.kind === "code" && cell.outputLines.length > 0 && (
              <button
                type="button"
                onClick={() => onToggleCollapse(cell.id)}
                className="rounded p-1 text-[#64748B] hover:bg-[#E2E8F0] cursor-pointer"
              >
                {cell.collapsed ? <ChevronRight className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
            )}
            <button
              type="button"
              onClick={() => onDeleteCell(cell.id)}
              className="rounded p-1 text-[#64748B] hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Editor or Markdown View */}
        {cell.kind === "markdown" && !editingMarkdown ? (
          <div
            onDoubleClick={() => setEditingMarkdown(true)}
            className="cursor-text border-l-2 border-[#153026] pl-3.5 py-0.5 text-xs leading-relaxed text-[#1E293B]"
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
            className={`block w-full resize-y rounded-lg px-3.5 py-2.5 font-mono text-xs leading-5 focus:outline-none ${
              cell.kind === "code"
                ? "bg-[#0D1117] text-[#E6EDF3] ring-1 ring-black/10 focus:ring-[#153026]"
                : "border border-[#D0D5DD] bg-[#F8FAFC] text-[#101828] focus:border-[#153026]"
            }`}
          />
        )}

        {/* Flush Output Console + Sparkline */}
        {cell.kind === "code" && !cell.collapsed && (cell.outputLines.length > 0 || cell.metrics.length > 0) && (
          <div className="pt-1">
            <MetricSparkline metrics={cell.metrics} />
            {cell.outputLines.length > 0 && (
              <div className="rounded-lg border-l-2 border-[#153026] bg-[#0F172A] px-3.5 py-2.5 font-mono text-[11px] leading-5 text-[#CBD5E1] max-h-56 overflow-y-auto">
                <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                  <Terminal className="h-3 w-3 text-[#B9F046]" />
                  <span>Output</span>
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
