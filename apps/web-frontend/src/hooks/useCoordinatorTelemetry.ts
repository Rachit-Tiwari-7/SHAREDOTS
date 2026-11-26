"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  clearCachedTelemetry,
  readCachedTelemetry,
  writeCachedTelemetry,
} from "@/lib/telemetryCacheStore";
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

/** Polls live coordinator telemetry and persists room/snapshot state across navigation. */
export function useCoordinatorTelemetry(): CoordinatorTelemetryState {
  const [selectedWorkerId, setSelectedWorkerIdState] = useState<string | null>(null);
  const [online, setOnline] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [workers, setWorkers] = useState<LiveWorker[]>([]);
  const [jobs, setJobs] = useState<LiveJob[]>([]);
  const [benchmarks, setBenchmarks] = useState<BenchmarkReport[]>([]);

  // CLI Control Bridge URL parameters (hydrated cleanly without losing state across Home <-> Dashboard)
  const [cliRoomId, setCliRoomId] = useState<string | null>(null);
  const [cliToken, setCliToken] = useState<string | null>(null);
  const [cliCoordinator, setCliCoordinator] = useState<string | null>(null);
  const [hydratedStorage, setHydratedStorage] = useState<boolean>(false);

  const selectedWorkerIdRef = useRef<string | null>(null);
  selectedWorkerIdRef.current = selectedWorkerId;
  const consecutiveFailuresRef = useRef<number>(0);

  const setSelectedWorkerId = useCallback((id: string | null) => {
    setSelectedWorkerIdState(id);
    selectedWorkerIdRef.current = id;
    const prev = readCachedTelemetry();
    if (prev) {
      writeCachedTelemetry({ ...prev, selectedWorkerId: id });
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. Restore fresh snapshot (<120s) during Home <-> Dashboard navigation; drop stale offline cache
    const cached = readCachedTelemetry();
    if (cached && cached.online && Date.now() - cached.updatedAt < 120_000) {
      setOnline(cached.online);
      setOverview(cached.overview);
      setRooms(cached.rooms);
      setWorkers(cached.workers);
      setJobs(cached.jobs);
      setBenchmarks(cached.benchmarks);
      if (cached.selectedWorkerId) {
        setSelectedWorkerIdState(cached.selectedWorkerId);
        selectedWorkerIdRef.current = cached.selectedWorkerId;
      }
    } else if (cached) {
      clearCachedTelemetry();
    }

    // 2. Restore URL params or saved room/token/coordinator from localStorage/sessionStorage
    const sp = new URLSearchParams(window.location.search);
    const r = sp.get("room") || sp.get("roomId");
    const t = sp.get("token") || sp.get("secret");
    const c = sp.get("coordinator");

    if (r) {
      setCliRoomId(r);
      window.sessionStorage.setItem("sharedots_room_id", r);
      window.localStorage.setItem("sharedots_room_id", r);
    } else {
      const savedRoom =
        window.sessionStorage.getItem("sharedots_room_id") ||
        window.localStorage.getItem("sharedots_room_id");
      if (savedRoom) setCliRoomId(savedRoom);
    }

    if (t) {
      setCliToken(t);
      window.sessionStorage.setItem("sharedots_room_token", t);
      window.localStorage.setItem("sharedots_room_token", t);
    } else {
      const savedToken =
        window.sessionStorage.getItem("sharedots_room_token") ||
        window.localStorage.getItem("sharedots_room_token");
      if (savedToken) setCliToken(savedToken);
    }

    if (c) {
      setCliCoordinator(c);
      window.localStorage.setItem("sharedots_coordinator_url", c);
    } else {
      const savedCoord = window.localStorage.getItem("sharedots_coordinator_url");
      if (savedCoord) setCliCoordinator(savedCoord);
    }

    setHydratedStorage(true);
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
    if (!hydratedStorage) return;
    let active = true;

    const refresh = async () => {
      try {
        const headers: Record<string, string> = {};
        if (cliCoordinator) {
          headers["x-sharedots-coordinator"] = cliCoordinator;
        }

        const timeoutSignal =
          typeof AbortSignal !== "undefined" && "timeout" in AbortSignal
            ? AbortSignal.timeout(6000)
            : undefined;

        const [ovRes, rmRes, wkRes, jbRes, bmRes] = await Promise.all([
          fetch("/api/coordinator/overview", { headers, cache: "no-store", signal: timeoutSignal }),
          fetch("/api/coordinator/rooms", { headers, cache: "no-store", signal: timeoutSignal }),
          fetch("/api/coordinator/workers", { headers, cache: "no-store", signal: timeoutSignal }),
          fetch("/api/coordinator/jobs", { headers, cache: "no-store", signal: timeoutSignal }),
          fetch("/api/coordinator/benchmarks", { headers, cache: "no-store", signal: timeoutSignal }),
        ]);

        if (!ovRes.ok || !wkRes.ok) {
          throw new Error(`Coordinator returned HTTP ${!ovRes.ok ? ovRes.status : wkRes.status}`);
        }

        const ovData = (await ovRes.json()) as OverviewData;
        const rmData = (rmRes.ok ? await rmRes.json() : { rooms: [] }) as { rooms?: RoomSummary[] };
        const wkData = (await wkRes.json()) as { workers?: LiveWorker[] };
        const jbData = (jbRes.ok ? await jbRes.json() : { jobs: [] }) as { jobs?: LiveJob[] };
        const bmData = (bmRes.ok ? await bmRes.json() : { benchmarks: [] }) as {
          benchmarks?: BenchmarkReport[];
        };

        if (!active) return;

        consecutiveFailuresRef.current = 0;

        const rList = rmData.rooms ?? [];
        const wList = wkData.workers ?? [];
        const jList = jbData.jobs ?? [];
        const bList = bmData.benchmarks ?? [];

        let nextSelected = selectedWorkerIdRef.current;
        if ((!nextSelected || !wList.some((w) => w.workerId === nextSelected)) && wList.length > 0) {
          const firstOnline = wList.find((w) => w.status !== "offline") || wList[0];
          nextSelected = firstOnline?.workerId ?? null;
          if (nextSelected) {
            setSelectedWorkerIdState(nextSelected);
            selectedWorkerIdRef.current = nextSelected;
          }
        }

        setOverview(ovData);
        setRooms(rList);
        setWorkers(wList);
        setJobs(jList);
        setBenchmarks(bList);
        setOnline(true);
        setErrorMsg(null);

        writeCachedTelemetry({
          online: true,
          overview: ovData,
          rooms: rList,
          workers: wList,
          jobs: jList,
          benchmarks: bList,
          selectedWorkerId: nextSelected,
          updatedAt: Date.now(),
        });
      } catch (err) {
        if (!active) return;
        consecutiveFailuresRef.current += 1;
        // Tolerate 1 transient timeout/hiccup; after 2 consecutive failures clear live state honestly
        if (consecutiveFailuresRef.current >= 2) {
          setOnline(false);
          setWorkers([]);
          setRooms([]);
          setJobs([]);
          setOverview(null);
          clearCachedTelemetry();
          setErrorMsg(err instanceof Error ? err.message : "Coordinator unreachable");
        }
      }
    };

    void refresh();
    const timer = setInterval(() => void refresh(), 2500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [cliCoordinator, hydratedStorage]);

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
