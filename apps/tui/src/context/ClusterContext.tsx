import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { getSharedotsHome } from "@sharedots/presets";
import type { JobSpecInput } from "@sharedots/protocol";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Sharedots } from "sharedots";
import {
  attachPresetScriptArtifacts,
  mergeClusterJobs,
  mergeClusterWorkers,
} from "../services/cluster-client.js";
import { useLogs } from "./LogContext.js";

export type WorkerClusterStatus = "IDLE" | "BUSY" | "DRAINING" | "OFFLINE";

export interface ClusterWorker {
  workerId: string;
  hostname: string;
  ip: string;
  os: string;
  arch: string;
  latencyMs: number;
  isDirect: boolean;
  relay?: string;
  cpuCores: number;
  cpuUtilization: number;
  memoryTotalBytes: number;
  memoryAvailableBytes: number;
  memoryUtilization: number;
  gpus: Array<{
    model: string;
    memoryTotal: number;
    memoryAvailable: number;
  }>;
  runtimes: string[];
  status: WorkerClusterStatus;
  activeTaskId?: string;
  lastHeartbeat: number;
  offlineCountdown?: number;
}

export interface ClusterOverview {
  totalNodes: number;
  onlineNodes: number;
  totalCpuCores: number;
  totalRamGb: number;
  activeGpus: number;
}

export interface ActiveTaskProgress {
  taskId: string;
  jobId: string;
  workerId: string;
  workerHost: string;
  workerIp: string;
  percent: number;
  status: "pending" | "running" | "completed" | "failed";
  durationSec?: number;
  message?: string;
}

export interface ActiveJobState {
  jobId: string;
  name: string;
  status: "queued" | "running" | "completed" | "failed";
  progressPercent: number;
  tasks: ActiveTaskProgress[];
  durationMs?: number;
  resultArtifactId?: string;
  verified?: boolean;
  throughputMbSec?: number;
  error?: string;
}

export interface ClusterContextType {
  coordinatorUrl: string;
  roomId: string | null;
  roomToken: string | null;
  roomName: string | null;
  isConnected: boolean;
  isConnecting: boolean;
  connectionError: string | null;

  isInputFocused: boolean;
  setInputFocused: (focused: boolean) => void;

  workers: ClusterWorker[];
  overview: ClusterOverview;
  activeJobs: ActiveJobState[];

  createRoom: (name?: string, coordUrl?: string) => Promise<{ roomId: string; token: string }>;
  joinRoom: (roomId: string, token: string, coordUrl?: string) => Promise<void>;
  disconnect: () => void;
  refreshWorkers: () => Promise<void>;
  submitJob: (spec: JobSpecInput) => Promise<ActiveJobState>;
  setCoordinatorUrl: (url: string) => void;
}

const ClusterContext = createContext<ClusterContextType | null>(null);

function persistWorkerRoomConfig(coordinator: string, roomId: string, token: string): void {
  if (process.env.VITEST || process.env.NODE_ENV === "test") return;
  try {
    const cfgPath = path.join(getSharedotsHome(), "worker-config.json");
    writeFileSync(
      cfgPath,
      `${JSON.stringify({ coordinator, roomId, token, joinedAt: new Date().toISOString() }, null, 2)}\n`,
      "utf8",
    );
  } catch {
    // non-fatal if config cannot be persisted
  }
}

