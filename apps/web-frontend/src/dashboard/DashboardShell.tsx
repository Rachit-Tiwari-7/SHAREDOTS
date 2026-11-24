"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useCoordinatorTelemetry } from "@/hooks/useCoordinatorTelemetry";
import { OverviewPanel } from "@/features/overview";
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

const NodeOnboardingModal = dynamic(
  () => import("@/features/onboarding").then((m) => m.NodeOnboardingModal),
  { ssr: false },
);

const MeshTopologyGalaxy = dynamic(
  () => import("@/features/galaxy").then((m) => m.MeshTopologyGalaxy),
  { ssr: false, loading: () => <PanelLoadingFallback label="interactive mesh" /> },
);

/** Root 3-column dashboard frame orchestrating navigation and code-split feature modules. */
export function DashboardShell() {
  const [viewMode, setViewMode] = useState<"standard" | "galaxy">("standard");
  const [sidebarNav, setSidebarNav] = useState<SidebarNav>("servers");
  const [topTab, setTopTab] = useState<TopSubTab>("overview");
  const [showOnboardModal, setShowOnboardModal] = useState<boolean>(false);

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
  } = useCoordinatorTelemetry();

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

        <main className="flex flex-1 flex-col overflow-y-auto bg-[#F2F4F7]">
          <DashboardTopNav
            topTab={topTab}
            onSelectTab={setTopTab}
            onEnterGalaxy={() => setViewMode("galaxy")}
            runningJobsCount={jobs.filter((j) => j.status === "running").length}
            cliRoomId={cliRoomId}
          />

          <div className="flex-1 p-6">
            {topTab === "overview" && (
              <OverviewPanel
                overview={overview}
                workers={workers}
                selectedWorker={selectedWorker}
                onSelectWorker={setSelectedWorkerId}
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
    </div>
  );
}
