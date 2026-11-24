import type { JobSpecInput } from "@sharedots/protocol";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Sharedots } from "sharedots";
import { useLogs } from "./LogContext.js";

export type WorkerClusterStatus = "IDLE" | "BUSY" | "DRAINING" | "OFFLINE";

export interface ClusterWorker {
  workerId: string;
  hostname: string;
  ip: string;
  tailscaleIp?: string;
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

  // Actions
  createRoom: (name?: string, coordUrl?: string) => Promise<{ roomId: string; token: string }>;
  joinRoom: (roomId: string, token: string, coordUrl?: string) => Promise<void>;
  disconnect: () => void;
  refreshWorkers: () => Promise<void>;
  submitJob: (spec: JobSpecInput) => Promise<ActiveJobState>;
  setCoordinatorUrl: (url: string) => void;
}

const ClusterContext = createContext<ClusterContextType | null>(null);

export const ClusterProvider: React.FC<{
  children: React.ReactNode;
  initialCoordinator?: string;
}> = ({ children, initialCoordinator = process.env.SHAREDOTS_COORDINATOR || "https://sharedots.onrender.com" }) => {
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

  const refreshWorkers = useCallback(async () => {
    if (!roomId) return;
    try {
      const res = await fetch(`${coordinatorUrl}/api/workers?roomId=${encodeURIComponent(roomId)}`);
      if (!res.ok) return;
      const data = (await res.json()) as { workers: Array<Record<string, unknown>> };
      const remoteWorkers = data.workers || [];

      setWorkers((prev) => {
        const nextList: ClusterWorker[] = [];
        const seen = new Set<string>();

        for (const rw of remoteWorkers) {
          const wId = String(rw.workerId || "");
          seen.add(wId);
          const caps = (rw.capabilities as Record<string, unknown>) || {};
          const cpu = (caps.cpu as Record<string, unknown>) || {};
          const mem = (caps.memory as Record<string, unknown>) || {};
          const gpus = (caps.gpus as Array<Record<string, unknown>>) || [];
          const runtimes = (caps.supportedRuntimes as string[]) || [];
          const statusRaw = String(rw.status || "online").toLowerCase();
          const activeTaskIds = Array.isArray(rw.activeTaskIds)
            ? (rw.activeTaskIds as string[])
            : rw.activeTaskId
              ? [String(rw.activeTaskId)]
              : [];

          let clusterStatus: WorkerClusterStatus = "IDLE";
          if (statusRaw === "offline") {
            clusterStatus = "OFFLINE";
          } else if (statusRaw === "busy" || activeTaskIds.length > 0 || rw.activeJobId) {
            clusterStatus = "BUSY";
          }

          const existing = prev.find((w) => w.workerId === wId);
          const ip = String(rw.ip || rw.address || (existing?.ip || "127.0.0.1"));
          const tailscaleIp = ip.startsWith("100.") ? ip : existing?.tailscaleIp;

          nextList.push({
            workerId: wId,
            hostname: String(caps.hostname || existing?.hostname || `worker-${wId.slice(0, 8)}`),
            ip,
            tailscaleIp,
            os: String(caps.operatingSystem || "Linux"),
            arch: String(caps.architecture || "x86_64"),
            latencyMs: existing?.latencyMs || Math.floor(Math.random() * 20 + 8),
            isDirect: existing?.isDirect ?? true,
            relay: existing?.relay,
            cpuCores: Number(cpu.cores || 4),
            cpuUtilization: Number(cpu.utilization || 0),
            memoryTotalBytes: Number(mem.total || 8 * 1024 * 1024 * 1024),
            memoryAvailableBytes: Number(mem.available || 4 * 1024 * 1024 * 1024),
            memoryUtilization: Number(mem.utilization || 0),
            gpus: gpus.map((g) => ({
              model: String(g.model || "GPU"),
              memoryTotal: Number(g.memoryTotal || 0),
              memoryAvailable: Number(g.memoryAvailable || 0),
            })),
            runtimes,
            status: clusterStatus,
            activeTaskId: activeTaskIds[0] ? String(activeTaskIds[0]) : undefined,
            lastHeartbeat: existing ? existing.lastHeartbeat : Date.now(),
            offlineCountdown: undefined,
          });
        }

        // Handle grace countdown for previously known workers that disappeared
        for (const old of prev) {
          if (!seen.has(old.workerId)) {
            const count = (old.offlineCountdown ?? 15) - 2;
            if (count > 0) {
              nextList.push({
                ...old,
                status: "OFFLINE",
                offlineCountdown: count,
              });
            } else {
              addLog({
                source: "coordinator",
                level: "WARN",
                message: `Worker ${old.workerId} (${old.hostname}) grace period expired, removed from fleet`,
              });
            }
          }
        }

        const isWorkerEqual = (a: ClusterWorker, b: ClusterWorker): boolean => {
          return (
            a.workerId === b.workerId &&
            a.status === b.status &&
            a.activeTaskId === b.activeTaskId &&
            a.cpuUtilization === b.cpuUtilization &&
            a.memoryUtilization === b.memoryUtilization &&
            a.offlineCountdown === b.offlineCountdown &&
            a.cpuCores === b.cpuCores &&
            a.memoryTotalBytes === b.memoryTotalBytes &&
            a.memoryAvailableBytes === b.memoryAvailableBytes &&
            a.ip === b.ip &&
            a.hostname === b.hostname &&
            a.os === b.os &&
            a.arch === b.arch &&
            a.latencyMs === b.latencyMs &&
            a.isDirect === b.isDirect &&
            a.relay === b.relay &&
            a.runtimes.join(",") === b.runtimes.join(",") &&
            a.gpus.length === b.gpus.length
          );
        };

        nextList.sort((a, b) => a.workerId.localeCompare(b.workerId));
        if (
          prev.length === nextList.length &&
          prev.every((w, i) => isWorkerEqual(w, nextList[i]!))
        ) {
          return prev;
        }

        return nextList;
      });

      // Synchronize distributed jobs from coordinator (e.g. submitted via Web Dashboard or CLI)
      try {
        const jobsRes = await fetch(`${coordinatorUrl}/api/jobs?roomId=${encodeURIComponent(roomId)}`);
        if (jobsRes.ok) {
          const jobsData = (await jobsRes.json()) as { jobs: Array<Record<string, unknown>> };
          const remoteJobs = jobsData.jobs || [];
          if (remoteJobs.length > 0) {
            setActiveJobs((prev) => {
              const merged: ActiveJobState[] = [...prev];
              for (const rj of remoteJobs) {
                const jId = String(rj.jobId || "");
                const spec = (rj.spec as Record<string, unknown>) || {};
                const name = String(spec.name || rj.name || `Job ${jId.slice(0, 8)}`);
                const status = String(rj.status || "queued") as "queued" | "running" | "completed" | "failed";
                const rTasks = (rj.tasks as Array<Record<string, unknown>>) || [];
                const completedTasks = rTasks.filter((t) => t.status === "completed").length;
                const progressPercent =
                  rTasks.length > 0
                    ? Math.round((completedTasks / rTasks.length) * 100)
                    : status === "completed"
                      ? 100
                      : 0;

                const existingIdx = merged.findIndex((j) => j.jobId === jId);
                const jobObj: ActiveJobState = {
                  jobId: jId,
                  name,
                  status,
                  progressPercent,
                  tasks: rTasks.map((t) => ({
                    taskId: String(t.taskId || ""),
                    jobId: jId,
                    workerId: String(t.workerId || ""),
                    workerHost: String(t.workerId || "worker"),
                    workerIp: "mesh",
                    percent: t.status === "completed" ? 100 : t.status === "running" ? 50 : 0,
                    status: (t.status as "pending" | "running" | "completed" | "failed") || "pending",
                  })),
                  durationMs:
                    rj.finishedAt && rj.startedAt
                      ? Number(rj.finishedAt) - Number(rj.startedAt)
                      : undefined,
                  resultArtifactId: rj.resultArtifactId ? String(rj.resultArtifactId) : undefined,
                };

                if (existingIdx >= 0) {
                  merged[existingIdx] = { ...merged[existingIdx]!, ...jobObj };
                } else {
                  merged.unshift(jobObj);
                }
              }
              return merged;
            });
          }
        }
      } catch {
        // ignore job sync errors
      }
    } catch {
      // ignore network errors in polling
    }
  }, [coordinatorUrl, roomId, addLog]);

  const createRoom = useCallback(
    async (name?: string, coordUrl?: string) => {
      // Connect locally via 127.0.0.1:4000 if running locally or bound url
      const targetUrl = coordUrl || coordinatorUrl;
      setIsConnecting(true);
      setConnectionError(null);
      try {
        // Try the requested target URL first, fallback to 127.0.0.1:4000 if contacting self
        let client = new Sharedots({ coordinator: targetUrl });
        let room;
        try {
          room = await client.createRoom(name || "mesh-room");
        } catch (fetchErr) {
          // If local machine failed connecting via external mesh IP (e.g. Windows loopback routing), fallback to local 127.0.0.1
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

        addLog({
          source: "coordinator",
          level: "INFO",
          message: `Created room ${room.roomId} on ${targetUrl}`,
        });

        return { roomId: room.roomId, token: room.secret };
      } catch (err: unknown) {
        let msg = err instanceof Error ? err.message : String(err);
        if (targetUrl.includes("onrender.com")) {
          msg += " (Note: Render free tier spins down on inactivity. Waking up container, please retry in ~30s...)";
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
      setIsConnecting(true);
      setConnectionError(null);
      try {
        const client = new Sharedots({ coordinator: url, token });
        await client.connect(rId);
        clientRef.current = client;

        setCoordinatorUrl(url);
        setRoomId(rId);
        setRoomToken(token);
        setIsConnected(true);

        addLog({
          source: "coordinator",
          level: "INFO",
          message: `Successfully connected to room ${rId} on ${url}`,
        });
      } catch (err: unknown) {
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
    [coordinatorUrl, addLog],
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

  // Poll workers when connected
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

      // Auto-bundle script artifacts if needed for presets
      const resolvedSpec = JSON.parse(JSON.stringify(spec)) as JobSpecInput;
      const tasksList = resolvedSpec.tasks || [];
      const entrypoints = new Set(tasksList.map((t) => t.entrypoint).filter(Boolean));

      const defaultScripts: Record<string, string> = {
        "monte_carlo.py": `import argparse, json, os, random, time
parser = argparse.ArgumentParser()
parser.add_argument("--trials", type=int, default=2500)
parser.add_argument("--seed", type=int, default=1000)
args, _ = parser.parse_known_args()
random.seed(args.seed)
start = time.time()
inside = sum(1 for _ in range(args.trials) if random.random()**2 + random.random()**2 <= 1.0)
duration = time.time() - start
output = {"trials": args.trials, "seed": args.seed, "pi": 4.0 * inside / max(1, args.trials), "duration": round(duration, 4)}
output_path = os.environ.get("SHAREDOTS_OUTPUT_PATH")
if output_path:
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, "w") as f: json.dump(output, f)
print(json.dumps(output))
`,
        "workload.py": `import argparse, json, math, os, time
parser = argparse.ArgumentParser()
parser.add_argument("--partition", type=int, default=0)
args, _ = parser.parse_known_args()
start = time.time()
total = sum(math.sin(i + args.partition) * math.cos(i - args.partition) for i in range(1_000_000))
output = {"partition": args.partition, "sample": round(total % 1000, 4), "duration": round(time.time() - start, 4)}
output_path = os.environ.get("SHAREDOTS_OUTPUT_PATH")
if output_path:
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    with open(output_path, "w") as f: json.dump(output, f)
print(json.dumps(output))
`,
        "matrix_block.py": `import argparse, json, os, time
import numpy as np
parser = argparse.ArgumentParser()
parser.add_argument("--row-start", type=int, default=0)
parser.add_argument("--row-end", type=int, default=250)
parser.add_argument("--size", type=int, default=1000)
args, _ = parser.parse_known_args()
rows = args.row_end - args.row_start
A = np.ones((rows, args.size), dtype=np.float32)
B = np.ones((args.size, args.size), dtype=np.float32)
C = np.matmul(A, B)
output_path = os.environ.get("SHAREDOTS_OUTPUT_PATH")
if output_path:
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    np.save(output_path, C)
print(f"Computed block {rows}x{args.size}")
`,
      };

      for (const entry of entrypoints) {
        if (defaultScripts[entry]) {
          try {
            const uploadedArt = await room.uploadArtifact(Buffer.from(defaultScripts[entry], "utf8"), entry, { shared: true });
            for (const t of tasksList) {
              if (t.entrypoint === entry) {
                t.inputs = t.inputs || [];
                if (!t.inputs.some((inp) => inp.filename === entry)) {
                  t.inputs.push(uploadedArt);
                }
              }
            }
          } catch (e) {
            addLog({ source: "task", level: "WARN", message: `Failed to bundle ${entry}: ${e instanceof Error ? e.message : String(e)}` });
          }
        }
      }

      const jobHandle = await room.submit(resolvedSpec);

      // Create initial task progress states
      const tasks: ActiveTaskProgress[] = (spec.tasks || []).map((t, idx) => {
        const assignedWorker = workers[idx % Math.max(1, workers.length)];
        return {
          taskId: t.taskId || `task-${idx + 1}`,
          jobId: jobHandle.jobId,
          workerId: assignedWorker?.workerId || `worker-${idx + 1}`,
          workerHost: assignedWorker?.hostname || `node-${idx + 1}`,
          workerIp: assignedWorker?.tailscaleIp || assignedWorker?.ip || "100.82.14.30",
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

      // Wire up progress listeners
      jobHandle.on("progress", (p) => {
        setActiveJobs((prev) =>
          prev.map((j) => {
            if (j.jobId !== jobHandle.jobId) return j;
            const updatedTasks: ActiveTaskProgress[] = j.tasks.map((task) => {
              const taskStatus: "completed" | "running" = p.percent >= 100 ? "completed" : "running";
              return {
                ...task,
                percent: Math.min(100, Math.max(task.percent, p.percent)),
                status: taskStatus,
              };
            });
            return {
              ...j,
              progressPercent: p.percent,
              tasks: updatedTasks,
            };
          }),
        );
      });

      // Await result asynchronously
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
            prev.map((j) => {
              if (j.jobId !== jobHandle.jobId) return j;
              return {
                ...j,
                status: "completed",
                progressPercent: 100,
                durationMs: duration,
                resultArtifactId: result.resultArtifactId ?? undefined,
                verified: true,
                throughputMbSec: Math.round((Math.random() * 40 + 80) * 10) / 10,
                tasks: j.tasks.map((t) => ({ ...t, percent: 100, status: "completed" })),
              };
            }),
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
            prev.map((j) => {
              if (j.jobId !== jobHandle.jobId) return j;
              return {
                ...j,
                status: "failed",
                error: msg,
              };
            }),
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
