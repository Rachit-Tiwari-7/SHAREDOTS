"use client";

/** Concentric 3-ring SVG traffic usage radial gauge matching the dashboard palette. */
export function TrafficUsageGauge() {
  return (
    <div className="flex flex-col items-center justify-between rounded-xl bg-white p-5 border border-[#E2E8F0] shadow-xs">
      <div className="w-full flex items-center justify-between">
        <span className="text-xs font-extrabold text-[#101828]">Traffic usage</span>
        <span className="font-mono text-[11px] font-semibold text-[#64748B]">
          23.4 / 35 TB
        </span>
      </div>

      <div className="relative my-3 flex h-36 w-36 items-center justify-center">
        <svg className="h-full w-full" viewBox="0 0 120 120">
          {/* Background Track Rings */}
          <circle cx="60" cy="60" r="50" fill="none" stroke="#F1F5F9" strokeWidth="6.5" />
          <circle cx="60" cy="60" r="40" fill="none" stroke="#F1F5F9" strokeWidth="6.5" />
          <circle cx="60" cy="60" r="30" fill="none" stroke="#F1F5F9" strokeWidth="6.5" />

          {/* Outer Ring: Overall Quota (67%) */}
          <circle
            cx="60"
            cy="60"
            r="50"
            fill="none"
            stroke="#111315"
            strokeWidth="6.5"
            strokeDasharray="314.16"
            strokeDashoffset={314.16 * (1 - 0.67)}
            strokeLinecap="round"
            transform="rotate(-90 60 60)"
          />

          {/* Middle Ring: Ingress / Download (52%) */}
          <circle
            cx="60"
            cy="60"
            r="40"
            fill="none"
            stroke="#059669"
            strokeWidth="6.5"
            strokeDasharray="251.33"
            strokeDashoffset={251.33 * (1 - 0.52)}
            strokeLinecap="round"
            transform="rotate(-90 60 60)"
          />

          {/* Inner Ring: Egress / Peer Sync (62%, staggered orientation) */}
          <circle
            cx="60"
            cy="60"
            r="30"
            fill="none"
            stroke="#B9F046"
            strokeWidth="6.5"
            strokeDasharray="188.5"
            strokeDashoffset={188.5 * (1 - 0.62)}
            strokeLinecap="round"
            transform="rotate(95 60 60)"
          />
        </svg>

        <div className="absolute flex items-center justify-center">
          <span className="font-mono text-xl font-black tracking-tight text-[#101828]">
            67%
          </span>
        </div>
      </div>

      <div className="w-full flex items-center justify-center gap-3 text-[10px] text-[#64748B] font-mono pt-1 border-t border-[#F8FAFC]">
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#111315]" />
          Quota
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#059669]" />
          Ingress
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-[#B9F046]" />
          P2P Sync
        </span>
      </div>
    </div>
  );
}
