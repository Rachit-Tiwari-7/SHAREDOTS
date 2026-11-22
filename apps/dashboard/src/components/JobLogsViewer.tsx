"use client";

import { Check, Copy, Pause, Play, Trash2 } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import type { LiveJobLog } from "@/lib/types";

interface Props {
  logs: LiveJobLog[];
  jobId: string;
  onClear?: () => void;
}

export function JobLogsViewer({ logs, jobId, onClear }: Props) {
  const [autoScroll, setAutoScroll] = useState(true);
  const [filter, setFilter] = useState("");
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (autoScroll && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const filteredLogs = filter.trim()
    ? logs.filter(
        (l) =>
          l.line.toLowerCase().includes(filter.toLowerCase()) ||
          l.workerId.toLowerCase().includes(filter.toLowerCase()) ||
          l.stream.toLowerCase().includes(filter.toLowerCase()),
      )
    : logs;

  const handleCopyAll = () => {
    const text = logs.map((l) => `[${l.workerId.slice(0, 8)}] [${l.stream}] ${l.line}`).join("\n");
    void navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getLineClass = (line: string, stream: string) => {
    if (stream === "stderr" || line.includes("ERROR") || line.includes("failed")) {
      return "text-rose-400";
    }
    if (stream === "system" || line.includes("WARN")) {
      return "text-amber-300";
    }
    if (line.includes("INFO") || line.includes("✔") || line.includes("success")) {
      return "text-emerald-300";
    }
    return "text-slate-200";
  };

  return (
    <div className="flex flex-col rounded-lg border border-slate-800 bg-navy-950 text-xs font-mono shadow-inner">
      {/* Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between border-b border-slate-800/80 bg-navy-900/60 px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-semibold text-slate-200">Job Logs Streamer</span>
          <span className="text-[11px] text-slate-500">({jobId.slice(0, 16)}...)</span>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Filter logs..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded border border-slate-700 bg-navy-950 px-2 py-0.5 text-[11px] text-slate-300 placeholder-slate-500 focus:border-blue-500 focus:outline-none"
          />

          <button
            type="button"
            onClick={() => setAutoScroll(!autoScroll)}
            title={autoScroll ? "Pause auto-scroll" : "Resume auto-scroll"}
            className={`flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] transition ${
              autoScroll
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                : "border-slate-700 bg-navy-900 text-slate-400"
            }`}
          >
            {autoScroll ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {autoScroll ? "Auto-Scroll" : "Paused"}
          </button>

          <button
            type="button"
            onClick={handleCopyAll}
            className="flex items-center gap-1 rounded border border-slate-700 bg-navy-900 px-2 py-0.5 text-[11px] text-slate-300 hover:border-slate-600 hover:text-white"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            {copied ? "Copied" : "Copy"}
          </button>

          {onClear && (
            <button
              type="button"
              onClick={onClear}
              className="rounded border border-slate-700 bg-navy-900 p-1 text-slate-400 hover:text-rose-400"
              title="Clear View"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Terminal Output */}
      <div
        ref={containerRef}
        className="max-h-72 min-h-48 overflow-y-auto p-3 text-[11px] leading-relaxed selection:bg-blue-600/40"
      >
        {filteredLogs.length === 0 ? (
          <div className="text-slate-600 italic py-4 text-center">
            {logs.length === 0 ? "Waiting for job execution log frames..." : "No log lines match current filter."}
          </div>
        ) : (
          filteredLogs.map((log) => (
            <div key={log.id} className="flex items-start gap-2 py-0.5 hover:bg-slate-900/50">
              <span className="text-slate-600 select-none text-[10px]">
                {new Date(log.ts).toTimeString().split(" ")[0]}
              </span>
              <span className="rounded bg-slate-800/80 px-1 py-0.2 text-[9px] text-slate-400 select-none">
                {log.workerId.slice(0, 8)}
              </span>
              <span
                className={`rounded px-1 text-[9px] select-none ${
                  log.stream === "stderr"
                    ? "bg-rose-950 text-rose-300"
                    : log.stream === "system"
                      ? "bg-amber-950 text-amber-300"
                      : "bg-slate-800/50 text-slate-400"
                }`}
              >
                {log.stream}
              </span>
              <span className={`flex-1 break-all ${getLineClass(log.line, log.stream)}`}>
                {log.line}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
