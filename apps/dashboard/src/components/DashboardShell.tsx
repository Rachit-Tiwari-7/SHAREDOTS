"use client";

import { Activity, BarChart3, Cpu, Network, PlusCircle, Server, Sparkles, ShieldCheck, Zap } from "lucide-react";
import { useEffect, useState } from "react";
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
import { NodeOnboardingModal } from "./NodeOnboardingModal";
import { OverviewPanel } from "./OverviewPanel";
import { WorkersPanel } from "./WorkersPanel";

type Tab = "overview" | "workers" | "jobs" | "jobstudio" | "benchmarks";

export function DashboardShell() {
  const [tab, setTab] = useState<Tab>("overview");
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
        setWorkers(wkData.workers ?? []);
        setJobs(jbData.jobs ?? []);
        setBenchmarks(bmData.benchmarks ?? []);
        setOnline(true);
        setErrorMsg(null);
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
  }, [cliCoordinator]);

  const navItems: Array<{ id: Tab; label: string; icon: typeof Activity }> = [
    { id: "overview", label: "Overview", icon: Activity },
    { id: "workers", label: "Rooms & Workers", icon: Server },
    { id: "jobs", label: "Jobs & Topology", icon: Network },
    { id: "jobstudio", label: "Job Studio", icon: Cpu },
    { id: "benchmarks", label: "Benchmarks", icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen text-slate-900 antialiased selection:bg-black selection:text-white">
      {/* Top Metallic Frosted Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-silver-300/80 bg-white/80 shadow-[0_4px_20px_rgba(0,0,0,0.04)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          {/* Logo & Platform Name */}
          <div className="flex items-center gap-3.5">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-black shadow-lg shadow-black/20 ring-1 ring-white/20">
              <span className="font-mono text-base font-extrabold tracking-wider text-silver-100">
                SD
              </span>
              <span className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-silver-300 ring-2 ring-white">
                <span className="h-2 w-2 rounded-full bg-black" />
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-extrabold tracking-tight text-black">
                  SHAREDOTS
                </h1>
                <span className="rounded-full bg-silver-200/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black border border-silver-300">
                  v0.1.9 Control Plane
                </span>
              </div>
              <p className="text-[11px] font-medium text-silver-600">
                Decentralized P2P Mesh · Guided Dynamic Work-Stealing
              </p>
            </div>
          </div>

          {/* Room Pills & Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {cliRoomId && (
              <span className="flex items-center gap-1.5 rounded-lg border border-black/10 bg-black text-silver-100 px-3 py-1 font-mono text-xs shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-silver-300 animate-ping" />
                ROOM: <strong className="text-white">{cliRoomId}</strong>
              </span>
            )}

            <button
              type="button"
              onClick={() => setShowOnboardModal(true)}
              className="group relative flex items-center gap-2 overflow-hidden rounded-lg bg-black px-4 py-2 text-xs font-semibold text-white shadow-md transition-all duration-300 hover:scale-[1.02] hover:bg-neutral-900 hover:shadow-black/25 active:scale-[0.98]"
            >
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/20 to-transparent group-hover:animate-shimmer" />
              <PlusCircle className="h-4 w-4 text-silver-300 transition-transform group-hover:rotate-90" />
              <span>+ Add Compute Node</span>
            </button>

            <span
              className={`flex items-center gap-2 rounded-lg border px-3 py-1.5 font-mono text-xs font-medium shadow-sm ${
                online
                  ? "border-emerald-300/80 bg-emerald-50 text-emerald-900"
                  : "border-rose-300/80 bg-rose-50 text-rose-900"
              }`}
            >
              <span className="relative flex h-2 w-2">
                {online && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                )}
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    online ? "bg-emerald-600" : "bg-rose-600"
                  }`}
                />
              </span>
              {online ? "COORDINATOR ONLINE" : "OFFLINE"}
            </span>
          </div>
        </div>

        {/* Tab Navigation Strip */}
        <div className="border-t border-silver-200/70 bg-silver-50/50">
          <nav className="mx-auto flex max-w-7xl gap-1.5 px-6 py-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 ${
                    active
                      ? "bg-black text-white shadow-sm shadow-black/10 scale-[1.02]"
                      : "text-silver-600 hover:bg-silver-200/70 hover:text-black"
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? "text-silver-300" : "text-silver-500"}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Dashboard Canvas */}
      <main className="mx-auto max-w-7xl px-6 py-6 space-y-6">
        {/* Offline Alert */}
        {!online && errorMsg && (
          <div className="rounded-xl border border-rose-300 bg-rose-50/90 p-4 shadow-sm text-xs text-rose-900 backdrop-blur">
            <strong className="font-bold text-rose-950">Coordinator unreachable:</strong> {errorMsg}.
            Check if the backend server is running on Render or locally with{" "}
            <code className="rounded bg-white px-2 py-0.5 font-mono font-semibold text-black border border-rose-200">
              pnpm coordinator:start
            </code>
          </div>
        )}

        {/* Dynamic Panels */}
        {tab === "overview" && <OverviewPanel overview={overview} workers={workers} />}
        {tab === "workers" && <WorkersPanel rooms={rooms} workers={workers} />}
        {tab === "jobs" && <JobsTopologyPanel workers={workers} jobs={jobs} />}
        {tab === "jobstudio" && (
          <JobStudioPanel
            rooms={rooms}
            workers={workers}
            initialRoomId={cliRoomId || undefined}
            initialToken={cliToken || undefined}
            initialCoordinator={cliCoordinator || undefined}
            onJobSubmitted={() => setTab("jobs")}
          />
        )}
        {tab === "benchmarks" && <BenchmarksPanel benchmarks={benchmarks} />}
      </main>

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
