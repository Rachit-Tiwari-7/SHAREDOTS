"use client";

import Link from "next/link";
import { useState } from "react";
import { CircuitLogoSvg } from "@/components/logo";
import LogoutDialog from "@/features/account/components/_common/LogoutDialog";
import { DoodleAvatar } from "@/components/DoodleAvatar";
import { useAuthContext } from "@/context/auth-provider";
import { clearJudgeModeCookie } from "@/lib/demo-profile";
import { useNotificationsSnapshot } from "@/lib/notificationsStore";
import { APP_ROUTES } from "@/lib/routes";
import {
  Bell,
  BookOpen,
  Code2,
  ChevronDown,
  CreditCard,
  FileText,
  HelpCircle,
  Home,
  KeyRound,
  Layers,
  Lock,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  Server,
  Settings,
  User,
  X,
} from "lucide-react";
import type { LiveJob, LiveWorker } from "@/lib/types";
import type { TopSubTab } from "./DashboardTopBar";

export type SidebarNav =
  | "account"
  | "sessions"
  | "servers"
  | "reports"
  | "backups"
  | "workspace"
  | "workspace-guide"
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
  onOpenJoinModal?: () => void;
  mobileNavOpen?: boolean;
  onCloseMobileNav?: () => void;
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
  onOpenJoinModal,
  mobileNavOpen = false,
  onCloseMobileNav,
}: SidebarProps) {
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [accountExpanded, setAccountExpanded] = useState(
    sidebarNav === "account" || sidebarNav === "sessions",
  );
  const [workspaceExpanded, setWorkspaceExpanded] = useState(
    sidebarNav === "workspace" || sidebarNav === "workspace-guide",
  );
  const {
    user,
    isDemoMode,
    isJudgeMode,
    isBackendUnavailable,
    presentation,
    refetch,
  } = useAuthContext();
  const { unreadCount } = useNotificationsSnapshot();

  const displayName = presentation.displayName;
  const displayEmail = presentation.displayEmail;
  const mfaBadge = presentation.badgeLabel;

  const closeMobile = () => onCloseMobileNav?.();

  const handleSelectSidebar = (nav: SidebarNav) => {
    onSelectSidebar(nav);
    closeMobile();
  };

  return (
    <>
      {mobileNavOpen && (
        <div
          aria-hidden="true"
          onClick={closeMobile}
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[1px] lg:hidden"
        />
      )}

      {/* Column 1: Dark Left Navigation Rail (slide-over drawer on <lg, fixed column on lg+) */}
      <aside
        className={`${
          mobileNavOpen
            ? "fixed inset-y-0 left-0 z-50 flex w-[260px] shadow-2xl"
            : "hidden"
        } lg:static lg:z-auto lg:flex lg:w-[220px] shrink-0 flex-col justify-between border-r border-[#1F2328] bg-[#111315] text-[#9CA3AF] overflow-y-auto`}
      >
        <div>
          <div className="flex h-16 items-center justify-between px-6">
            <Link
              href={APP_ROUTES.dashboard}
              onClick={closeMobile}
              className="flex items-center gap-2.5 leading-none hover:opacity-90 transition-opacity"
            >
              <CircuitLogoSvg size="28px" />
              <span className="font-bold text-base leading-none tracking-tight text-white translate-y-[1px]">
                Sharedots
              </span>
            </Link>

            <button
              type="button"
              onClick={closeMobile}
              aria-label="Close navigation menu"
              className="rounded-md p-1 text-[#9CA3AF] hover:bg-[#1C1F23] hover:text-white lg:hidden cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="mt-2 space-y-1 px-3">
            <Link
              href={APP_ROUTES.home}
              onClick={closeMobile}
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
                    onClick={() => handleSelectSidebar("account")}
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
                    onClick={() => handleSelectSidebar("sessions")}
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
                closeMobile();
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
                    closeMobile();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.stopPropagation();
                      onOpenOnboardModal();
                      closeMobile();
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
                closeMobile();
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
                closeMobile();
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

            <div className="space-y-0.5">
              <button
                type="button"
                onClick={() => {
                  setWorkspaceExpanded((v) => !v);
                  if (sidebarNav !== "workspace" && sidebarNav !== "workspace-guide") {
                    onSelectSidebar("workspace");
                    onSelectTopTab("workspace");
                  }
                }}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-xs font-bold transition-all cursor-pointer ${
                  sidebarNav === "workspace" || sidebarNav === "workspace-guide"
                    ? "bg-[#1C1F23] text-white"
                    : "text-[#9CA3AF] hover:bg-[#1C1F23] hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Code2 className="h-4 w-4" />
                  <span>ML Workspace</span>
                </span>
                <ChevronDown
                  className={`h-3.5 w-3.5 text-[#6B7280] transition-transform ${
                    workspaceExpanded || sidebarNav === "workspace" || sidebarNav === "workspace-guide"
                      ? "rotate-180"
                      : ""
                  }`}
                />
              </button>

              {(workspaceExpanded || sidebarNav === "workspace" || sidebarNav === "workspace-guide") && (
                <div className="ml-5 border-l border-[#262B31] pl-2.5 py-0.5 space-y-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectSidebar("workspace");
                      onSelectTopTab("workspace");
                      closeMobile();
                    }}
                    className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                      sidebarNav === "workspace"
                        ? "bg-[#B9F046] text-[#0A0B0D] font-extrabold"
                        : "text-[#9CA3AF] hover:bg-[#1C1F23] hover:text-white"
                    }`}
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    <span>Notebook IDE</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectSidebar("workspace-guide")}
                    className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                      sidebarNav === "workspace-guide"
                        ? "bg-[#B9F046] text-[#0A0B0D] font-extrabold"
                        : "text-[#9CA3AF] hover:bg-[#1C1F23] hover:text-white"
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>How to Use &amp; Kaggle</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleSelectSidebar("notifications")}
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
              {unreadCount > 0 && (
                <span className="flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-[#E02424] text-[9px] font-extrabold text-white">
                  {unreadCount > 99 ? "99+" : unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleSelectSidebar("finances")}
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
              onClick={() => handleSelectSidebar("settings")}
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
              onClick={() => handleSelectSidebar("help")}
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
            onClick={() => handleSelectSidebar("account")}
            className="flex w-full items-center gap-2.5 rounded-lg p-2 hover:bg-[#1C1F23] transition-colors text-left cursor-pointer"
          >
            <div className="h-8 w-8 shrink-0 rounded-full border border-white/15 flex items-center justify-center overflow-hidden">
              <DoodleAvatar
                seed={presentation.avatarSeed}
                alt={displayName}
                className="h-8 w-8"
              />
            </div>
            <div className="flex flex-1 flex-col truncate">
              <div className="flex items-center gap-1.5 min-w-0">
                <span className="text-xs font-bold text-white leading-tight truncate">{displayName}</span>
                {mfaBadge && (
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                      user?.userPreferences?.enable2FA
                        ? "bg-emerald-500/20 text-emerald-300"
                        : isJudgeMode
                          ? "bg-violet-500/25 text-violet-200 border border-violet-400/30"
                          : isDemoMode
                            ? "bg-amber-500/20 text-amber-300"
                            : "bg-white/10 text-[#9CA3AF]"
                    }`}
                  >
                    {mfaBadge}
                  </span>
                )}
              </div>
              <span className="text-[11px] text-[#6B7280] truncate">{displayEmail}</span>
            </div>
          </button>

          {isBackendUnavailable && (
            <button
              type="button"
              onClick={() => refetch()}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/15 transition-all cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Retry session</span>
            </button>
          )}

          {user ? (
            <button
              type="button"
              onClick={() => {
                closeMobile();
                setLogoutOpen(true);
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-bold text-[#9CA3AF] hover:bg-rose-500/15 hover:text-rose-400 transition-all cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              <span>Log out</span>
            </button>
          ) : (
            <Link
              href={APP_ROUTES.login}
              onClick={() => {
                clearJudgeModeCookie();
                closeMobile();
              }}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-bold text-[#B9F046] hover:bg-[#B9F046]/15 transition-all cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              <span>Sign in</span>
            </Link>
          )}
        </div>
      </aside>
      <LogoutDialog isOpen={logoutOpen} setIsOpen={setLogoutOpen} />

      {/* Column 2: Server List Rail (hidden on ML Workspace or <lg screens) */}
      {sidebarNav !== "workspace" && sidebarNav !== "workspace-guide" && (
        <section className="hidden lg:flex w-[290px] shrink-0 flex-col border-r border-[#D8DCE3] bg-[#F7F8FA]">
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

        <div className="border-t border-[#D8DCE3] p-4 bg-white/50 space-y-2">
          {onOpenJoinModal && (
            <button
              type="button"
              onClick={onOpenJoinModal}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#D0D5DD] bg-white py-2 text-xs font-extrabold text-[#101828] shadow-2xs transition-colors hover:border-[#153026] hover:bg-[#153026] hover:text-[#B9F046] cursor-pointer"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>JOIN ROOM CODE</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenOnboardModal}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#B9F046] py-2.5 text-xs font-black text-[#0A0B0D] shadow-sm transition-transform hover:bg-[#A5DF35] active:scale-[0.98] cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>+ ADD SERVER</span>
          </button>
        </div>
        </section>
      )}
    </>
  );
}
