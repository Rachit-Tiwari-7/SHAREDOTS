import type { WorkerCapabilities, WorkerHeartbeatPayload, WorkerStatus } from "@sharedots/protocol";
import type { CoordinatorDatabase } from "../storage/sqlite.js";

export interface RegisteredWorker {
  workerId: string;
  roomId: string;
  capabilities: WorkerCapabilities;
  status: WorkerStatus;
  lastHeartbeatAt: number;
  registeredAt: number;
  activeTaskIds: string[];
  completedTasks: number;
  failedTasks: number;
  heartbeatJitterMs: number;
  ip?: string;
}

export type WorkerLostHandler = (worker: RegisteredWorker, reason: string) => void;

export class WorkerRegistry {
  private readonly workers = new Map<string, RegisteredWorker>();
  private watchdogTimer: NodeJS.Timeout | null = null;
  private onWorkerLost: WorkerLostHandler | null = null;

  constructor(
    private readonly db: CoordinatorDatabase,
    private readonly heartbeatTimeoutMs: number = 15_000,
  ) {
    // Reload persisted workers as offline until they reconnect
    for (const row of this.db.listWorkers()) {
      try {
        const caps = JSON.parse(row.capabilitiesJson) as WorkerCapabilities;
        caps.status = "offline";
        this.workers.set(row.workerId, {
          workerId: row.workerId,
          roomId: row.roomId,
          capabilities: caps,
          status: "offline",
          lastHeartbeatAt: row.lastHeartbeatAt,
          registeredAt: row.registeredAt,
          activeTaskIds: [],
          completedTasks: row.completedTasks,
          failedTasks: row.failedTasks,
          heartbeatJitterMs: 0,
        });
      } catch {
        // Skip malformed legacy row
      }
    }
  }

  setWorkerLostHandler(handler: WorkerLostHandler): void {
    this.onWorkerLost = handler;
  }

  startWatchdog(checkIntervalMs = 1000): void {
    if (this.watchdogTimer) return;
    this.watchdogTimer = setInterval(() => {
      this.checkHeartbeats();
    }, checkIntervalMs);
    this.watchdogTimer.unref();
  }

  stopWatchdog(): void {
    if (this.watchdogTimer) {
      clearInterval(this.watchdogTimer);
      this.watchdogTimer = null;
    }
  }

  register(roomId: string, capabilities: WorkerCapabilities, ip?: string): RegisteredWorker {
    const now = Date.now();
    const existing = this.workers.get(capabilities.workerId);
    const updatedCaps: WorkerCapabilities = { ...capabilities, status: "online" };
    const worker: RegisteredWorker = {
      workerId: capabilities.workerId,
      roomId,
      capabilities: updatedCaps,
      status: "online",
      lastHeartbeatAt: now,
      registeredAt: existing?.registeredAt ?? now,
      activeTaskIds: [],
      completedTasks: existing?.completedTasks ?? 0,
      failedTasks: existing?.failedTasks ?? 0,
      heartbeatJitterMs: 0,
      ip: ip ?? existing?.ip,
    };
    this.workers.set(worker.workerId, worker);
    this.db.upsertWorker({
      workerId: worker.workerId,
      roomId,
      hostname: capabilities.hostname,
      status: "online",
      capabilitiesJson: JSON.stringify(updatedCaps),
      lastHeartbeatAt: now,
      registeredAt: worker.registeredAt,
    });
    this.db.audit(roomId, worker.workerId, "worker.register", {
      hostname: capabilities.hostname,
      cores: capabilities.cpu.cores,
      runtimes: capabilities.supportedRuntimes,
    });
    return worker;
  }

  heartbeat(payload: WorkerHeartbeatPayload): RegisteredWorker | null {
    const worker = this.workers.get(payload.workerId);
    if (!worker || worker.roomId !== payload.roomId) return null;

    const now = Date.now();
    const elapsed = now - worker.lastHeartbeatAt;
    const jitter = Math.abs(elapsed - 5000);
    worker.heartbeatJitterMs = Math.round(worker.heartbeatJitterMs * 0.7 + jitter * 0.3);
    worker.lastHeartbeatAt = now;
    worker.status = payload.status;
    worker.activeTaskIds = [...payload.activeTaskIds];
    worker.capabilities = {
      ...worker.capabilities,
      status: payload.status,
      cpu: {
        ...worker.capabilities.cpu,
        utilization: payload.cpuUtilization,
      },
      memory: {
        ...worker.capabilities.memory,
        available: payload.memoryAvailable,
        utilization: payload.memoryUtilization,
      },
      gpus: worker.capabilities.gpus.map((g, idx) => ({
        ...g,
        utilization: payload.gpuUtilizations[idx] ?? g.utilization,
      })),
      ...(payload.systemTelemetry ? { systemTelemetry: payload.systemTelemetry } : {}),
    };

    this.db.updateWorkerHeartbeat(
      worker.workerId,
      worker.status,
      JSON.stringify(worker.capabilities),
      now,
    );
    return worker;
  }

  markOffline(workerId: string, reason: string): void {
    const worker = this.workers.get(workerId);
    if (!worker || worker.status === "offline") return;
    worker.status = "offline";
    worker.capabilities = { ...worker.capabilities, status: "offline" };
    worker.activeTaskIds = [];
    this.db.updateWorkerStatus(workerId, "offline");
    this.db.audit(worker.roomId, workerId, "worker.offline", { reason });
    if (this.onWorkerLost) {
      this.onWorkerLost(worker, reason);
    }
  }

  removeWorker(workerId: string): boolean {
    const worker = this.workers.get(workerId);
    if (!worker) return false;
    this.markOffline(workerId, "removed");
    this.workers.delete(workerId);
    this.db.deleteWorker(workerId);
    return true;
  }

  recordTaskOutcome(workerId: string, success: boolean): void {
    const worker = this.workers.get(workerId);
    if (!worker) return;
    if (success) {
      worker.completedTasks += 1;
      this.db.incrementWorkerStats(workerId, 1, 0);
    } else {
      worker.failedTasks += 1;
      this.db.incrementWorkerStats(workerId, 0, 1);
    }
  }

  get(workerId: string): RegisteredWorker | null {
    return this.workers.get(workerId) ?? null;
  }

  list(roomId?: string): RegisteredWorker[] {
    const all = Array.from(this.workers.values());
    const filtered = roomId ? all.filter((w) => w.roomId === roomId) : all;
    return filtered.sort((a, b) => a.workerId.localeCompare(b.workerId));
  }

  listOnline(roomId: string): RegisteredWorker[] {
    return this.list(roomId).filter((w) => w.status === "online" || w.status === "busy");
  }

  checkHeartbeats(now = Date.now()): void {
    for (const worker of this.workers.values()) {
      if (worker.status === "offline") continue;
      if (now - worker.lastHeartbeatAt > this.heartbeatTimeoutMs) {
        this.markOffline(
          worker.workerId,
          `heartbeat timeout (${now - worker.lastHeartbeatAt}ms > ${this.heartbeatTimeoutMs}ms)`,
        );
      }
    }
  }
}
