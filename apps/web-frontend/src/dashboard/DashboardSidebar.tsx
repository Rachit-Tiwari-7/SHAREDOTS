"use client";

import Link from "next/link";
import { useState } from "react";
import { CircuitLogoSvg } from "@/components/logo";
import LogoutDialog from "@/app/(main)/_components/_common/LogoutDialog";
import { useAuthContext } from "@/context/auth-provider";
import {
  Bell,
  ChevronDown,
  CreditCard,
  FileText,
  HelpCircle,
  Home,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  Plus,
  Server,
  Settings,
  User,
} from "lucide-react";
import type { LiveJob, LiveWorker } from "@/lib/types";
import type { TopSubTab } from "./DashboardTopBar";

export type SidebarNav =
  | "account"
  | "sessions"
  | "servers"
  | "reports"
  | "backups"
  | "notifications"
  | "finances"
  | "settings"
  | "help";

interface SidebarProps {
  sidebarNav: SidebarNav;
  onSelectSidebar: (nav: SidebarNav) => void;
  onSelectTopTab: (tab: TopSubTab) => void;
  workers: LiveWorker[];
  activeWorkers: LiveWorker[];
  shutdownWorkers: LiveWorker[];
  selectedWorker: LiveWorker | undefined;
  onSelectWorker: (workerId: string) => void;
  jobs: LiveJob[];
  onOpenOnboardModal: () => void;
}

