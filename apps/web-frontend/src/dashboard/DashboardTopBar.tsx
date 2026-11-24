"use client";

import Link from "next/link";
import { Globe, Home, Plus, Settings, Sparkles, Terminal, User } from "lucide-react";

export type TopSubTab = "overview" | "processes" | "firewall" | "jobs" | "benchmarks" | "logs";

interface BrowserBarProps {
  cliRoomId: string | null;
  online: boolean;
  onOpenOnboardModal: () => void;
}

/** Top Safari-style browser chrome bar displaying mesh connection status. */
export function DashboardBrowserBar({ cliRoomId, online, onOpenOnboardModal }: BrowserBarProps) {
  return (
    <div className="flex h-11 w-full shrink-0 items-center justify-between border-b border-[#D8DCE3] bg-[#E3E6EB] px-4">
      <div className="flex items-center gap-2">
        <div className="h-3 w-3 rounded-full bg-[#ED6A5E] border border-[#D15146]" />
        <div className="h-3 w-3 rounded-full bg-[#F5BF4F] border border-[#D7A23A]" />
        <div className="h-3 w-3 rounded-full bg-[#61C554] border border-[#4EA842]" />
        <div className="ml-4 flex items-center gap-3 text-[#64748B]">
          <button type="button" className="hover:text-black">
            <span className="text-sm font-semibold">◀</span>
          </button>
          <button type="button" className="hover:text-black">
            <span className="text-sm font-semibold">▶</span>
          </button>
        </div>
      </div>

      <div className="flex w-[480px] max-w-[50%] items-center justify-center gap-2 rounded-md border border-[#D0D5DD] bg-white/80 py-1 text-xs text-[#475467] shadow-inner backdrop-blur-xs">
        <Globe className="h-3.5 w-3.5 text-[#98A2B3]" />
        <span className="font-medium tracking-tight">sharedots.mesh</span>
        <span className="text-[11px] text-[#98A2B3]">/</span>
        <span className="font-mono text-[11px] text-[#101828]">
          {cliRoomId ? `room/${cliRoomId}` : "overview"}
        </span>
        <span className="ml-1 flex h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
      </div>

      <div className="flex items-center gap-3 text-[#64748B]">
        <div className="flex items-center gap-1.5 rounded bg-white/60 px-2 py-0.5 text-[11px] font-bold text-black border border-[#D0D5DD]">
          <span className={`h-2 w-2 rounded-full ${online ? "bg-emerald-500" : "bg-rose-500"}`} />
          {online ? "CONNECTED" : "DISCONNECTED"}
        </div>
        <button
          type="button"
          onClick={onOpenOnboardModal}
          title="Add Node"
          className="hover:text-black"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

interface SubNavProps {
  topTab: TopSubTab;
  onSelectTab: (tab: TopSubTab) => void;
  onEnterGalaxy: () => void;
  runningJobsCount: number;
  cliRoomId: string | null;
}

/** Workspace tab navigation bar positioned above the active feature panel. */
export function DashboardTopNav({
  topTab,
  onSelectTab,
  onEnterGalaxy,
  runningJobsCount,
  cliRoomId,
}: SubNavProps) {
  const tabClass = (active: boolean) =>
    `rounded-md px-3.5 py-1.5 text-xs font-extrabold transition-all ${
      active
        ? "bg-[#153026] text-white shadow-xs"
        : "text-[#64748B] hover:text-[#101828] hover:bg-[#F2F4F7]"
    }`;

  return (
    <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#D8DCE3] bg-white px-6">
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onSelectTab("overview")} className={tabClass(topTab === "overview")}>
          Overview
        </button>

        <button
          type="button"
          onClick={() => onSelectTab("processes")}
          className={`flex items-center gap-1.5 ${tabClass(topTab === "processes")}`}
        >
          <span>Processes</span>
          <span className="text-[10px] bg-[#E2E8F0] px-1.5 py-0.2 rounded-full text-[#0A0B0D] font-mono">
            {runningJobsCount || 5}
          </span>
        </button>

        <button type="button" onClick={() => onSelectTab("firewall")} className={tabClass(topTab === "firewall")}>
          Firewall / Mesh
        </button>

        <button type="button" onClick={() => onSelectTab("jobs")} className={tabClass(topTab === "jobs")}>
          DAG Topology
        </button>

        <button type="button" onClick={() => onSelectTab("benchmarks")} className={tabClass(topTab === "benchmarks")}>
          Benchmarks
        </button>

        <button
          type="button"
          onClick={() => onSelectTab("logs")}
          className={`flex items-center gap-1.5 ${tabClass(topTab === "logs")}`}
        >
          <Terminal className="h-3.5 w-3.5" />
          <span>Logs</span>
        </button>

        <button
          type="button"
          onClick={onEnterGalaxy}
          className="flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-extrabold text-[#0A0B0D] bg-[#B9F046] hover:bg-[#A3E635] transition-all shadow-xs"
          title="Explore the interactive mesh map"
        >
          <Sparkles className="h-3.5 w-3.5 text-black" />
          <span>Interactive mesh</span>
        </button>
      </div>

      <div className="flex items-center gap-3">
        {cliRoomId && (
          <span className="font-mono text-xs text-[#64748B] bg-[#F2F4F7] px-2 py-1 rounded border border-[#E2E8F0]">
            Room: <b className="text-black">{cliRoomId}</b>
          </span>
        )}
        <Link
          href="/"
          className="flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#101828] hover:bg-[#F2F4F7] transition-all"
          title="Return to SLAB Landing Page"
        >
          <Home className="h-3.5 w-3.5 text-[#475467]" />
          <span>Home</span>
        </Link>
        <Link
          href="/home"
          className="flex items-center gap-1.5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-bold text-[#101828] hover:bg-[#F2F4F7] transition-all"
          title="Manage Account, MFA & Sessions"
        >
          <User className="h-3.5 w-3.5 text-[#475467]" />
          <span>Account</span>
        </Link>
        <button
          type="button"
          onClick={() => onSelectTab("overview")}
          className="text-[#64748B] hover:text-black transition-colors"
          title="Settings"
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
