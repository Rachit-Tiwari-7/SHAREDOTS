"use client";

import { Check, Copy, Terminal, Wand2 } from "lucide-react";
import React, { useState } from "react";
import {
  DEFAULT_PYTHON_SNIPPET,
  NUMPY_SAMPLE_SNIPPET,
  formatPythonCode,
  renderHighlightedPython,
} from "./pythonFormatter";

/** macOS-style dark code window with line numbers, Prettier formatting, and syntax highlighting. */
export function MacPythonEditor({
  code,
  onChange,
}: {
  code: string;
  onChange: (next: string) => void;
}) {
  const [formattedFlash, setFormattedFlash] = useState(false);
  const [copiedFlash, setCopiedFlash] = useState(false);

  const lines = code.split("\n");
  const lineCount = Math.max(1, lines.length);
  const rowCount = Math.max(14, lineCount + 1);

  const handleFormat = () => {
    onChange(formatPythonCode(code));
    setFormattedFlash(true);
    setTimeout(() => setFormattedFlash(false), 1400);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedFlash(true);
      setTimeout(() => setCopiedFlash(false), 1400);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = `${code.slice(0, start)}    ${code.slice(end)}`;
      onChange(updated);
      requestAnimationFrame(() => {
        target.selectionStart = start + 4;
        target.selectionEnd = start + 4;
      });
    }
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#22262C] bg-[#0B0D10] shadow-md">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#22262C] bg-[#16191E] px-4 py-2.5">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 shrink-0" aria-hidden="true">
            <span className="h-3 w-3 rounded-full bg-[#FF5F56] border border-[#E0443E]" />
            <span className="h-3 w-3 rounded-full bg-[#FFBD2E] border border-[#DEA123]" />
            <span className="h-3 w-3 rounded-full bg-[#27C93F] border border-[#1AAB29]" />
          </div>

          <div className="inline-flex items-center gap-2 rounded-md border border-[#272B33] bg-[#0B0D10] px-2.5 py-1">
            <Terminal className="h-3 w-3 text-[#B9F046]" />
            <span className="font-mono text-[11px] font-semibold text-[#E5E7EB]">
              distributed_payload.py
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleFormat}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2B303A] bg-[#1E2229] px-2.5 py-1 font-mono text-[11px] font-medium text-[#E5E7EB] hover:bg-[#282D37] hover:text-white transition cursor-pointer"
          >
            {formattedFlash ? (
              <>
                <Check className="h-3 w-3 text-[#B9F046]" />
                <span className="text-[#B9F046]">Formatted</span>
              </>
            ) : (
              <>
                <Wand2 className="h-3 w-3 text-[#B9F046]" />
                <span>Format</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#2B303A] bg-[#1E2229] px-2.5 py-1 font-mono text-[11px] font-medium text-[#D1D5DB] hover:bg-[#282D37] hover:text-white transition cursor-pointer"
          >
            {copiedFlash ? (
              <>
                <Check className="h-3 w-3 text-[#B9F046]" />
                <span className="text-[#B9F046]">Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3 text-[#9CA3AF]" />
                <span>Copy</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onChange(NUMPY_SAMPLE_SNIPPET)}
            className="rounded-md border border-[#2B303A] bg-[#1E2229] px-2.5 py-1 font-mono text-[11px] font-medium text-[#D1D5DB] hover:bg-[#282D37] hover:text-white transition cursor-pointer"
          >
            NumPy Sample
          </button>

          <button
            type="button"
            onClick={() => onChange(DEFAULT_PYTHON_SNIPPET)}
            className="rounded-md border border-[#2B303A] bg-[#1E2229] px-2.5 py-1 font-mono text-[11px] font-medium text-[#9CA3AF] hover:bg-[#282D37] hover:text-white transition cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="relative flex max-h-[420px] min-h-[300px] overflow-auto bg-[#0B0D10] dark-scrollbar">
        <div
          aria-hidden="true"
          className="sticky left-0 z-10 min-w-[3rem] shrink-0 select-none border-r border-[#1A1E24] bg-[#0E1115] py-4 pr-3 pl-2 text-right font-mono text-[13px] leading-6 text-[#4B5563]"
        >
          {Array.from({ length: lineCount }, (_, idx) => (
            <div key={idx}>{idx + 1}</div>
          ))}
        </div>

        <div className="relative flex-1 min-w-max">
          <pre
            aria-hidden="true"
            className="pointer-events-none m-0 min-h-full p-4 font-mono text-[13px] leading-6 whitespace-pre text-[#E5E7EB]"
          >
            {renderHighlightedPython(code)}
          </pre>
          <textarea
            value={code}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={rowCount}
            spellCheck={false}
            placeholder="# Write Python code to execute across mesh workers..."
            className="absolute inset-0 h-full w-full resize-none overflow-hidden bg-transparent p-4 font-mono text-[13px] leading-6 whitespace-pre text-transparent caret-[#B9F046] placeholder:text-[#4B5563] focus:outline-none selection:bg-[#153026]/80"
          />
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-[#1A1E24] bg-[#111419] px-4 py-1.5 font-mono text-[11px] text-[#6B7280]">
        <span>Python 3 · UTF-8 · LF</span>
        <span>{lineCount} lines · Spaces: 4 · PEP-8</span>
      </div>
    </div>
  );
}
