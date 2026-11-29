"use client";

import { ChevronDown, Plus, Server } from "lucide-react";
import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuthContext } from "@/context/auth-provider";
import { LiveToastOverlay } from "@/features/notifications/LiveToastOverlay";
import { OverviewPanel } from "@/features/overview";
import { useCoordinatorTelemetry } from "@/hooks/useCoordinatorTelemetry";
import { useLiveNotifications } from "@/hooks/useLiveNotifications";
import { clearJudgeModeCookie } from "@/lib/demo-profile";
import { type NotificationNavTarget, pushAppNotification } from "@/lib/notificationsStore";
import { APP_ROUTES, parseDashboardNavParam, parseDashboardTabParam } from "@/lib/routes";
import { DEFAULT_COORDINATOR_URL } from "@/lib/siteConfig";
import { DashboardSidebar, type SidebarNav } from "./DashboardSidebar";
import { DashboardBrowserBar, DashboardTopNav, type TopSubTab } from "./DashboardTopBar";

function PanelLoadingFallback({ label }: { label: string }) {
  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center text-xs font-mono text-[#64748B] shadow-xs">
      Loading {label}...
    </div>
  );
}

// Code-split feature views so each workspace tab loads its own bundle on demand
const JobsTopologyPanel = dynamic(
  () => import("@/features/processes").then((m) => m.JobsTopologyPanel),
  { loading: () => <PanelLoadingFallback label="mesh process topology" /> },
);

const WorkersPanel = dynamic(
  () => import("@/features/workers").then((m) => m.WorkersPanel),
  { loading: () => <PanelLoadingFallback label="fleet workers" /> },
);

const JobStudioPanel = dynamic(
  () => import("@/features/job-studio").then((m) => m.JobStudioPanel),
  { loading: () => <PanelLoadingFallback label="job studio" /> },
);

const WorkspacePanel = dynamic(
  () => import("@/features/workspace").then((m) => m.WorkspacePanel),
  { loading: () => <PanelLoadingFallback label="ML workspace" /> },
);

const WorkspaceGuidePanel = dynamic(
  () => import("@/features/workspace").then((m) => m.WorkspaceGuidePanel),
  { loading: () => <PanelLoadingFallback label="ML workspace user guide" /> },
);

const BenchmarksPanel = dynamic(
  () => import("@/features/benchmarks").then((m) => m.BenchmarksPanel),
  { loading: () => <PanelLoadingFallback label="benchmarks" /> },
);

const LiveLogsPanel = dynamic(
  () => import("@/features/logs").then((m) => m.LiveLogsPanel),
  { loading: () => <PanelLoadingFallback label="live backend logs" /> },
);

const NotificationsPanel = dynamic(
  () => import("@/features/notifications/NotificationsPanel").then((m) => m.NotificationsPanel),
  { loading: () => <PanelLoadingFallback label="notifications" /> },
);

const ResourceQuotaPanel = dynamic(
  () => import("@/features/quota/ResourceQuotaPanel").then((m) => m.ResourceQuotaPanel),
  { loading: () => <PanelLoadingFallback label="resource quota" /> },
);

const SettingsPanel = dynamic(
  () => import("@/features/settings/SettingsPanel").then((m) => m.SettingsPanel),
  { loading: () => <PanelLoadingFallback label="settings" /> },
);

const AccountPanel = dynamic(
  () => import("@/features/settings/AccountPanel").then((m) => m.AccountPanel),
  { loading: () => <PanelLoadingFallback label="account & security" /> },
);

const HelpPanel = dynamic(
  () => import("@/features/help/HelpPanel").then((m) => m.HelpPanel),
  { loading: () => <PanelLoadingFallback label="help & reference" /> },
);

const NodeOnboardingModal = dynamic(
  () => import("@/features/onboarding").then((m) => m.NodeOnboardingModal),
  { ssr: false },
);

const JoinRoomModal = dynamic(
  () => import("@/features/onboarding").then((m) => m.JoinRoomModal),
  { ssr: false },
);

