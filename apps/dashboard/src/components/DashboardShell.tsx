"use client";

import { Activity, BarChart3, Cpu, Network, PlusCircle, Server } from "lucide-react";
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
    <div className="min-h-screen bg-navy-950 text-slate-200">
      <header className="border-b border-slate-800/90 bg-navy-900/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-blue-500/40 bg-blue-500/10 font-mono text-sm font-bold text-blue-400">
              SD
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight text-slate-100">
                SHAREDOTS CONTROL PLANE
              </h1>
              <p className="text-[11px] text-slate-400">
                Universal Distributed Compute Network · Live Telemetry
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {cliRoomId && (
              <span className="flex items-center gap-1.5 rounded-full border border-cyan-500/40 bg-cyan-500/10 px-3 py-1 font-mono text-xs text-cyan-300">
                <span className="h-2 w-2 rounded-full bg-cyan-400" />
                CLI: {cliRoomId}
              </span>
            )}

            <button
              type="button"
              onClick={() => setShowOnboardModal(true)}
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-md shadow-blue-500/20 transition hover:bg-blue-500"
            >
              <PlusCircle className="h-4 w-4" />
              + Add Compute Node
            </button>

            <span
              className={`flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-xs ${
                online
                  ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                  : "border-rose-500/40 bg-rose-500/10 text-rose-300"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${online ? "bg-emerald-400" : "bg-rose-400"}`}
              />
              {online ? "COORDINATOR ONLINE" : "COORDINATOR OFFLINE"}
            </span>
          </div>
        </div>

        <nav className="mx-auto flex max-w-7xl gap-1 px-6">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-medium transition ${
                  active
                    ? "border-blue-500 text-blue-300"
                    : "border-transparent text-slate-400 hover:text-slate-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-6">
        {!online && errorMsg && (
          <div className="mb-6 rounded-lg border border-rose-500/30 bg-rose-950/30 p-4 text-xs text-rose-200">
            <strong>Coordinator unavailable:</strong> {errorMsg}. Start the coordinator with{" "}
            <code className="rounded bg-navy-900 px-1.5 py-0.5 font-mono">
              pnpm coordinator:start
            </code>
            .
          </div>
        )}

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
