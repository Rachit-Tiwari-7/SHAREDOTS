"use client";

import type React from "react";

/** Clean segmented pill selector replacing native range and select controls. */
export function SegmentedControl<T extends number>({
  label,
  hint,
  value,
  onChange,
  options,
}: {
  label: string;
  hint: string;
  value: T;
  onChange: (next: T) => void;
  options: Array<{ value: T; label: string; tag?: string }>;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-bold text-[#101828]">{label}</span>
        <span className="font-mono text-[11px] text-[#64748B]">{hint}</span>
      </div>
      <div
        className="flex flex-wrap sm:grid gap-1 rounded-lg border border-[#E2E8F0] bg-white p-1 sm:[grid-template-columns:var(--seg-cols)]"
        style={{ "--seg-cols": `repeat(${options.length}, minmax(0, 1fr))` } as React.CSSProperties}
      >
        {options.map((opt) => {
          const isActive = opt.value === value;
          return (
            <button
              key={String(opt.value)}
              type="button"
              onClick={() => onChange(opt.value)}
              className={`flex flex-1 min-w-[60px] sm:min-w-0 items-center justify-center gap-1 rounded-md py-1.5 px-2 font-mono text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? "bg-[#111315] text-[#B9F046] shadow-2xs"
                  : "text-[#475467] hover:bg-[#F1F5F9] hover:text-[#101828]"
              }`}
            >
              <span>{opt.label}</span>
              {opt.tag && (
                <span
                  className={`text-[9px] uppercase tracking-wider px-1 rounded ${
                    isActive ? "bg-[#153026] text-[#B9F046]" : "bg-[#F1F5F9] text-[#64748B]"
                  }`}
                >
                  {opt.tag}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