const MeshTopologyGalaxy = dynamic(
  () => import("@/features/galaxy").then((m) => m.MeshTopologyGalaxy),
  { ssr: false, loading: () => <PanelLoadingFallback label="interactive mesh" /> },
);

/** Root 3-column dashboard frame orchestrating navigation and code-split feature modules. */
export function DashboardShell({ initialNav = "servers" }: { initialNav?: SidebarNav } = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user, isLoading, isDemoMode, isJudgeMode, isBackendUnavailable, refetch } =
    useAuthContext();

  const [viewMode, setViewMode] = useState<"standard" | "galaxy">("standard");
  const [sidebarNav, setSidebarNavState] = useState<SidebarNav>(
    () => parseDashboardNavParam(searchParams.get("nav")) ?? initialNav,
  );
  const [topTab, setTopTabState] = useState<TopSubTab>(
    () => parseDashboardTabParam(searchParams.get("tab")) ?? "overview",
  );
  const [showOnboardModal, setShowOnboardModal] = useState<boolean>(false);
  const [showJoinModal, setShowJoinModal] = useState<boolean>(false);
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);
  const [mobileServersOpen, setMobileServersOpen] = useState<boolean>(false);

  const syncRouteParams = useCallback(
    (nextNav: SidebarNav, nextTab: TopSubTab) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("nav", nextNav);
      params.set("tab", nextTab);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const sidebarNavRef = useRef<SidebarNav>(sidebarNav);
  const topTabRef = useRef<TopSubTab>(topTab);
  sidebarNavRef.current = sidebarNav;
  topTabRef.current = topTab;

  const navigateDashboard = useCallback(
    (nextNav: SidebarNav, nextTab: TopSubTab) => {
      sidebarNavRef.current = nextNav;
      topTabRef.current = nextTab;
      setSidebarNavState(nextNav);
      setTopTabState(nextTab);
      syncRouteParams(nextNav, nextTab);
    },
    [syncRouteParams],
  );

  const setSidebarNav = useCallback(
    (nextNav: SidebarNav) => {
      sidebarNavRef.current = nextNav;
      setSidebarNavState(nextNav);
      syncRouteParams(nextNav, topTabRef.current);
    },
    [syncRouteParams],
  );

  const setTopTab = useCallback(
    (nextTab: TopSubTab) => {
      topTabRef.current = nextTab;
      setTopTabState(nextTab);
      syncRouteParams(sidebarNavRef.current, nextTab);
    },
    [syncRouteParams],
  );

  const lastSyncedSearchRef = useRef<string>(searchParams.toString());

  useEffect(() => {
    const currentSearch = searchParams.toString();
    if (currentSearch === lastSyncedSearchRef.current) return;
    lastSyncedSearchRef.current = currentSearch;

    const paramNav = parseDashboardNavParam(searchParams.get("nav"));
    const paramTab = parseDashboardTabParam(searchParams.get("tab"));
    if (paramNav) setSidebarNavState(paramNav);
    if (paramTab) setTopTabState(paramTab);
  }, [searchParams]);

  const {
    online,
    errorMsg,
    overview,
    rooms,
    workers,
    activeWorkers,
    shutdownWorkers,
    selectedWorker,
    setSelectedWorkerId,
    jobs,
    benchmarks,
    cliRoomId,
    cliToken,
    cliCoordinator,
    setCoordinatorUrl,
    joinRoom,
  } = useCoordinatorTelemetry();

  useLiveNotifications({
    online,
    errorMsg,
    overview,
    rooms,
    workers,
    jobs,
    benchmarks,
    coordinatorUrl: cliCoordinator,
    cliRoomId,
  });

  const handleNotificationNavigate = useCallback(
    (target: NotificationNavTarget) => {
      if (target.type === "sidebar") {
        setSidebarNav(target.nav);
      } else {
        const nextNav: SidebarNav =
          target.tab === "benchmarks"
            ? "reports"
            : target.tab === "jobs"
              ? "backups"
              : "servers";
        navigateDashboard(nextNav, target.tab);
      }
    },
    [navigateDashboard, setSidebarNav],
  );

  const handleChangeCoordinator = useCallback(
    (url: string | null) => {
      setCoordinatorUrl(url);
      pushAppNotification({
        kind: "info",
        category: "settings",
        title: "Coordinator endpoint updated",
        detail: `Dashboard switched telemetry endpoint to ${url || `${DEFAULT_COORDINATOR_URL} (default)`}.`,
        actionLabel: "Overview",
        actionTarget: { type: "tab", tab: "overview" },
      });
    },
    [setCoordinatorUrl],
  );

  if (viewMode === "galaxy") {
    return (
      <MeshTopologyGalaxy
        onExit={() => setViewMode("standard")}
        workers={workers}
        jobs={jobs}
        rooms={rooms}
        online={online}
        hasSnapshot={overview !== null}
        currentRoomId={cliRoomId || undefined}
        roomToken={cliToken || undefined}
        coordinatorUrl={cliCoordinator || undefined}
      />
    );
  }

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#ECEEF2] text-[#101828]">
      <DashboardBrowserBar
        cliRoomId={cliRoomId}
        online={online}
        onOpenOnboardModal={() => setShowOnboardModal(true)}
        onOpenMobileMenu={() => setMobileNavOpen(true)}
      />

      <div className="flex flex-1 min-h-0 overflow-hidden">
        <DashboardSidebar
          sidebarNav={sidebarNav}
          onSelectSidebar={setSidebarNav}
          onSelectTopTab={setTopTab}
          onNavigate={navigateDashboard}
          workers={workers}
          activeWorkers={activeWorkers}
          shutdownWorkers={shutdownWorkers}
          selectedWorker={selectedWorker}
          onSelectWorker={setSelectedWorkerId}
          jobs={jobs}
          onOpenOnboardModal={() => setShowOnboardModal(true)}
          onOpenJoinModal={() => setShowJoinModal(true)}
          mobileNavOpen={mobileNavOpen}
          onCloseMobileNav={() => setMobileNavOpen(false)}
        />

        <main className="flex flex-1 min-w-0 flex-col overflow-y-auto overflow-x-hidden bg-[#F2F4F7]">
          <DashboardTopNav
            topTab={
              sidebarNav === "account" ||
              sidebarNav === "sessions" ||
              sidebarNav === "notifications" ||
              sidebarNav === "finances" ||
              sidebarNav === "settings" ||
              sidebarNav === "help" ||
              sidebarNav === "workspace-guide"
                ? null
                : topTab
            }
            onSelectTab={(tab) => {
              const nextNav: SidebarNav =
                tab === "benchmarks"
                  ? "reports"
                  : tab === "jobs"
                    ? "backups"
                    : tab === "workspace"
                      ? "workspace"
                      : "servers";
              navigateDashboard(nextNav, tab);
            }}
            onOpenSettings={() => setSidebarNav("settings")}
            onOpenJoinModal={() => setShowJoinModal(true)}
            onEnterGalaxy={() => setViewMode("galaxy")}
            runningJobsCount={jobs.filter((j) => j.status === "running").length}
            cliRoomId={cliRoomId}
          />

          {isBackendUnavailable && !user && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
              <span>
                <strong>Auth backend unavailable.</strong> Could not resolve your session profile.
              </span>
              <button
                type="button"
                onClick={() => refetch()}
                className="rounded-md border border-amber-300 bg-white px-2.5 py-1 font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                Retry
              </button>
            </div>
          )}

          {!isLoading && isDemoMode && !user && !(cliRoomId && cliToken) && (
            <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-xs text-[#334155]">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={`shrink-0 whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    isJudgeMode
                      ? "bg-violet-100 text-violet-800"
                      : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {isJudgeMode ? "Judge" : "Demo"}
                </span>
                <span className="sm:hidden truncate text-[11px] text-[#475467]">
                  {isJudgeMode ? "Judge preview" : "Sample preview"}
                </span>
                <span className="hidden sm:inline truncate">
                  {isJudgeMode ? (
                    <>
                      Signed in via Judge Bypass as <strong>Judge</strong>. Sign in with an account for saved rooms, keys, and 2FA.
                    </>
                  ) : (
                    <>
                      Viewing sample mesh data as <strong>Sharedots Demo</strong>. Sign in to manage rooms, keys, and live actions.
                    </>
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  clearJudgeModeCookie();
                  router.push(APP_ROUTES.login);
                }}
                className="shrink-0 whitespace-nowrap rounded-md bg-[#153026] px-2.5 py-1 text-[11px] sm:text-xs font-semibold text-[#B9F046] hover:bg-[#1e4235] cursor-pointer"
              >
                Sign in
              </button>
            </div>
          )}

          {/* Compact Mobile/Tablet Node Switcher Bar (lg:hidden; preserves 290px rail untouched on desktop) */}
          {(sidebarNav === "servers" || sidebarNav === "reports" || sidebarNav === "backups") && (
            <div className="lg:hidden border-b border-[#D8DCE3] bg-[#F7F8FA] px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setMobileServersOpen((v) => !v)}
                  className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border border-[#D8DCE3] bg-white px-3 py-1.5 text-left cursor-pointer"
                >
                  <span className="flex min-w-0 items-center gap-2 text-xs font-bold text-[#101828]">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        selectedWorker && selectedWorker.status !== "offline"
                          ? "bg-emerald-500"
                          : "bg-slate-400"
                      }`}
                    />
                    <span className="truncate">
                      {selectedWorker
                        ? selectedWorker.capabilities.hostname ||
                          `worker-${selectedWorker.workerId.slice(0, 8)}`
                        : "No server selected"}
                    </span>
                    <span className="shrink-0 font-mono text-[10px] font-semibold text-[#64748B]">
                      ({activeWorkers.length}/{workers.length})
                    </span>
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 text-[#64748B] transition-transform ${
                      mobileServersOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => setShowJoinModal(true)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#D0D5DD] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#101828] shadow-xs cursor-pointer"
                >
                  <span>Join</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowOnboardModal(true)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#B9F046] px-2.5 py-1.5 text-[11px] font-black text-[#0A0B0D] shadow-xs cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </div>

              {mobileServersOpen && (
                <div className="mt-2.5 space-y-2 rounded-lg border border-[#E2E8F0] bg-white p-2.5 shadow-sm">
                  {workers.length === 0 ? (
                    <div className="flex items-center justify-center gap-1.5 py-2 text-xs text-[#64748B]">
                      <Server className="h-3.5 w-3.5" />
                      <span>No servers connected yet.</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-56 overflow-y-auto">
                      {workers.map((w) => {
                        const isSelected = selectedWorker?.workerId === w.workerId;
                        const isOffline = w.status === "offline";
                        const name = w.capabilities.hostname || `worker-${w.workerId.slice(0, 8)}`;
                        const ramGb = Math.round(w.capabilities.memory.total / 1024 ** 3);
                        return (
                          <button
                            key={w.workerId}
                            type="button"
                            onClick={() => {
                              setSelectedWorkerId(w.workerId);
                              setMobileServersOpen(false);
                            }}
                            className={`flex items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-[#153026] text-white"
                                : "border border-[#E2E8F0] bg-[#F8FAFC] text-[#101828]"
                            }`}
                          >
                            <span className="min-w-0 truncate font-bold">
                              {name} {isOffline ? "(offline)" : ""}
                            </span>
                            <span
                              className={`shrink-0 font-mono text-[10px] ${
                                isSelected ? "text-[#B9F046]" : "text-[#64748B]"
                              }`}
                            >
                              {w.capabilities.cpu.cores}C · {ramGb}G
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div
            className={
              sidebarNav === "help" ||
              sidebarNav === "account" ||
              sidebarNav === "sessions" ||
              sidebarNav === "settings" ||
              sidebarNav === "finances" ||
              sidebarNav === "notifications" ||
              sidebarNav === "workspace" ||
              sidebarNav === "workspace-guide"
                ? "flex-1 bg-white"
                : "flex-1 p-3 sm:p-4 lg:p-6"
            }
          >
            {sidebarNav === "notifications" ? (
              <NotificationsPanel
                online={online}
                onNavigateTarget={handleNotificationNavigate}
              />
            ) : sidebarNav === "finances" ? (
              <ResourceQuotaPanel
                overview={overview}
                workers={workers}
                rooms={rooms}
                cliRoomId={cliRoomId}
              />
            ) : sidebarNav === "account" ? (
              <AccountPanel section="security" />
            ) : sidebarNav === "sessions" ? (
              <AccountPanel section="sessions" />
            ) : sidebarNav === "settings" ? (
              <SettingsPanel
                online={online}
                cliRoomId={cliRoomId}
                cliToken={cliToken}
                cliCoordinator={cliCoordinator}
                onChangeCoordinator={handleChangeCoordinator}
                onOpenJoinModal={() => setShowJoinModal(true)}
                onOpenAccount={() => setSidebarNav("account")}
                onEnterGalaxy={() => setViewMode("galaxy")}
              />
            ) : sidebarNav === "help" ? (
              <HelpPanel
                cliRoomId={cliRoomId}
                cliToken={cliToken}
                cliCoordinator={cliCoordinator}
              />
            ) : sidebarNav === "workspace-guide" ? (
              <WorkspaceGuidePanel
                cliRoomId={cliRoomId}
                cliToken={cliToken}
                cliCoordinator={cliCoordinator}
                onOpenNotebook={() => navigateDashboard("workspace", "workspace")}
              />
            ) : (
              <>
                {topTab === "overview" && (
                  <OverviewPanel
                    overview={overview}
                    workers={workers}
                    jobs={jobs}
                    selectedWorker={selectedWorker}
                    onSelectWorker={setSelectedWorkerId}
                    onOpenOnboardModal={() => setShowOnboardModal(true)}
                    onOpenJoinModal={() => setShowJoinModal(true)}
                  />
                )}

                {topTab === "processes" && <JobsTopologyPanel workers={workers} jobs={jobs} />}

                {topTab === "firewall" && <WorkersPanel rooms={rooms} workers={workers} />}

                {topTab === "jobs" && (
                  <JobStudioPanel
                    rooms={rooms}
                    workers={workers}
                    initialRoomId={cliRoomId || undefined}
                    initialToken={cliToken || undefined}
                    initialCoordinator={cliCoordinator || undefined}
                    onJobSubmitted={() => setTopTab("processes")}
                  />
                )}

                {topTab === "workspace" && (
                  <WorkspacePanel
                    rooms={rooms}
                    workers={workers}
                    initialRoomId={cliRoomId || undefined}
                    initialToken={cliToken || undefined}
                    initialCoordinator={cliCoordinator || undefined}
                  />
                )}

                {topTab === "benchmarks" && <BenchmarksPanel benchmarks={benchmarks} />}

                {topTab === "logs" && (
                  <LiveLogsPanel
                    jobs={jobs}
                    workers={workers}
                    overview={overview}
                    online={online}
                    coordinatorUrl={cliCoordinator || undefined}
                  />
                )}
              </>
            )}
          </div>
        </main>
      </div>

      {showOnboardModal && (
        <NodeOnboardingModal
          isOpen={showOnboardModal}
          onClose={() => setShowOnboardModal(false)}
          rooms={rooms}
          workers={workers}
          initialRoomId={cliRoomId || undefined}
          initialToken={cliToken || undefined}
          initialCoordinator={cliCoordinator || undefined}
        />
      )}

      {showJoinModal && (
        <JoinRoomModal
          isOpen={showJoinModal}
          onClose={() => setShowJoinModal(false)}
          currentRoomId={cliRoomId}
          currentToken={cliToken}
          currentCoordinator={cliCoordinator}
          workers={workers}
          onJoinRoom={joinRoom}
        />
      )}

      <LiveToastOverlay onNavigateTarget={handleNotificationNavigate} />
    </div>
  );
}
