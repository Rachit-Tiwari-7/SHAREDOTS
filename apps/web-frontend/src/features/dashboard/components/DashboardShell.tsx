"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { LiveToastOverlay } from "@/features/notifications/LiveToastOverlay";
import { OverviewPanel } from "@/features/overview";
import { useCoordinatorTelemetry } from "@/hooks/useCoordinatorTelemetry";
import { useLiveNotifications } from "@/hooks/useLiveNotifications";
import { type NotificationNavTarget, pushAppNotification } from "@/lib/notificationsStore";
import { parseDashboardNavParam, parseDashboardTabParam } from "@/lib/routes";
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

const MeshTopologyGalaxy = dynamic(
  () => import("@/features/galaxy").then((m) => m.MeshTopologyGalaxy),
  { ssr: false, loading: () => <PanelLoadingFallback label="interactive mesh" /> },
);

/** Root 3-column dashboard frame orchestrating navigation and code-split feature modules. */
export function DashboardShell({ initialNav = "servers" }: { initialNav?: SidebarNav } = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [viewMode, setViewMode] = useState<"standard" | "galaxy">("standard");
  const [sidebarNav, setSidebarNavState] = useState<SidebarNav>(
    () => parseDashboardNavParam(searchParams.get("nav")) ?? initialNav,
  );
  const [topTab, setTopTabState] = useState<TopSubTab>(
    () => parseDashboardTabParam(searchParams.get("tab")) ?? "overview",
  );
  const [showOnboardModal, setShowOnboardModal] = useState<boolean>(false);

  const syncRouteParams = useCallback(
    (nextNav: SidebarNav, nextTab: TopSubTab) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("nav", nextNav);
      params.set("tab", nextTab);
      router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  const navigateDashboard = useCallback(
    (nextNav: SidebarNav, nextTab: TopSubTab) => {
      setSidebarNavState(nextNav);
      setTopTabState(nextTab);
      syncRouteParams(nextNav, nextTab);
    },
    [syncRouteParams],
  );

  const setSidebarNav = useCallback(
    (nextNav: SidebarNav) => {
      setSidebarNavState(nextNav);
      syncRouteParams(nextNav, topTab);
    },
    [syncRouteParams, topTab],
  );

  const setTopTab = useCallback(
    (nextTab: TopSubTab) => {
      setTopTabState(nextTab);
      syncRouteParams(sidebarNav, nextTab);
    },
    [sidebarNav, syncRouteParams],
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
  } = useCoordinatorTelemetry();

  useLiveNotifications({
    online,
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
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#ECEEF2] text-[#101828]">
      <DashboardBrowserBar
        cliRoomId={cliRoomId}
        online={online}
        onOpenOnboardModal={() => setShowOnboardModal(true)}
      />

      <div className="flex flex-1 overflow-hidden">
        <DashboardSidebar
          sidebarNav={sidebarNav}
          onSelectSidebar={setSidebarNav}
          onSelectTopTab={setTopTab}
          workers={workers}
          activeWorkers={activeWorkers}
          shutdownWorkers={shutdownWorkers}
          selectedWorker={selectedWorker}
          onSelectWorker={setSelectedWorkerId}
          jobs={jobs}
          onOpenOnboardModal={() => setShowOnboardModal(true)}
        />

        <main className="flex flex-1 min-w-0 flex-col overflow-y-auto bg-[#F2F4F7]">
          <DashboardTopNav
            topTab={
              sidebarNav === "account" ||
              sidebarNav === "sessions" ||
              sidebarNav === "notifications" ||
              sidebarNav === "finances" ||
              sidebarNav === "settings" ||
              sidebarNav === "help"
                ? null
                : topTab
            }
            onSelectTab={(tab) => {
              const nextNav: SidebarNav =
                tab === "benchmarks" ? "reports" : tab === "jobs" ? "backups" : "servers";
              navigateDashboard(nextNav, tab);
            }}
            onOpenSettings={() => setSidebarNav("settings")}
            onEnterGalaxy={() => setViewMode("galaxy")}
            runningJobsCount={jobs.filter((j) => j.status === "running").length}
            cliRoomId={cliRoomId}
          />

          <div
            className={
              sidebarNav === "help" ||
              sidebarNav === "account" ||
              sidebarNav === "sessions" ||
              sidebarNav === "settings" ||
              sidebarNav === "finances" ||
              sidebarNav === "notifications"
                ? "flex-1 bg-white"
                : "flex-1 p-6"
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
                onOpenAccount={() => setSidebarNav("account")}
                onEnterGalaxy={() => setViewMode("galaxy")}
              />
            ) : sidebarNav === "help" ? (
              <HelpPanel
                cliRoomId={cliRoomId}
                cliToken={cliToken}
                cliCoordinator={cliCoordinator}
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

      <LiveToastOverlay onNavigateTarget={handleNotificationNavigate} />
    </div>
  );
}
