"use client";

import {
  Activity,
  BarChart3,
  Bell,
  Cpu,
  CreditCard,
  FileText,
  Flame,
  Globe,
  HardDrive,
  HelpCircle,
  Layers,
  Network,
  Plus,
  Power,
  RotateCw,
  Server,
  Settings,
  Shield,
  Sparkles,
  Terminal,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type {
  BenchmarkReport,
  LiveJob,
  LiveWorker,
  OverviewData,
  RoomSummary,
} from "@/lib/types";
import { BenchmarksPanel } from "./BenchmarksPanel";
import { JobStudioPanel } from "./JobStudioPanel";
import { JobsTopologyPanel } from "./JobsTopologyPanel";
import { LiveLogsPanel } from "./LiveLogsPanel";
import { NodeOnboardingModal } from "./NodeOnboardingModal";
import { OverviewPanel } from "./OverviewPanel";
import { WorkersPanel } from "./WorkersPanel";
import { MeshTopologyGalaxy } from "./galaxy/MeshTopologyGalaxy";

type SidebarNav = "servers" | "reports" | "backups" | "notifications" | "finances" | "settings" | "help";
type TopSubTab = "overview" | "processes" | "firewall" | "jobs" | "benchmarks" | "logs";

export function DashboardShell() {
  const [viewMode, setViewMode] = useState<"standard" | "galaxy">("standard");
  const [sidebarNav, setSidebarNav] = useState<SidebarNav>("servers");
  const [topTab, setTopTab] = useState<TopSubTab>("overview");
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);

  const [online, setOnline] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [workers, setWorkers] = useState<LiveWorker[]>([]);
  const [jobs, setJobs] = useState<LiveJob[]>([]);
  const [benchmarks, setBenchmarks] = useState<BenchmarkReport[]>([]);
  const [showOnboardModal, setShowOnboardModal] = useState<boolean>(false);

  // CLI Control Bridge parameters
  const [cliRoomId, setCliRoomId] = useState<string | null>(null);
  const [cliToken, setCliToken] = useState<string | null>(null);
  const [cliCoordinator, setCliCoordinator] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const r = sp.get("room") || sp.get("roomId");
      const t = sp.get("token") || sp.get("secret");
      const c = sp.get("coordinator");
      if (r) setCliRoomId(r);
      if (t) setCliToken(t);
      if (c) setCliCoordinator(c);
    }
  }, []);

  useEffect(() => {
    let active = true;

    const refresh = async () => {
      try {
        const headers: Record<string, string> = {};
        if (cliCoordinator) {
          headers["x-sharedots-coordinator"] = cliCoordinator;
        }

        const [ovRes, rmRes, wkRes, jbRes, bmRes] = await Promise.all([
          fetch("/api/coordinator/overview", { headers, cache: "no-store" }),
          fetch("/api/coordinator/rooms", { headers, cache: "no-store" }),
          fetch("/api/coordinator/workers", { headers, cache: "no-store" }),
          fetch("/api/coordinator/jobs", { headers, cache: "no-store" }),
          fetch("/api/coordinator/benchmarks", { headers, cache: "no-store" }),
        ]);

        if (!ovRes.ok) {
          throw new Error(`Coordinator returned HTTP ${ovRes.status}`);
        }

        const ovData = (await ovRes.json()) as OverviewData;
        const rmData = (await rmRes.json()) as { rooms?: RoomSummary[] };
        const wkData = (await wkRes.json()) as { workers?: LiveWorker[] };
        const jbData = (await jbRes.json()) as { jobs?: LiveJob[] };
        const bmData = (await bmRes.json()) as { benchmarks?: BenchmarkReport[] };

        if (!active) return;
        setOverview(ovData);
        setRooms(rmData.rooms ?? []);
        const wList = wkData.workers ?? [];
        setWorkers(wList);
        setJobs(jbData.jobs ?? []);
        setBenchmarks(bmData.benchmarks ?? []);
        setOnline(true);
        setErrorMsg(null);

        // Auto-select first worker if none selected
        if (!selectedWorkerId && wList.length > 0) {
          const firstOnline = wList.find((w) => w.status !== "offline") || wList[0];
          if (firstOnline) setSelectedWorkerId(firstOnline.workerId);
        }
      } catch (err) {
        if (!active) return;
        setOnline(false);
        setErrorMsg(err instanceof Error ? err.message : "Coordinator unreachable");
      }
    };

    void refresh();
    const timer = setInterval(() => void refresh(), 2500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [cliCoordinator, selectedWorkerId]);

  const activeWorkers = useMemo(() => workers.filter((w) => w.status !== "offline"), [workers]);
  const shutdownWorkers = useMemo(() => workers.filter((w) => w.status === "offline"), [workers]);

  const selectedWorker = useMemo(
    () => workers.find((w) => w.workerId === selectedWorkerId) || activeWorkers[0] || workers[0],
    [workers, selectedWorkerId, activeWorkers]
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
      {/* 1. Safari Window Bar */}
      <div className="flex h-11 w-full shrink-0 items-center justify-between border-b border-[#D8DCE3] bg-[#E3E6EB] px-4">
        {/* Window controls */}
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

        {/* Browser URL Input pill */}
        <div className="flex w-[480px] max-w-[50%] items-center justify-center gap-2 rounded-md border border-[#D0D5DD] bg-white/80 py-1 text-xs text-[#475467] shadow-inner backdrop-blur-xs">
          <Globe className="h-3.5 w-3.5 text-[#98A2B3]" />
          <span className="font-medium tracking-tight">sharedots.mesh</span>
          <span className="text-[11px] text-[#98A2B3]">/</span>
          <span className="font-mono text-[11px] text-[#101828]">
            {cliRoomId ? `room/${cliRoomId}` : "overview"}
          </span>
          <span className="ml-1 flex h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
        </div>

        {/* Right action icons */}
        <div className="flex items-center gap-3 text-[#64748B]">
          <button
            type="button"
            onClick={() => setViewMode("galaxy")}
            className="flex items-center gap-1.5 rounded-lg bg-[#111315] hover:bg-black text-[#B9F046] px-3 py-1 text-xs font-bold transition shadow-xs border border-[#27272A]"
            title="Explore the interactive mesh map"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Interactive View</span>
          </button>

          <div className="flex items-center gap-1.5 rounded bg-white/60 px-2 py-0.5 text-[11px] font-bold text-black border border-[#D0D5DD]">
            <span className={`h-2 w-2 rounded-full ${online ? "bg-emerald-500" : "bg-rose-500"}`} />
            {online ? "CONNECTED" : "DISCONNECTED"}
          </div>
          <button
            type="button"
            onClick={() => setShowOnboardModal(true)}
            title="Add Node"
            className="hover:text-black"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* 2. Main 3-Column Studio Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* ======================================================== */}
        {/* COLUMN 1: Dark Left Navigation Rail (Width: 220px)      */}
        {/* ======================================================== */}
        <aside className="flex w-[220px] shrink-0 flex-col justify-between border-r border-[#1F2328] bg-[#111315] text-[#9CA3AF]">
          <div>
            {/* Brand Logo */}
            <div className="flex h-16 items-center px-6">
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded bg-[#B9F046] text-black font-black text-xs">
                  SD
                </div>
                <span className="font-mono text-base font-extrabold tracking-tight text-white">
                  s.host<span className="text-[#B9F046]">.</span>
                </span>
              </div>
            </div>

            {/* Navigation links */}
            <nav className="mt-2 space-y-1 px-3">
              <div
                onClick={() => {
                  setSidebarNav("servers");
                  setTopTab("overview");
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
                      setShowOnboardModal(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.stopPropagation();
                        setShowOnboardModal(true);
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
                  setSidebarNav("reports");
                  setTopTab("benchmarks");
                }}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-xs font-bold transition-all ${
                  sidebarNav === "reports"
                    ? "bg-[#B9F046] text-[#0A0B0D]"
                    : "text-[#9CA3AF] hover:bg-[#1C1F23] hover:text-white"
                }`}
              >
                <FileText className="h-4 w-4" />
                <span>Reports & Bench</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSidebarNav("backups");
                  setTopTab("jobs");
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
                onClick={() => setSidebarNav("notifications")}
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
                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#E02424] text-[9px] font-extrabold text-white">
                  {jobs.filter((j) => j.status === "failed").length || 2}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setSidebarNav("finances")}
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
                onClick={() => setSidebarNav("settings")}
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
                onClick={() => setSidebarNav("help")}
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

          {/* User Profile Pill at bottom */}
          <div className="border-t border-[#1F2328] p-3">
            <div className="flex items-center gap-2.5 rounded-lg p-2 hover:bg-[#1C1F23] transition-colors cursor-pointer">
              <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-[#B9F046] to-[#153026] flex items-center justify-center text-black font-extrabold text-xs">
                RT
              </div>
              <div className="flex flex-1 flex-col truncate">
                <span className="text-xs font-bold text-white leading-tight">Sharedots Operator</span>
                <span className="text-[11px] text-[#6B7280] truncate">r.operator@mesh</span>
              </div>
            </div>
          </div>
        </aside>

        {/* ======================================================== */}
        {/* COLUMN 2: Server List Column (Width: 290px)             */}
        {/* ======================================================== */}
        <section className="flex w-[290px] shrink-0 flex-col border-r border-[#D8DCE3] bg-[#F7F8FA]">
          {/* Active / Shutdown Servers lists */}
          <div className="flex-1 overflow-y-auto p-4 space-y-6">
            {/* Active Servers Header */}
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
                    const ramGb = Math.round(w.capabilities.memory.total / (1024 ** 3));
                    const cores = w.capabilities.cpu.cores;
                    const ip = w.ip || "10.0.0.1";

                    return (
                      <div
                        key={w.workerId}
                        onClick={() => setSelectedWorkerId(w.workerId)}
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

            {/* Shutdown / Inactive Servers Header */}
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
                    const ramGb = Math.round(w.capabilities.memory.total / (1024 ** 3));
                    const cores = w.capabilities.cpu.cores;
                    const ip = w.ip || "offline";

                    return (
                      <div
                        key={w.workerId}
                        onClick={() => setSelectedWorkerId(w.workerId)}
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

          {/* Bottom Lime Button "+ ADD SERVER" */}
          <div className="border-t border-[#D8DCE3] p-4 bg-white/50">
            <button
              type="button"
              onClick={() => setShowOnboardModal(true)}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#B9F046] py-2.5 text-xs font-black text-[#0A0B0D] shadow-sm transition-transform hover:bg-[#A5DF35] active:scale-[0.98]"
            >
              <Plus className="h-4 w-4" />
              <span>+ ADD SERVER</span>
            </button>
          </div>
        </section>

        {/* ======================================================== */}
        {/* COLUMN 3: Server Detail & Workspace Stage (Flex-1)      */}
        {/* ======================================================== */}
        <main className="flex flex-1 flex-col overflow-y-auto bg-[#F2F4F7]">
          {/* Top Bar with Dark Tab Pills & Settings */}
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-[#D8DCE3] bg-white px-6">
            {/* Top Tabs */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTopTab("overview")}
                className={`rounded-md px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                  topTab === "overview"
                    ? "bg-[#153026] text-white shadow-xs"
                    : "text-[#64748B] hover:text-[#101828] hover:bg-[#F2F4F7]"
                }`}
              >
                Overview
              </button>

              <button
                type="button"
                onClick={() => setTopTab("processes")}
                className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                  topTab === "processes"
                    ? "bg-[#153026] text-white shadow-xs"
                    : "text-[#64748B] hover:text-[#101828] hover:bg-[#F2F4F7]"
                }`}
              >
                <span>Processes</span>
                <span className="text-[10px] bg-[#E2E8F0] px-1.5 py-0.2 rounded-full text-[#0A0B0D] font-mono">
                  {jobs.filter((j) => j.status === "running").length || 5}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setTopTab("firewall")}
                className={`rounded-md px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                  topTab === "firewall"
                    ? "bg-[#153026] text-white shadow-xs"
                    : "text-[#64748B] hover:text-[#101828] hover:bg-[#F2F4F7]"
                }`}
              >
                Firewall / Mesh
              </button>

              <button
                type="button"
                onClick={() => setTopTab("jobs")}
                className={`rounded-md px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                  topTab === "jobs"
                    ? "bg-[#153026] text-white shadow-xs"
                    : "text-[#64748B] hover:text-[#101828] hover:bg-[#F2F4F7]"
                }`}
              >
                DAG Topology
              </button>

              <button
                type="button"
                onClick={() => setTopTab("benchmarks")}
                className={`rounded-md px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                  topTab === "benchmarks"
                    ? "bg-[#153026] text-white shadow-xs"
                    : "text-[#64748B] hover:text-[#101828] hover:bg-[#F2F4F7]"
                }`}
              >
                Benchmarks
              </button>

              <button
                type="button"
                onClick={() => setTopTab("logs")}
                className={`flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                  topTab === "logs"
                    ? "bg-[#153026] text-white shadow-xs"
                    : "text-[#64748B] hover:text-[#101828] hover:bg-[#F2F4F7]"
                }`}
              >
                <Terminal className="h-3.5 w-3.5" />
                <span>Logs</span>
              </button>

              <button
                type="button"
                onClick={() => setViewMode("galaxy")}
                className="flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-extrabold text-[#0A0B0D] bg-[#B9F046] hover:bg-[#A3E635] transition-all shadow-xs"
                title="Explore the interactive mesh map"
              >
                <Sparkles className="h-3.5 w-3.5 text-black" />
                <span>Interactive mesh</span>
              </button>
            </div>

            {/* Gear / Quick actions */}
            <div className="flex items-center gap-3">
              {cliRoomId && (
                <span className="font-mono text-xs text-[#64748B] bg-[#F2F4F7] px-2 py-1 rounded border border-[#E2E8F0]">
                  Room: <b className="text-black">{cliRoomId}</b>
                </span>
              )}
              <button
                type="button"
                onClick={() => setTopTab("overview")}
                className="text-[#64748B] hover:text-black transition-colors"
                title="Settings"
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Dynamic Content View Area */}
          <div className="flex-1 p-6">
            {topTab === "overview" && (
              <OverviewPanel
                overview={overview}
                workers={workers}
                selectedWorker={selectedWorker}
                onSelectWorker={setSelectedWorkerId}
              />
            )}

            {topTab === "processes" && (
              <JobsTopologyPanel workers={workers} jobs={jobs} />
            )}

            {topTab === "firewall" && (
              <WorkersPanel rooms={rooms} workers={workers} />
            )}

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

            {topTab === "benchmarks" && (
              <BenchmarksPanel benchmarks={benchmarks} />
            )}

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

      {/* Node Onboarding Modal */}
      <NodeOnboardingModal
        isOpen={showOnboardModal}
        onClose={() => setShowOnboardModal(false)}
        rooms={rooms}
        workers={workers}
        initialRoomId={cliRoomId || undefined}
        initialToken={cliToken || undefined}
        initialCoordinator={cliCoordinator || undefined}
      />
    </div>
  );
}