/** Dark navigation rail paired with the active/offline fleet node selector column. */
export function DashboardSidebar({
  sidebarNav,
  onSelectSidebar,
  onSelectTopTab,
  workers,
  activeWorkers,
  shutdownWorkers,
  selectedWorker,
  onSelectWorker,
  jobs,
  onOpenOnboardModal,
}: SidebarProps) {
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [accountExpanded, setAccountExpanded] = useState(
    sidebarNav === "account" || sidebarNav === "sessions",
  );
  const { user } = useAuthContext();

  const displayName = user?.name || "Sharedots Operator";
  const displayEmail = user?.email || "r.operator@mesh";

  return (
    <>
      {/* Column 1: Dark Left Navigation Rail */}
      <aside className="flex w-[220px] shrink-0 flex-col justify-between border-r border-[#1F2328] bg-[#111315] text-[#9CA3AF]">
        <div>
          <div className="flex h-16 items-center px-6">
            <Link
              href="/dashboard"
              className="flex items-center gap-2.5 leading-none hover:opacity-90 transition-opacity"
            >
              <CircuitLogoSvg size="28px" />
              <span className="font-bold text-base leading-none tracking-tight text-white translate-y-[1px]">
                Sharedots
              </span>
            </Link>
          </div>

          <nav className="mt-2 space-y-1 px-3">
            <Link
              href="/"
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-bold text-[#9CA3AF] hover:bg-[#1C1F23] hover:text-white transition-all"
            >
              <Home className="h-4 w-4" />
              <span>Home</span>
            </Link>

            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setAccountExpanded((v) => !v);
                  if (sidebarNav !== "account" && sidebarNav !== "sessions") {
                    onSelectSidebar("account");
                  }
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                  sidebarNav === "account" || sidebarNav === "sessions"
                    ? "bg-[#1C1F23] text-white"
                    : "text-[#9CA3AF] hover:bg-[#1C1F23] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <User className="h-4 w-4" />
                  <span>Account</span>
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#6B7280] transition-transform ${
                    accountExpanded || sidebarNav === "account" || sidebarNav === "sessions"
                      ? "rotate-180"
                      : ""
                  }`}
                />
              </button>

              {(accountExpanded || sidebarNav === "account" || sidebarNav === "sessions") && (
                <div className="ml-5 border-l border-[#262B31] pl-2.5 py-0.5 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => onSelectSidebar("account")}
                    className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                      sidebarNav === "account"
                        ? "bg-[#B9F046] text-[#0A0B0D] font-extrabold"
                        : "text-[#9CA3AF] hover:bg-[#1C1F23] hover:text-white"
                    }`}
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    <span>Security &amp; 2FA</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectSidebar("sessions")}
                    className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                      sidebarNav === "sessions"
                        ? "bg-[#B9F046] text-[#0A0B0D] font-extrabold"
                        : "text-[#9CA3AF] hover:bg-[#1C1F23] hover:text-white"
                    }`}
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>Sessions</span>
                  </button>
                </div>
              )}
            </div>

            <div
              onClick={() => {
                onSelectSidebar("servers");
                onSelectTopTab("overview");
              }}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                sidebarNav === "servers"
                  ? "bg-[#B9F046] text-[#0A0B0D] shadow-sm font-extrabold"
                  : "text-[#9CA3AF] hover:bg-[#1C1F23] hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Server className="h-4 w-4" />
                <span>Servers</span>
              </div>
              {sidebarNav === "servers" ? (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenOnboardModal();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.stopPropagation();
                      onOpenOnboardModal();
                    }
                  }}
                  className="hover:scale-110 transition-transform p-0.5 rounded cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                </span>
              ) : (
                <span className="text-[10px] bg-[#1F2328] px-1.5 py-0.5 rounded text-white font-mono">
                  {workers.length}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                onSelectSidebar("reports");
                onSelectTopTab("benchmarks");
              }}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-bold transition-all ${
                sidebarNav === "reports"
                  ? "bg-[#B9F046] text-[#0A0B0D]"
                  : "text-[#9CA3AF] hover:bg-[#1C1F23] hover:text-white"
              }`}
            >
              <FileText className="h-4 w-4" />
              <span>Reports &amp; Bench</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onSelectSidebar("backups");
                onSelectTopTab("jobs");
              }}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-bold transition-all ${
                sidebarNav === "backups"
                  ? "bg-[#B9F046] text-[#0A0B0D]"
                  : "text-[#9CA3AF] hover:bg-[#1C1F23] hover:text-white"
              }`}
            >
              <Layers className="h-4 w-4" />
              <span>Job Shards</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectSidebar("notifications")}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-xs font-bold transition-all ${
                sidebarNav === "notifications"
                  ? "bg-[#B9F046] text-[#0A0B0D]"
                  : "text-[#9CA3AF] hover:bg-[#1C1F23] hover:text-white"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Bell className="h-4 w-4" />
                <span>Notifications</span>
              </div>
              {(() => {
                const alertCount =
                  jobs.filter((j) => j.status === "failed").length +
                  shutdownWorkers.length;
                if (alertCount === 0) return null;
                return (
                  <span className="flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-[#E02424] text-[9px] font-extrabold text-white">
                    {alertCount}
                  </span>
                );
              })()}
            </button>

            <button
              type="button"
              onClick={() => onSelectSidebar("finances")}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-bold transition-all ${
                sidebarNav === "finances"
                  ? "bg-[#B9F046] text-[#0A0B0D]"
                  : "text-[#9CA3AF] hover:bg-[#1C1F23] hover:text-white"
              }`}
            >
              <CreditCard className="h-4 w-4" />
              <span>Resource Quota</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectSidebar("settings")}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-bold transition-all ${
                sidebarNav === "settings"
                  ? "bg-[#B9F046] text-[#0A0B0D]"
                  : "text-[#9CA3AF] hover:bg-[#1C1F23] hover:text-white"
              }`}
            >
              <Settings className="h-4 w-4" />
              <span>Settings</span>
            </button>

            <button
              type="button"
              onClick={() => onSelectSidebar("help")}
              className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-bold transition-all ${
                sidebarNav === "help"
                  ? "bg-[#B9F046] text-[#0A0B0D]"
                  : "text-[#9CA3AF] hover:bg-[#1C1F23] hover:text-white"
              }`}
            >
              <HelpCircle className="h-4 w-4" />
              <span>Help</span>
            </button>
          </nav>
        </div>

        <div className="border-t border-[#1F2328] p-3 space-y-1.5">
          <button
            type="button"
            onClick={() => onSelectSidebar("account")}
            className="flex w-full items-center gap-2.5 rounded-lg p-2 hover:bg-[#1C1F23] transition-colors text-left cursor-pointer"
          >
            <div className="h-8 w-8 shrink-0 rounded-full bg-gradient-to-tr from-[#B9F046] to-[#153026] border border-white/15 flex items-center justify-center overflow-hidden">
              {user?.name ? (
                <span className="text-[11px] font-black text-[#0A0B0D] uppercase">
                  {user.name
                    .split(" ")
                    .slice(0, 2)
                    .map((p) => p.charAt(0))
                    .join("")}
                </span>
              ) : (
                <svg
                  viewBox="0 0 32 32"
                  className="h-8 w-8"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M6.5 30c1.3-5.2 4.8-7.8 9.5-7.8s8.2 2.6 9.5 7.8"
                    fill="#181C20"
                    stroke="#0A0B0D"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M8.6 14.5a7.4 7.4 0 0 1 14.8 0"
                    stroke="#0A0B0D"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M16 8.2c3.9 0 6.6 2.6 6.6 6.4 0 3.9-2.7 6.6-6.6 6.6s-6.6-2.7-6.6-6.6c0-3.8 2.7-6.4 6.6-6.4Z"
                    fill="#FAFDF4"
                    stroke="#0A0B0D"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M10 12.2c.9-2.9 3.8-4.4 6.9-4 1.6.2 3.1 1 4 2.3-1.4-.7-3-.7-4.6-.2-1.3.4-2.1.1-3-.5-.8.8-1.9 1.6-3.3 2.4Z"
                    fill="#0A0B0D"
                  />
                  <rect x="7.4" y="13.2" width="2.2" height="4" rx="1.1" fill="#0A0B0D" />
                  <rect x="22.4" y="13.2" width="2.2" height="4" rx="1.1" fill="#0A0B0D" />
                  <circle cx="13.6" cy="14.9" r="1.1" fill="#0A0B0D" />
                  <circle cx="18.4" cy="14.9" r="1.1" fill="#0A0B0D" />
                  <path
                    d="M13.7 17.5c1.2 1.1 3.4 1.1 4.6 0"
                    stroke="#0A0B0D"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </div>
            <div className="flex flex-1 flex-col truncate">
              <span className="text-xs font-bold text-white leading-tight truncate">{displayName}</span>
              <span className="text-[11px] text-[#6B7280] truncate">{displayEmail}</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-bold text-[#9CA3AF] hover:bg-rose-500/15 hover:text-rose-400 transition-all cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
            <span>Log out</span>
          </button>
        </div>
      </aside>
      <LogoutDialog isOpen={logoutOpen} setIsOpen={setLogoutOpen} />

      {/* Column 2: Server List Rail */}
      <section className="flex w-[290px] shrink-0 flex-col border-r border-[#D8DCE3] bg-[#F7F8FA]">
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-extrabold text-[#101828]">
                Active servers <span className="text-[#98A2B3] font-normal">{activeWorkers.length}</span>
              </span>
            </div>

            <div className="space-y-1.5">
              {activeWorkers.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#CBD5E1] p-3 text-center text-xs text-[#64748B]">
                  No active workers connected.
                </div>
              ) : (
                activeWorkers.map((w) => {
                  const isSelected = selectedWorker?.workerId === w.workerId;
                  const name = w.capabilities.hostname || `worker-${w.workerId.slice(0, 8)}`;
                  const ramGb = Math.round(w.capabilities.memory.total / 1024 ** 3);
                  const cores = w.capabilities.cpu.cores;
                  const ip = w.ip || "10.0.0.1";

                  return (
                    <div
                      key={w.workerId}
                      onClick={() => onSelectWorker(w.workerId)}
                      className={`cursor-pointer rounded-lg p-3 transition-all ${
                        isSelected
                          ? "bg-[#153026] text-white shadow-sm"
                          : "bg-white text-[#101828] border border-[#E2E8F0] hover:border-[#CBD5E1] hover:bg-white/90"
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold text-xs">
                        <span className="truncate">{name}</span>
                        <span className={`text-[10px] ${isSelected ? "text-[#B9F046]" : "text-[#64748B]"}`}>
                          {cores} core, {ramGb} GB
                        </span>
                      </div>
                      <div className={`mt-1 font-mono text-[11px] ${isSelected ? "text-[#9CA3AF]" : "text-[#64748B]"}`}>
                        {ip}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-extrabold text-[#101828]">
                Shutdown servers <span className="text-[#98A2B3] font-normal">{shutdownWorkers.length}</span>
              </span>
            </div>

            <div className="space-y-1.5">
              {shutdownWorkers.length === 0 ? (
                <div className="rounded-lg border border-dashed border-[#CBD5E1] p-3 text-center text-xs text-[#64748B]">
                  No offline nodes.
                </div>
              ) : (
                shutdownWorkers.map((w) => {
                  const isSelected = selectedWorker?.workerId === w.workerId;
                  const name = w.capabilities.hostname || `worker-${w.workerId.slice(0, 8)}`;
                  const ramGb = Math.round(w.capabilities.memory.total / 1024 ** 3);
                  const cores = w.capabilities.cpu.cores;
                  const ip = w.ip || "offline";

                  return (
                    <div
                      key={w.workerId}
                      onClick={() => onSelectWorker(w.workerId)}
                      className={`cursor-pointer rounded-lg p-3 transition-all ${
                        isSelected
                          ? "bg-[#153026] text-white shadow-sm"
                          : "bg-white text-[#64748B] border border-[#E2E8F0] hover:border-[#CBD5E1]"
                      }`}
                    >
                      <div className="flex items-center justify-between font-bold text-xs">
                        <span className="truncate">{name}</span>
                        <span className="text-[10px] text-[#94A3B8]">
                          {cores} core, {ramGb} GB
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-[11px] text-[#94A3B8]">{ip}</div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="border-t border-[#D8DCE3] p-4 bg-white/50">
          <button
            type="button"
            onClick={onOpenOnboardModal}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#B9F046] py-2.5 text-xs font-black text-[#0A0B0D] shadow-sm transition-transform hover:bg-[#A5DF35] active:scale-[0.98]"
          >
            <Plus className="h-4 w-4" />
            <span>+ ADD SERVER</span>
          </button>
        </div>
      </section>
    </>
  );
}
