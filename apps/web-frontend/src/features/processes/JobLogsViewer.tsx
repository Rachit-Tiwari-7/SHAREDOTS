"use client";

import { Check, Copy, Pause, Play, Trash2, Terminal } from "lucide-react";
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
      return "text-rose-400 font-semibold";
    }
    if (stream === "system" || line.includes("WARN")) {
      return "text-amber-300";
    }
    if (line.includes("INFO") || line.includes("✔") || line.includes("success")) {
      return "text-emerald-400 font-medium";
    }
    return "text-silver-200";
  };

  return (
    <div className="flex flex-col rounded-xl border border-neutral-800 bg-neutral-950 text-xs font-mono shadow-xl overflow-hidden">
      {/* Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between border-b border-neutral-800 bg-black/80 px-3.5 py-2.5">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="font-bold text-white flex items-center gap-1.5">
            <Terminal className="h-3.5 w-3.5 text-silver-400" />
            Task Stream Terminal
          </span>
          <span className="text-[11px] text-silver-500">({jobId.slice(0, 14)}...)</span>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Filter logs..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-[11px] text-silver-200 placeholder-silver-500 focus:border-white focus:outline-none transition-colors"
          />

          <button
            type="button"
            onClick={() => setAutoScroll(!autoScroll)}
            title={autoScroll ? "Pause auto-scroll" : "Resume auto-scroll"}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
              autoScroll
                ? "border-neutral-600 bg-neutral-800 text-silver-200"
                : "border-neutral-700 bg-black text-silver-500"
            }`}
          >
            {autoScroll ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            {autoScroll ? "Auto-Scroll" : "Paused"}
          </button>

          <button
            type="button"
            onClick={handleCopyAll}
            className="flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 py-1 text-[11px] font-semibold text-silver-200 hover:border-neutral-500 hover:text-white transition"
          >
            {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            {copied ? "Copied" : "Copy"}
          </button>

          {onClear && (
            <button
              type="button"
              onClick={onClear}
              className="rounded-lg border border-neutral-700 bg-neutral-900 p-1 text-silver-400 hover:text-rose-400 transition"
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
        className="max-h-[550px] min-h-[360px] overflow-y-auto p-4 font-mono text-xs leading-relaxed selection:bg-white selection:text-black dark-scrollbar"
      >
        {filteredLogs.length === 0 ? (
          <div className="text-silver-600 italic py-6 text-center">
            {logs.length === 0 ? "Waiting for live task execution frames..." : "No log lines match current filter."}
          </div>
        ) : (
          filteredLogs.map((log) => (
            <div key={log.id} className="flex items-start gap-2 py-0.5 hover:bg-neutral-900/60 rounded px-1">
              <span className="text-silver-600 select-none text-[10px]">
                {new Date(log.ts).toTimeString().split(" ")[0]}
              </span>
              <span className="rounded bg-neutral-800 px-1.5 py-0.2 text-[9px] font-semibold text-silver-300 select-none">
                {log.workerId.slice(0, 8)}
              </span>
              <span
                className={`rounded px-1.5 text-[9px] select-none font-semibold ${
                  log.stream === "stderr"
                    ? "bg-rose-950 text-rose-300 border border-rose-800"
                    : log.stream === "system"
                      ? "bg-amber-950 text-amber-300 border border-amber-800"
                      : "bg-neutral-800 text-silver-400"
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
