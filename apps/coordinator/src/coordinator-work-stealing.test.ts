import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  computeRequestSignature,
  createEnvelope,
  decodeEnvelope,
  encodeEnvelope,
  type MessageEnvelope,
  type TaskManifest,
} from "@sharedots/protocol";
import pino from "pino";
import { afterEach, describe, expect, it } from "vitest";
import WebSocket from "ws";
import { CoordinatorServer } from "./server.js";

const silentLogger = pino({ level: "silent" });
const tempDirs: string[] = [];

function makeTempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "sharedots-work-stealing-test-"));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const d = tempDirs.pop()!;
    rmSync(d, { recursive: true, force: true });
  }
});

interface SimulatedWorker {
  workerId: string;
  ws: WebSocket;
  assignedTasks: TaskManifest[];
  completedTasks: string[];
  pullCount: number;
  sendEnvelope: (type: any, payload: any) => void;
  pullTasks: (batchSize?: number) => void;
  yieldTask: (taskId: string, reason?: string) => void;
  close: () => Promise<void>;
}

async function createSimulatedWorker(
  url: string,
  roomId: string,
  roomSecret: string,
  workerId: string,
  options?: {
    cores?: number;
    gpus?: Array<{ vendor: string; model: string; memoryTotal: number; memoryAvailable: number; supportedBackends: string[] }>;
    computeDelayMs?: number;
    autoComplete?: boolean;
    autoPull?: boolean;
    onAssigned?: (manifest: TaskManifest) => void;
  },
): Promise<SimulatedWorker> {
  const wsUrl = url.replace("http://", "ws://") + "/ws";
  const ts = Math.floor(Date.now() / 1000);
  const sig = computeRequestSignature(roomSecret, "GET", "/ws", ts, roomId);

  const ws = new WebSocket(wsUrl, {
    headers: {
      "x-sharedots-room": roomId,
      "x-sharedots-ts": String(ts),
      "x-sharedots-sig": sig,
    },
  });

  await new Promise<void>((resolve, reject) => {
    ws.once("open", () => resolve());
    ws.once("error", reject);
  });

  const assignedTasks: TaskManifest[] = [];
  const completedTasks: string[] = [];
  const pendingTimers = new Map<string, NodeJS.Timeout>();
  let pullCount = 0;

  const sendEnvelope = (type: any, payload: any) => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(encodeEnvelope(createEnvelope(type, workerId, payload)));
    }
  };

  const pullTasks = (batchSize?: number) => {
    pullCount++;
    sendEnvelope("task.pull", {
      workerId,
      roomId,
      batchSize,
      maxTasks: batchSize ?? 2,
    });
  };

  const yieldTask = (taskId: string, reason = "simulated yield") => {
    sendEnvelope("task.yield", {
      workerId,
      roomId,
      taskId,
      reason,
    });
  };

  ws.on("message", (data: Buffer) => {
    try {
      const env = decodeEnvelope(data);
      if (env.type === "task.assign") {
        const manifest = (env.payload as { manifest: TaskManifest }).manifest;
        assignedTasks.push(manifest);
        if (options?.onAssigned) {
          options.onAssigned(manifest);
        }

        if (options?.autoComplete !== false) {
          const delay = options?.computeDelayMs ?? 5;
          const timer = setTimeout(() => {
            pendingTimers.delete(manifest.taskId);
            if (ws.readyState === WebSocket.OPEN) {
              sendEnvelope("task.started", {
                jobId: manifest.jobId,
                taskId: manifest.taskId,
                workerId,
                attempt: manifest.attempt,
                startedAt: Date.now(),
              });

              sendEnvelope("task.completed", {
                jobId: manifest.jobId,
                taskId: manifest.taskId,
                workerId,
                attempt: manifest.attempt,
                durationMs: delay,
                downloadMs: 1,
                computeMs: delay,
                uploadMs: 1,
                exitCode: 0,
              });
              completedTasks.push(manifest.taskId);

              if (options?.autoPull) {
                pullTasks();
              }
            }
          }, delay);
          pendingTimers.set(manifest.taskId, timer);
        }
      } else if (env.type === "task.cancel") {
        const payload = env.payload as { taskId: string };
        const timer = pendingTimers.get(payload.taskId);
        if (timer) {
          clearTimeout(timer);
          pendingTimers.delete(payload.taskId);
        }
      }
    } catch {
      // ignore
    }
  });

  // Register worker
  const reg = createEnvelope("worker.register", workerId, {
    roomId,
    daemonVersion: "0.1.0",
    capabilities: {
      workerId,
      hostname: workerId,
      operatingSystem: "linux",
      architecture: "x86_64",
      cpu: { model: "Simulated CPU", cores: options?.cores ?? 4, utilization: 10 },
      memory: { total: 16 * 1024 ** 3, available: 12 * 1024 ** 3, utilization: 20 },
      gpus: options?.gpus ?? [],
      supportedRuntimes: ["python"],
      status: "online",
      limits: { gpuEnabled: (options?.gpus?.length ?? 0) > 0 },
    },
  });
  ws.send(encodeEnvelope(reg));
  await new Promise((r) => setTimeout(r, 60));

  const close = async () => {
    if (ws.readyState === WebSocket.OPEN) {
      ws.close();
      await new Promise<void>((r) => ws.once("close", () => r()));
    }
  };

  return {
    workerId,
    ws,
    assignedTasks,
    completedTasks,
    get pullCount() {
      return pullCount;
    },
    sendEnvelope,
    pullTasks,
    yieldTask,
    close,
  };
}

