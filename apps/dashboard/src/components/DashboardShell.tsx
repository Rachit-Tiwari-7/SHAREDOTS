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
    <div className="min-h-screen text-black antialiased selection:bg-black selection:text-white">
      {/* Top Machined Metallic Navigation Header */}
      <header className="sticky top-0 z-40 border-b border-silver-400 bg-gradient-to-b from-silver-50 via-silver-100 to-silver-200 shadow-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3">
          {/* Logo & Platform Name */}
          <div className="flex items-center gap-3">
            <div className="relative flex h-9 w-9 items-center justify-center rounded-md bg-black shadow-md border border-silver-500">
              <span className="font-mono text-sm font-black tracking-wider text-white">
                SD
              </span>
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-silver-300 opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-silver-400 border border-black" />
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-black tracking-tight text-black uppercase">
                  SHAREDOTS CONTROL PLANE
                </h1>
                <span className="rounded bg-silver-300 px-1.5 py-0.2 font-mono text-[10px] font-black uppercase text-black border border-silver-500">
                  v0.1.9
                </span>
              </div>
              <p className="text-[11px] font-semibold text-silver-700">
                P2P WireGuard Mesh · Guided Self-Scheduling ($K = \lceil R / (F \cdot P) \rceil$)
              </p>
            </div>
          </div>

          {/* Room Pills & Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            {cliRoomId && (
              <span className="flex items-center gap-1.5 rounded-md border border-black bg-black text-white px-2.5 py-1 font-mono text-xs shadow-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-silver-300 animate-ping" />
                ROOM: <strong className="text-white">{cliRoomId}</strong>
              </span>
            )}

            <button
              type="button"
              onClick={() => setShowOnboardModal(true)}
              className="group relative flex items-center gap-1.5 overflow-hidden rounded-md bg-black px-3.5 py-1.5 text-xs font-black text-white shadow-sm transition-all duration-200 hover:bg-silver-900 border border-silver-600 active:scale-[0.98]"
            >
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent group-hover:animate-metallic-shine" />
              <PlusCircle className="h-3.5 w-3.5 text-silver-300" />
              <span>+ Add Compute Node</span>
            </button>

            <span
              className={`flex items-center gap-2 rounded-md border px-2.5 py-1 font-mono text-xs font-bold shadow-xs ${
                online
                  ? "border-emerald-600 bg-emerald-100 text-emerald-950"
                  : "border-rose-600 bg-rose-100 text-rose-950"
              }`}
            >
              <span className="relative flex h-2 w-2">
                {online && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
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
        <div className="border-t border-silver-400/80 bg-silver-200/60 px-6">
          <nav className="mx-auto flex max-w-7xl gap-1 py-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-black transition-all duration-150 ${
                    active
                      ? "bg-black text-white shadow-sm border border-black"
                      : "text-silver-700 hover:bg-silver-300/80 hover:text-black"
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 ${active ? "text-silver-200" : "text-silver-600"}`} />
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
          <div className="rounded-md border border-rose-400 bg-rose-100 p-3.5 text-xs text-rose-950 shadow-sm">
            <strong className="font-black text-black">Coordinator unreachable:</strong> {errorMsg}.
            Check if coordinator is online at{" "}
            <code className="rounded bg-black text-white px-2 py-0.5 font-mono font-bold">
              https://sharedots.onrender.com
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