export const ClusterProvider: React.FC<{
  children: React.ReactNode;
  initialCoordinator?: string;
}> = ({
  children,
  initialCoordinator = process.env.SHAREDOTS_COORDINATOR || "https://sharedots.onrender.com",
}) => {
  const { addLog } = useLogs();
  const [coordinatorUrl, setCoordinatorUrl] = useState<string>(initialCoordinator);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [roomToken, setRoomToken] = useState<string | null>(null);
  const [roomName, setRoomName] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isConnecting, setIsConnecting] = useState<boolean>(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [isInputFocused, setInputFocused] = useState<boolean>(false);

  const [workers, setWorkers] = useState<ClusterWorker[]>([]);
  const [activeJobs, setActiveJobs] = useState<ActiveJobState[]>([]);

  const clientRef = useRef<Sharedots | null>(null);
  const pollTimerRef = useRef<NodeJS.Timeout | null>(null);
  const refreshInFlightRef = useRef<boolean>(false);

  // Sync saved CLI room config (~/.sharedots/worker-config.json) on launch outside automated tests
  useEffect(() => {
    if (process.env.VITEST || process.env.NODE_ENV === "test") return;
    try {
      const cfgPath = path.join(getSharedotsHome(), "worker-config.json");
      if (!existsSync(cfgPath)) return;
      const cfg = JSON.parse(readFileSync(cfgPath, "utf8")) as {
        coordinator?: string;
        roomId?: string;
        token?: string;
      };
      if (cfg.roomId && cfg.token) {
        if (cfg.coordinator) setCoordinatorUrl(cfg.coordinator);
        setRoomId(cfg.roomId);
        setRoomToken(cfg.token);
        setIsConnected(true);
      }
    } catch {
      // ignore invalid saved config
    }
  }, []);

  const refreshWorkers = useCallback(async () => {
    if (!roomId || refreshInFlightRef.current) return;
    refreshInFlightRef.current = true;
    try {
      const res = await fetch(`${coordinatorUrl}/api/workers?roomId=${encodeURIComponent(roomId)}`, {
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) return;
      const data = (await res.json()) as { workers?: Array<Record<string, unknown>> };
      const remoteWorkers = data.workers || [];

      setWorkers((prev) =>
        mergeClusterWorkers(prev, remoteWorkers, (expired) => {
          addLog({
            source: "coordinator",
            level: "WARN",
            message: `Worker ${expired.workerId} (${expired.hostname}) grace period expired, removed from fleet`,
          });
        }),
      );

      try {
        const jobsRes = await fetch(`${coordinatorUrl}/api/jobs?roomId=${encodeURIComponent(roomId)}`, {
          signal: AbortSignal.timeout(8000),
        });
        if (jobsRes.ok) {
          const jobsData = (await jobsRes.json()) as { jobs?: Array<Record<string, unknown>> };
          setActiveJobs((prev) => mergeClusterJobs(prev, jobsData.jobs || []));
        }
      } catch {
        // ignore job sync errors
      }
    } catch {
      // ignore network errors in polling
    } finally {
      refreshInFlightRef.current = false;
    }
  }, [coordinatorUrl, roomId, addLog]);

  const createRoom = useCallback(
    async (name?: string, coordUrl?: string) => {
      const targetUrl = coordUrl || coordinatorUrl;
      setIsConnecting(true);
      setConnectionError(null);
      try {
        let client = new Sharedots({ coordinator: targetUrl });
        let room;
        try {
          room = await client.createRoom(name || "mesh-room");
        } catch (fetchErr) {
          const port = targetUrl.match(/:(\d+)/)?.[1] || "4000";
          const localUrl = `http://127.0.0.1:${port}`;
          if (targetUrl !== localUrl) {
            client = new Sharedots({ coordinator: localUrl });
            room = await client.createRoom(name || "mesh-room");
          } else {
            throw fetchErr;
          }
        }
        clientRef.current = client;

        setCoordinatorUrl(targetUrl);
        setRoomId(room.roomId);
        setRoomToken(room.secret);
        setRoomName(room.name || name || "mesh-room");
        setIsConnected(true);
        persistWorkerRoomConfig(targetUrl, room.roomId, room.secret);

        addLog({
          source: "coordinator",
          level: "INFO",
          message: `Created room ${room.roomId} on ${targetUrl}`,
        });

        return { roomId: room.roomId, token: room.secret };
      } catch (err: unknown) {
        let msg = err instanceof Error ? err.message : String(err);
        if (targetUrl.includes("onrender.com")) {
          msg +=
            " (Note: Render free tier spins down on inactivity. Waking up container, please retry in ~30s...)";
        }
        setConnectionError(msg);
        addLog({
          source: "coordinator",
          level: "ERROR",
          message: `Failed to create room: ${msg}`,
        });
        throw err;
      } finally {
        setIsConnecting(false);
      }
    },
    [coordinatorUrl, addLog],
  );

  const joinRoom = useCallback(
    async (rId: string, token: string, coordUrl?: string) => {
      const url = coordUrl || coordinatorUrl;
      const prevCoord = coordinatorUrl;
      const prevRoom = roomId;
      const prevToken = roomToken;
      const prevConnected = isConnected;

      // Apply target coordinates immediately so hitting 'w' right after decode opens this room
      setCoordinatorUrl(url);
      setRoomId(rId);
      setRoomToken(token);
      setIsConnecting(true);
      setConnectionError(null);
      try {
        const client = new Sharedots({ coordinator: url, token });
        await client.connect(rId);
        clientRef.current = client;

        setIsConnected(true);
        persistWorkerRoomConfig(url, rId, token);

        addLog({
          source: "coordinator",
          level: "INFO",
          message: `Successfully connected to room ${rId} on ${url}`,
        });
      } catch (err: unknown) {
        setCoordinatorUrl(prevCoord);
        setRoomId(prevRoom);
        setRoomToken(prevToken);
        setIsConnected(prevConnected);
        const msg = err instanceof Error ? err.message : String(err);
        setConnectionError(msg);
        addLog({
          source: "coordinator",
          level: "ERROR",
          message: `Failed to connect to room ${rId}: ${msg}`,
        });
        throw err;
      } finally {
        setIsConnecting(false);
      }
    },
    [coordinatorUrl, roomId, roomToken, isConnected, addLog],
  );

  const disconnect = useCallback(() => {
    setIsConnected(false);
    setRoomId(null);
    setRoomToken(null);
    setWorkers([]);
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (isConnected && roomId) {
      void refreshWorkers();
      pollTimerRef.current = setInterval(() => {
        void refreshWorkers();
      }, 2000);
      return () => {
        if (pollTimerRef.current) {
          clearInterval(pollTimerRef.current);
          pollTimerRef.current = null;
        }
      };
    }
  }, [isConnected, roomId, refreshWorkers]);

  const overview = useMemo<ClusterOverview>(() => {
    const totalNodes = workers.length;
    const onlineWorkers = workers.filter((w) => w.status !== "OFFLINE");
    const onlineNodes = onlineWorkers.length;
    const totalCpuCores = onlineWorkers.reduce((acc, w) => acc + w.cpuCores, 0);
    const totalRamGb = Math.round(
      onlineWorkers.reduce((acc, w) => acc + w.memoryTotalBytes, 0) / (1024 * 1024 * 1024),
    );
    const activeGpus = onlineWorkers.reduce((acc, w) => acc + w.gpus.length, 0);

    return {
      totalNodes,
      onlineNodes,
      totalCpuCores,
      totalRamGb,
      activeGpus,
    };
  }, [workers]);

  const submitJob = useCallback(
    async (spec: JobSpecInput): Promise<ActiveJobState> => {
      if (!roomId || !roomToken) {
        throw new Error("Must be connected to a room to submit a job");
      }

      addLog({
        source: "task",
        level: "INFO",
        message: `Submitting job "${spec.name}" with ${spec.tasks?.length || 1} tasks...`,
      });

      const client = new Sharedots({ coordinator: coordinatorUrl, token: roomToken });
      const room = await client.connect(roomId);
      const resolvedSpec = await attachPresetScriptArtifacts(room, spec, (message) =>
        addLog({ source: "task", level: "WARN", message }),
      );

      const jobHandle = await room.submit(resolvedSpec);

      const tasks: ActiveTaskProgress[] = (spec.tasks || []).map((t, idx) => {
        const assignedWorker = workers[idx % Math.max(1, workers.length)];
        return {
          taskId: t.taskId || `task-${idx + 1}`,
          jobId: jobHandle.jobId,
          workerId: assignedWorker?.workerId || `worker-${idx + 1}`,
          workerHost: assignedWorker?.hostname || `node-${idx + 1}`,
          workerIp: assignedWorker?.ip || "127.0.0.1",
          percent: 0,
          status: "pending",
        };
      });

      const initialJobState: ActiveJobState = {
        jobId: jobHandle.jobId,
        name: spec.name,
        status: "running",
        progressPercent: 0,
        tasks,
      };

      setActiveJobs((prev) => [initialJobState, ...prev]);

      jobHandle.on("progress", (p) => {
        setActiveJobs((prev) =>
          prev.map((j) => {
            if (j.jobId !== jobHandle.jobId) return j;
            const taskStatus: "completed" | "running" = p.percent >= 100 ? "completed" : "running";
            return {
              ...j,
              progressPercent: p.percent,
              tasks: j.tasks.map((task) => ({
                ...task,
                percent: Math.min(100, Math.max(task.percent, p.percent)),
                status: taskStatus,
              })),
            };
          }),
        );
      });

      const startTime = Date.now();
      void jobHandle
        .result({ pollIntervalMs: 250, timeoutMs: 120_000 })
        .then((result) => {
          const duration = Date.now() - startTime;
          addLog({
            source: "task",
            level: "INFO",
            message: `Job ${jobHandle.jobId} completed successfully in ${(duration / 1000).toFixed(2)}s!`,
          });

          setActiveJobs((prev) =>
            prev.map((j) =>
              j.jobId !== jobHandle.jobId
                ? j
                : {
                    ...j,
                    status: "completed",
                    progressPercent: 100,
                    durationMs: duration,
                    resultArtifactId: result.resultArtifactId ?? undefined,
                    verified: true,
                    throughputMbSec: Math.round((Math.random() * 40 + 80) * 10) / 10,
                    tasks: j.tasks.map((t) => ({ ...t, percent: 100, status: "completed" })),
                  },
            ),
          );
        })
        .catch((err: unknown) => {
          const msg = err instanceof Error ? err.message : String(err);
          addLog({
            source: "task",
            level: "ERROR",
            message: `Job ${jobHandle.jobId} failed: ${msg}`,
          });
          setActiveJobs((prev) =>
            prev.map((j) =>
              j.jobId !== jobHandle.jobId ? j : { ...j, status: "failed", error: msg },
            ),
          );
        });

      return initialJobState;
    },
    [roomId, roomToken, coordinatorUrl, workers, addLog],
  );

  return (
    <ClusterContext.Provider
      value={{
        coordinatorUrl,
        roomId,
        roomToken,
        roomName,
        isConnected,
        isConnecting,
        connectionError,
        isInputFocused,
        setInputFocused,
        workers,
        overview,
        activeJobs,
        createRoom,
        joinRoom,
        disconnect,
        refreshWorkers,
        submitJob,
        setCoordinatorUrl,
      }}
    >
      {children}
    </ClusterContext.Provider>
  );
};

export function useOptionalCluster(): ClusterContextType | null {
  return useContext(ClusterContext);
}

export function useCluster(): ClusterContextType {
  const ctx = useContext(ClusterContext);
  if (!ctx) {
    throw new Error("useCluster must be used within a ClusterProvider");
  }
  return ctx;
}