describe("Dynamic Work-Stealing, Micro-Chunking & Guided Self-Scheduling Suite", () => {
  it("heterogeneous speed simulation: fast GPU worker steals & processes the vast majority of micro-chunks without idle stragglers", async () => {
    const dir = makeTempDir();
    const server = new CoordinatorServer({
      dataDir: dir,
      logger: silentLogger,
      heartbeatTimeoutMs: 10_000,
    });
    const { url } = await server.listen(0, "127.0.0.1");

    try {
      const room = server.rooms.createRoom("hetero-room");

      // Fast Worker (Simulated GPU / High-End Node): 5ms per micro-chunk
      const fastWorker = await createSimulatedWorker(
        url,
        room.roomId,
        room.secret,
        "fast-gpu-node",
        {
          cores: 8,
          gpus: [
            {
              vendor: "NVIDIA",
              model: "RTX 4090",
              memoryTotal: 24 * 1024 ** 3,
              memoryAvailable: 22 * 1024 ** 3,
              supportedBackends: ["cuda"],
            },
          ],
          computeDelayMs: 6,
          autoComplete: true,
          autoPull: true,
        },
      );

      // Slow Worker (Simulated Low-Power Edge Node): 60ms per micro-chunk (10x slower)
      const slowWorker = await createSimulatedWorker(
        url,
        room.roomId,
        room.secret,
        "slow-edge-node",
        {
          cores: 2,
          gpus: [],
          computeDelayMs: 60,
          autoComplete: true,
          autoPull: true,
        },
      );

      // Submit a job with 20 micro-chunks and Guided Self-Scheduling
      const totalChunks = 20;
      const tasks = Array.from({ length: totalChunks }, (_, i) => ({
        index: i,
        entrypoint: "monte_carlo.py",
        args: ["--partition", String(i), "--partitions", String(totalChunks)],
        env: {},
        inputs: [],
        outputFilename: `out_${i}.json`,
      }));

      const job = server.jobs.submitJob(room.roomId, {
        specVersion: 1,
        name: "heterogeneous-sweep",
        runtime: "python",
        execution: {
          strategy: "task-parallel",
          workers: "auto",
          partitions: totalChunks,
        },
        scheduling: {
          algorithm: "work-stealing",
          factor: 2,
          minChunkSize: 1,
          leaseTimeoutSec: 15,
        },
        resources: { cpu: 1, memory: "256MB", gpu: "none" },
        entrypoint: "monte_carlo.py",
        tasks,
      });

      // Poll until all chunks complete (fast execution)
      const start = Date.now();
      let completed = false;
      while (Date.now() - start < 3500) {
        const detail = server.jobs.getJobDetail(job.jobId);
        if (detail?.status === "completed") {
          completed = true;
          break;
        }
        await new Promise((r) => setTimeout(r, 40));
      }

      expect(completed).toBe(true);

      const finalDetail = server.jobs.getJobDetail(job.jobId)!;
      expect(finalDetail.status).toBe("completed");
      expect(finalDetail.progress.completedTasks).toBe(totalChunks);

      // Verify that fast worker dynamically stole and executed significantly more chunks!
      const fastCount = fastWorker.completedTasks.length;
      const slowCount = slowWorker.completedTasks.length;

      expect(fastCount + slowCount).toBe(totalChunks);
      expect(fastCount).toBeGreaterThan(slowCount * 2); // Fast worker did at least 2-3x more
      expect(fastCount).toBeGreaterThanOrEqual(14); // Fast worker took the lion's share (~70-90%)
      expect(slowCount).toBeGreaterThanOrEqual(1); // Slow worker was not locked out

      // Check coordinator work-stealing stats
      const stats = server.jobs.workStealingQueue.getStats(job.jobId);
      expect(stats.completedCount).toBe(totalChunks);
      expect(stats.workerCompletions["fast-gpu-node"]).toBe(fastCount);
      expect(stats.workerCompletions["slow-edge-node"]).toBe(slowCount);

      await fastWorker.close();
      await slowWorker.close();
    } finally {
      await server.close();
    }
  });

  it("straggler and worker failure recovery: worker crashes mid-lease and active worker immediately steals the task and completes the job", async () => {
    const dir = makeTempDir();
    const server = new CoordinatorServer({
      dataDir: dir,
      logger: silentLogger,
      heartbeatTimeoutMs: 600,
      leaseTimeoutMs: 500,
      leaseWatchdogIntervalMs: 100,
    });
    const { url } = await server.listen(0, "127.0.0.1");

    try {
      const room = server.rooms.createRoom("recovery-room");

      // Stable Worker: always completes tasks reliably
      const stableWorker = await createSimulatedWorker(
        url,
        room.roomId,
        room.secret,
        "worker-stable",
        {
          cores: 4,
          computeDelayMs: 15,
          autoComplete: true,
          autoPull: true,
        },
      );

      // Fragile Worker: will accept a task and abruptly terminate
      let fragileKilled = false;
      const fragileWorker = await createSimulatedWorker(
        url,
        room.roomId,
        room.secret,
        "worker-fragile",
        {
          cores: 4,
          computeDelayMs: 200,
          autoComplete: false, // Don't auto-complete
          onAssigned: (manifest) => {
            // Abruptly kill the worker as soon as it receives the assignment
            if (!fragileKilled) {
              fragileKilled = true;
              fragileWorker.ws.terminate();
            }
          },
        },
      );

      // Submit job with 4 tasks
      const tasks = Array.from({ length: 4 }, (_, i) => ({
        index: i,
        entrypoint: "task.py",
        args: [],
        env: {},
        inputs: [],
        outputFilename: `out_${i}.json`,
      }));

      const job = server.jobs.submitJob(room.roomId, {
        specVersion: 1,
        name: "resilience-sweep",
        runtime: "python",
        execution: { strategy: "task-parallel", workers: "auto" },
        resources: { cpu: 2, memory: "256MB", gpu: "none" },
        entrypoint: "task.py",
        tasks,
      });

      // Wait for recovery and full completion
      const start = Date.now();
      let completed = false;
      while (Date.now() - start < 3000) {
        const detail = server.jobs.getJobDetail(job.jobId);
        if (detail?.status === "completed") {
          completed = true;
          break;
        }
        await new Promise((r) => setTimeout(r, 50));
      }

      expect(completed).toBe(true);

      const finalDetail = server.jobs.getJobDetail(job.jobId)!;
      expect(finalDetail.status).toBe("completed");
      expect(finalDetail.progress.completedTasks).toBe(4);
      expect(finalDetail.progress.failedTasks).toBe(0);

      // Stable worker finished all tasks including the stolen task
      expect(stableWorker.completedTasks).toHaveLength(4);

      // Stolen count was incremented
      const stats = server.jobs.workStealingQueue.getStats(job.jobId);
      expect(stats.stolenCount).toBeGreaterThanOrEqual(1);

      await stableWorker.close();
    } finally {
      await server.close();
    }
  });

  it("high-concurrency race condition safety: 15 workers claiming tasks concurrently without double allocation", async () => {
    const dir = makeTempDir();
    const server = new CoordinatorServer({
      dataDir: dir,
      logger: silentLogger,
      heartbeatTimeoutMs: 15_000,
    });
    const { url } = await server.listen(0, "127.0.0.1");

    try {
      const room = server.rooms.createRoom("concurrency-room");
      const workerCount = 15;
      const totalTasks = 45;

      // Spin up 15 workers simultaneously
      const workerPromises = Array.from({ length: workerCount }, (_, i) =>
        createSimulatedWorker(url, room.roomId, room.secret, `concurrent-worker-${i}`, {
          cores: 2,
          computeDelayMs: 5 + (i % 5),
          autoComplete: true,
          autoPull: true,
        }),
      );
      const workers = await Promise.all(workerPromises);

      // Submit 45 micro-chunks
      const tasks = Array.from({ length: totalTasks }, (_, i) => ({
        index: i,
        entrypoint: "compute.py",
        args: ["--chunk", String(i)],
        env: {},
        inputs: [],
        outputFilename: `res_${i}.json`,
      }));

      // Track all task assignments globally to verify zero double allocation
      const globalAssignments: string[] = [];
      for (const w of workers) {
        const origOnAssigned = (w as any).options?.onAssigned;
        w.ws.on("message", (buf: Buffer) => {
          try {
            const env = decodeEnvelope(buf);
            if (env.type === "task.assign") {
              const m = (env.payload as { manifest: { taskId: string } }).manifest;
              globalAssignments.push(m.taskId);
            }
          } catch {
            // ignore
          }
        });
      }

      // Submit job
      const job = server.jobs.submitJob(room.roomId, {
        specVersion: 1,
        name: "high-concurrency-job",
        runtime: "python",
        execution: { strategy: "task-parallel", workers: "auto" },
        scheduling: {
          algorithm: "work-stealing",
          factor: 2,
          minChunkSize: 1,
        },
        resources: { cpu: 1, memory: "128MB", gpu: "none" },
        entrypoint: "compute.py",
        tasks,
      });

      // Simultaneously trigger task pulls from all workers to cause maximum contention
      for (const w of workers) {
        w.pullTasks(2);
      }

      // Wait for all 45 tasks to complete
      const start = Date.now();
      let completed = false;
      while (Date.now() - start < 4000) {
        const detail = server.jobs.getJobDetail(job.jobId);
        if (detail?.status === "completed") {
          completed = true;
          break;
        }
        await new Promise((r) => setTimeout(r, 40));
      }

      expect(completed).toBe(true);

      const finalDetail = server.jobs.getJobDetail(job.jobId)!;
      expect(finalDetail.progress.completedTasks).toBe(totalTasks);

      // STRICT CONCURRENCY SAFETY CHECKS:
      // 1. Every task was assigned and completed
      const allAssignedTaskIds = workers.flatMap((w) => w.assignedTasks.map((t) => t.taskId));
      expect(new Set(allAssignedTaskIds).size).toBe(totalTasks);

      // 2. Exactly totalTasks assignments occurred across all workers (ZERO duplicate assignments)
      expect(allAssignedTaskIds).toHaveLength(totalTasks);

      // 3. Every task in the detail is completed exactly once
      for (const task of finalDetail.tasks) {
        expect(task.status).toBe("completed");
        expect(task.attempt).toBe(1);
      }

      await Promise.all(workers.map((w) => w.close()));
    } finally {
      await server.close();
    }
  });

  it("protocol integration: supports explicit task.pull and task.yield with lease lifecycle", async () => {
    const dir = makeTempDir();
    const server = new CoordinatorServer({
      dataDir: dir,
      logger: silentLogger,
      heartbeatTimeoutMs: 10_000,
    });
    const { url } = await server.listen(0, "127.0.0.1");

    try {
      const room = server.rooms.createRoom("protocol-room");

      // Worker 1: manual execution
      const workerA = await createSimulatedWorker(
        url,
        room.roomId,
        room.secret,
        "worker-a-manual",
        {
          cores: 1,
          autoComplete: false,
        },
      );

      // Worker 2: standby worker
      const workerB = await createSimulatedWorker(
        url,
        room.roomId,
        room.secret,
        "worker-b-standby",
        {
          cores: 1,
          autoComplete: false,
        },
      );

      // Submit a 1-task job (will be assigned to worker-a-manual first by tie-breaker)
      const job = server.jobs.submitJob(room.roomId, {
        specVersion: 1,
        name: "protocol-job",
        runtime: "python",
        execution: { strategy: "task-parallel", workers: "auto" },
        resources: { cpu: 1, memory: "128MB", gpu: "none" },
        entrypoint: "main.py",
        tasks: [{ index: 0, entrypoint: "main.py", args: [], env: {}, inputs: [] }],
      });

      await new Promise((r) => setTimeout(r, 80));

      expect(workerA.assignedTasks).toHaveLength(1);
      const firstTask = workerA.assignedTasks[0]!;

      // Verify active lease exists on workerA
      const leaseA = server.jobs.workStealingQueue.getLease(firstTask.taskId);
      expect(leaseA).toBeDefined();
      expect(leaseA?.workerId).toBe("worker-a-manual");

      // Worker A voluntarily yields the task back to the queue!
      workerA.yieldTask(firstTask.taskId, "voluntary yield test");
      await new Promise((r) => setTimeout(r, 80));

      // Worker B should have stolen the task!
      expect(workerB.assignedTasks).toHaveLength(1);
      expect(workerB.assignedTasks[0]!.taskId).toBe(firstTask.taskId);

      const leaseB = server.jobs.workStealingQueue.getLease(firstTask.taskId);
      expect(leaseB).toBeDefined();
      expect(leaseB?.workerId).toBe("worker-b-standby");

      await workerA.close();
      await workerB.close();
    } finally {
      await server.close();
    }
  });

  it("lease watchdog recovers stalled workers without active heartbeats", async () => {
    const dir = makeTempDir();
    const server = new CoordinatorServer({
      dataDir: dir,
      logger: silentLogger,
      heartbeatTimeoutMs: 10_000,
      leaseTimeoutMs: 300, // Very short lease timeout
      leaseWatchdogIntervalMs: 80,
    });
    const { url } = await server.listen(0, "127.0.0.1");

    try {
      const room = server.rooms.createRoom("stall-room");

      // Worker A Stalled (alphabetically first): receives task but stalls (no heartbeats, no completion)
      const stalledWorker = await createSimulatedWorker(
        url,
        room.roomId,
        room.secret,
        "worker-a-zombie",
        {
          cores: 2,
          autoComplete: false,
        },
      );

      // Worker B Backup: ready to steal
      const backupWorker = await createSimulatedWorker(
        url,
        room.roomId,
        room.secret,
        "worker-b-backup",
        {
          cores: 2,
          computeDelayMs: 10,
          autoComplete: true,
          autoPull: true,
        },
      );

      const job = server.jobs.submitJob(room.roomId, {
        specVersion: 1,
        name: "stall-job",
        runtime: "python",
        execution: { strategy: "task-parallel", workers: "auto" },
        resources: { cpu: 2, memory: "256MB", gpu: "none" },
        entrypoint: "main.py",
        tasks: [{ index: 0, entrypoint: "main.py", args: [], env: {}, inputs: [] }],
      });

      await new Promise((r) => setTimeout(r, 80));
      // First assigned to worker-a-zombie (alphabetically first)
      expect(stalledWorker.assignedTasks).toHaveLength(1);

      // Wait 500ms for lease timeout and watchdog check
      await new Promise((r) => setTimeout(r, 550));

      // Backup worker stole and completed the task!
      expect(backupWorker.completedTasks).toHaveLength(1);
      const detail = server.jobs.getJobDetail(job.jobId)!;
      expect(detail.status).toBe("completed");
      expect(detail.tasks[0]?.workerId).toBe("worker-b-backup");
      expect(detail.tasks[0]?.attempt).toBe(2);

      await stalledWorker.close();
      await backupWorker.close();
    } finally {
      await server.close();
    }
  });

  it("inverted heterogeneous simulation: slow worker with 16 cores does NOT hoard work; fast 2-core GPU worker processes the majority", async () => {
    const dir = makeTempDir();
    const server = new CoordinatorServer({
      dataDir: dir,
      logger: silentLogger,
      heartbeatTimeoutMs: 10_000,
    });
    const { url } = await server.listen(0, "127.0.0.1");

    try {
      const room = server.rooms.createRoom("inverted-hetero-room");

      // Slow Worker (many cores: 16 cores, but 250ms per task):
      const slowWorker = await createSimulatedWorker(
        url,
        room.roomId,
        room.secret,
        "worker-slow-16cores",
        {
          cores: 16,
          computeDelayMs: 250,
          autoComplete: true,
          autoPull: true,
        },
      );

      // Fast Worker (few cores: only 2 cores, but 6ms per task):
      const fastWorker = await createSimulatedWorker(
        url,
        room.roomId,
        room.secret,
        "worker-fast-2cores",
        {
          cores: 2,
          computeDelayMs: 6,
          autoComplete: true,
          autoPull: true,
        },
      );

      const totalChunks = 20;
      const tasks = Array.from({ length: totalChunks }, (_, i) => ({
        index: i,
        entrypoint: "monte_carlo.py",
        args: ["--partition", String(i), "--partitions", String(totalChunks)],
        env: {},
        inputs: [],
        outputFilename: `out_${i}.json`,
      }));

      const job = server.jobs.submitJob(room.roomId, {
        specVersion: 1,
        name: "inverted-hetero-sweep",
        runtime: "python",
        execution: { strategy: "task-parallel", workers: "auto", partitions: totalChunks },
        scheduling: {
          algorithm: "work-stealing",
          factor: 2,
          minChunkSize: 1,
          leaseTimeoutSec: 15,
        },
        resources: { cpu: 1, memory: "256MB", gpu: "none" },
        entrypoint: "monte_carlo.py",
        tasks,
      });

      const start = Date.now();
      let completed = false;
      while (Date.now() - start < 3500) {
        const detail = server.jobs.getJobDetail(job.jobId);
        if (detail?.status === "completed") {
          completed = true;
          break;
        }
        await new Promise((r) => setTimeout(r, 40));
      }

      expect(completed).toBe(true);

      const finalDetail = server.jobs.getJobDetail(job.jobId)!;
      expect(finalDetail.status).toBe("completed");
      expect(finalDetail.progress.completedTasks).toBe(totalChunks);

      const fastCount = fastWorker.completedTasks.length;
      const slowCount = slowWorker.completedTasks.length;

      // Inverted capacity test: Despite slow worker having 8x more cores (16 vs 2),
      // GSS micro-chunking prevented slow worker from hoarding all 20 chunks!
      // Fast worker dynamically pulled micro-chunks and executed the majority!
      expect(fastCount + slowCount).toBe(totalChunks);
      expect(fastCount).toBeGreaterThan(slowCount); // Fast worker got the clear majority
      expect(fastCount).toBeGreaterThanOrEqual(12);
      expect(slowCount).toBeGreaterThanOrEqual(1);

      await slowWorker.close();
      await fastWorker.close();
    } finally {
      await server.close();
    }
  });

  it("heartbeat spoofing prevention: continuous worker heartbeats without progress cannot renew lease past maxExpiresAt", async () => {
    const dir = makeTempDir();
    const server = new CoordinatorServer({
      dataDir: dir,
      logger: silentLogger,
      heartbeatTimeoutMs: 10_000,
      leaseTimeoutMs: 200, // 200ms lease, hard limit maxExpiresAt = 600ms
      leaseWatchdogIntervalMs: 50,
    });
    const { url } = await server.listen(0, "127.0.0.1");

    try {
      const room = server.rooms.createRoom("spoof-room");

      // Zombie worker (alphabetically first): actively spams heartbeats every 30ms but never reports progress or completes
      let heartbeatInterval: NodeJS.Timeout | null = null;
      const zombieWorker = await createSimulatedWorker(
        url,
        room.roomId,
        room.secret,
        "worker-a-zombie-heartbeater",
        {
          cores: 1,
          autoComplete: false,
          onAssigned: () => {
            heartbeatInterval = setInterval(() => {
              zombieWorker.sendEnvelope("worker.heartbeat", {
                workerId: "worker-a-zombie-heartbeater",
                roomId: room.roomId,
                status: "online",
                cpuUtilization: 10,
                memoryAvailable: 8 * 1024 ** 3,
                memoryUtilization: 20,
                gpuUtilizations: [],
                activeTaskIds: zombieWorker.assignedTasks.map((t) => t.taskId),
              });
            }, 30);
          },
        },
      );

      // Active recovery worker
      const recoveryWorker = await createSimulatedWorker(
        url,
        room.roomId,
        room.secret,
        "worker-b-active-recovery",
        {
          cores: 1,
          computeDelayMs: 10,
          autoComplete: true,
          autoPull: true,
        },
      );

      const job = server.jobs.submitJob(room.roomId, {
        specVersion: 1,
        name: "spoof-job",
        runtime: "python",
        execution: { strategy: "task-parallel", workers: "auto" },
        scheduling: {
          algorithm: "work-stealing",
          factor: 2,
          minChunkSize: 1,
        },
        resources: { cpu: 1, memory: "128MB", gpu: "none" },
        entrypoint: "main.py",
        tasks: [{ index: 0, entrypoint: "main.py", args: [], env: {}, inputs: [] }],
      });

      // Wait 100ms: first assigned to zombie worker
      await new Promise((r) => setTimeout(r, 100));
      expect(zombieWorker.assignedTasks).toHaveLength(1);

      // Wait for watchdog to detect that hard deadline expired despite continuous heartbeats
      const start = Date.now();
      let completed = false;
      while (Date.now() - start < 2500) {
        const detail = server.jobs.getJobDetail(job.jobId);
        if (detail?.status === "completed") {
          completed = true;
          break;
        }
        await new Promise((r) => setTimeout(r, 50));
      }

      if (heartbeatInterval) clearInterval(heartbeatInterval);
      expect(completed).toBe(true);

      // Recovery worker successfully stole the zombie task and finished it!
      expect(recoveryWorker.completedTasks).toHaveLength(1);
      const finalDetail = server.jobs.getJobDetail(job.jobId)!;
      expect(finalDetail.tasks[0]?.attempt).toBe(2);
      expect(finalDetail.tasks[0]?.workerId).toBe("worker-b-active-recovery");

      await zombieWorker.close();
      await recoveryWorker.close();
    } finally {
      await server.close();
    }
  });
});
