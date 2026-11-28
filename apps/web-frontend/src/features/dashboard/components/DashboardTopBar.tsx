"use client";

import { Globe, KeyRound, Menu, Plus, Settings, Sparkles, Terminal } from "lucide-react";
import { CircuitLogoSvg } from "@/components/logo";

export type TopSubTab =
  | "overview"
  | "processes"
  | "firewall"
  | "jobs"
  | "workspace"
  | "benchmarks"
  | "logs";

interface BrowserBarProps {
  cliRoomId: string | null;
  online: boolean;
  onOpenOnboardModal: () => void;
  onOpenMobileMenu?: () => void;
}

/** Top Safari-style browser chrome bar displaying mesh connection status. */
export function DashboardBrowserBar({
  cliRoomId,
  online,
  onOpenOnboardModal,
  onOpenMobileMenu,
}: BrowserBarProps) {
  return (
    <div className="flex h-11 w-full shrink-0 items-center justify-between gap-2 border-b border-[#D8DCE3] bg-[#E3E6EB] px-2.5 sm:px-4">
      <div className="flex items-center gap-2 shrink-0">
        {onOpenMobileMenu && (
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex lg:hidden items-center justify-center rounded-md p-1.5 text-[#101828] hover:bg-black/5 cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>
        )}
        <div className="flex lg:hidden items-center">
          <CircuitLogoSvg size="20px" />
        </div>

        <div className="hidden md:flex items-center gap-2">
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
      </div>

      <div className="flex min-w-0 flex-1 max-w-[220px] sm:max-w-[360px] lg:w-[480px] lg:flex-none lg:max-w-[50%] items-center justify-center gap-1.5 sm:gap-2 rounded-md border border-[#D0D5DD] bg-white/80 px-2.5 py-1 text-xs text-[#475467] shadow-inner backdrop-blur-xs">
        <Globe className="h-3.5 w-3.5 shrink-0 text-[#98A2B3]" />
        <span className="font-medium tracking-tight truncate">sharedots.mesh</span>
        <span className="hidden sm:inline text-[11px] text-[#98A2B3]">/</span>
        <span className="hidden sm:inline font-mono text-[11px] text-[#101828] truncate">
          {cliRoomId ? `room/${cliRoomId}` : "overview"}
        </span>
        <span className="ml-0.5 flex h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500 animate-pulse" />
      </div>

      <div className="flex items-center gap-2 sm:gap-3 text-[#64748B] shrink-0">
        <div className="flex items-center gap-1.5 rounded bg-white/60 px-2 py-0.5 text-[11px] font-bold text-black border border-[#D0D5DD]">
          <span className={`h-2 w-2 rounded-full ${online ? "bg-emerald-500" : "bg-rose-500"}`} />
          <span className="hidden sm:inline">{online ? "CONNECTED" : "DISCONNECTED"}</span>
        </div>
        <button
          type="button"
          onClick={onOpenOnboardModal}
          title="Add Node"
          className="hover:text-black cursor-pointer"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

interface SubNavProps {
  topTab: TopSubTab | null;
  onSelectTab: (tab: TopSubTab) => void;
  onOpenSettings?: () => void;
  onOpenJoinModal?: () => void;
  onEnterGalaxy: () => void;
  runningJobsCount: number;
  cliRoomId: string | null;
}

/** Workspace tab navigation bar positioned above the active feature panel. */
export function DashboardTopNav({
  topTab,
  onSelectTab,
  onOpenSettings,
  onOpenJoinModal,
  onEnterGalaxy,
  runningJobsCount,
  cliRoomId,
}: SubNavProps) {
  const tabClass = (active: boolean) =>
    `shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 text-[11px] xl:px-3.5 xl:text-xs font-extrabold transition-all cursor-pointer ${
      active
        ? "bg-[#153026] text-white shadow-xs"
        : "text-[#64748B] hover:text-[#101828] hover:bg-[#F2F4F7]"
    }`;

  return (
    <div className="flex flex-col lg:flex-row lg:min-h-14 shrink-0 lg:items-center lg:justify-between gap-2 border-b border-[#D8DCE3] bg-white px-3 py-2.5 lg:py-2 lg:px-5 xl:px-6">
      <div className="flex flex-wrap items-center gap-1.5 xl:gap-2 min-w-0">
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
            {runningJobsCount}
          </span>
        </button>

        <button type="button" onClick={() => onSelectTab("firewall")} className={tabClass(topTab === "firewall")}>
          Firewall / Mesh
        </button>

        <button type="button" onClick={() => onSelectTab("jobs")} className={tabClass(topTab === "jobs")}>
          DAG Topology
        </button>

        <button
          type="button"
          onClick={() => onSelectTab("workspace")}
          className={tabClass(topTab === "workspace")}
        >
          Workspace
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
          className="shrink-0 whitespace-nowrap flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] xl:px-3.5 xl:text-xs font-extrabold text-[#0A0B0D] bg-[#B9F046] hover:bg-[#A3E635] transition-all shadow-xs cursor-pointer"
          title="Explore the interactive mesh map"
        >
          <Sparkles className="h-3.5 w-3.5 text-black" />
          <span>Interactive mesh</span>
        </button>
      </div>

      <div className="hidden lg:flex shrink-0 items-center gap-2 xl:gap-2.5">
        {cliRoomId && (
          <span
            className="inline-flex items-center max-w-[200px] whitespace-nowrap font-mono text-xs text-[#64748B] bg-[#F2F4F7] px-2 py-1 rounded border border-[#E2E8F0]"
            title={cliRoomId}
          >
            Room: <b className="ml-1 text-black truncate">{cliRoomId}</b>
          </span>
        )}
        {onOpenJoinModal && (
          <button
            type="button"
            onClick={onOpenJoinModal}
            className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[#D0D5DD] bg-[#F8FAFC] px-2.5 py-1 text-xs font-bold text-[#101828] hover:border-[#153026] hover:bg-[#153026] hover:text-[#B9F046] transition-colors cursor-pointer"
            title="Paste an sd_join_ invite code or room credentials"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Join Room</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => (onOpenSettings ? onOpenSettings() : onSelectTab("overview"))}
          className="p-1 text-[#64748B] hover:text-black transition-colors cursor-pointer"
          title="Settings"
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
