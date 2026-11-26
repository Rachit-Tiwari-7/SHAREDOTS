"use client";

import { useEffect, useMemo, useState } from "react";
import type {
  BenchmarkReport,
  LiveJob,
  LiveWorker,
  OverviewData,
  RoomSummary,
} from "@/lib/types";

export interface CoordinatorTelemetryState {
  online: boolean;
  errorMsg: string | null;
  overview: OverviewData | null;
  rooms: RoomSummary[];
  workers: LiveWorker[];
  activeWorkers: LiveWorker[];
  shutdownWorkers: LiveWorker[];
  selectedWorkerId: string | null;
  selectedWorker: LiveWorker | undefined;
  setSelectedWorkerId: (id: string | null) => void;
  jobs: LiveJob[];
  benchmarks: BenchmarkReport[];
  cliRoomId: string | null;
  cliToken: string | null;
  cliCoordinator: string | null;
  setCoordinatorUrl: (url: string | null) => void;
}

/** Polls live coordinator telemetry and exposes room/worker selection state. */
export function useCoordinatorTelemetry(): CoordinatorTelemetryState {
  const [selectedWorkerId, setSelectedWorkerId] = useState<string | null>(null);
  const [online, setOnline] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [workers, setWorkers] = useState<LiveWorker[]>([]);
  const [jobs, setJobs] = useState<LiveJob[]>([]);
  const [benchmarks, setBenchmarks] = useState<BenchmarkReport[]>([]);

  // CLI Control Bridge URL parameters
  const [cliRoomId, setCliRoomId] = useState<string | null>(null);
  const [cliToken, setCliToken] = useState<string | null>(null);
  const [cliCoordinator, setCliCoordinator] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      const r = sp.get("room") || sp.get("roomId");
      const t = sp.get("token") || sp.get("secret");
      const c = sp.get("coordinator");
      if (r) {
        setCliRoomId(r);
        window.sessionStorage.setItem("sharedots_room_id", r);
      } else {
        const savedRoom = window.sessionStorage.getItem("sharedots_room_id");
        if (savedRoom) setCliRoomId(savedRoom);
      }
      if (t) {
        setCliToken(t);
        window.sessionStorage.setItem("sharedots_room_token", t);
      } else {
        const savedToken = window.sessionStorage.getItem("sharedots_room_token");
        if (savedToken) setCliToken(savedToken);
      }
      if (c) {
        setCliCoordinator(c);
      } else {
        const saved = window.localStorage.getItem("sharedots_coordinator_url");
        if (saved) setCliCoordinator(saved);
      }
    }
  }, []);

  const setCoordinatorUrl = (url: string | null) => {
    const clean = url?.trim() || null;
    setCliCoordinator(clean);
    if (typeof window !== "undefined") {
      if (clean) window.localStorage.setItem("sharedots_coordinator_url", clean);
      else window.localStorage.removeItem("sharedots_coordinator_url");
    }
  };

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
    [workers, selectedWorkerId, activeWorkers],
  );

  return {
    online,
    errorMsg,
    overview,
    rooms,
    workers,
    activeWorkers,
    shutdownWorkers,
    selectedWorkerId,
    selectedWorker,
    setSelectedWorkerId,
    jobs,
    benchmarks,
    cliRoomId,
    cliToken,
    cliCoordinator,
    setCoordinatorUrl,
  };
}
