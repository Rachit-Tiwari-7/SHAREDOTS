import type { GpuRequirement, Runtime, WorkerCapabilities } from "@sharedots/protocol";

export interface SchedulableTask {
  taskId: string;
  runtime: Runtime;
  priority: number;
  resources: {
    cpu: number;
    memoryBytes: number;
    gpu: GpuRequirement;
    gpuBackend?: string;
    gpuMemoryBytes?: number;
  };
}

export interface SchedulableWorker {
  workerId: string;
  status: "online" | "busy" | "offline";
  capabilities: WorkerCapabilities;
  completedTasks: number;
  failedTasks: number;
  heartbeatJitterMs?: number;
}

export interface ResourceReservation {
  taskId: string;
  workerId: string;
  cpu: number;
  memoryBytes: number;
  gpus: number;
  reservedAt: number;
}

export interface WorkerEffectiveCapacity {
  maxCpu: number;
  maxMemoryBytes: number;
  maxGpus: number;
  reservedCpu: number;
  reservedMemoryBytes: number;
  reservedGpus: number;
  freeCpu: number;
  freeMemoryBytes: number;
  freeGpus: number;
}

export class ResourceScheduler {
  private readonly reservations = new Map<string, ResourceReservation>();

  computeCapacity(worker: SchedulableWorker): WorkerEffectiveCapacity {
    const caps = worker.capabilities;
    const cpuLimitPct = caps.limits?.cpuLimitPercent;
    const maxCpu =
      cpuLimitPct !== undefined
        ? Math.max(1, (caps.cpu.cores * Math.min(100, Math.max(1, cpuLimitPct))) / 100)
        : caps.cpu.cores;

    const memLimit = caps.limits?.memoryLimitBytes;
    const maxMemoryBytes =
      memLimit !== undefined ? Math.min(memLimit, caps.memory.total) : caps.memory.total;

    const gpuEnabled = caps.limits?.gpuEnabled ?? caps.gpus.length > 0;
    const maxGpus = gpuEnabled ? caps.gpus.length : 0;

    let reservedCpu = 0;
    let reservedMemoryBytes = 0;
    let reservedGpus = 0;
    for (const r of this.reservations.values()) {
      if (r.workerId === worker.workerId) {
        reservedCpu += r.cpu;
        reservedMemoryBytes += r.memoryBytes;
        reservedGpus += r.gpus;
      }
    }

    // Account for both declared contribution cap AND live host available memory
    const freeCpu = Math.max(0, maxCpu - reservedCpu);
    const liveFreeMem = Math.min(maxMemoryBytes, caps.memory.available);
    const freeMemoryBytes = Math.max(0, Math.min(maxMemoryBytes - reservedMemoryBytes, liveFreeMem));
    const freeGpus = Math.max(0, maxGpus - reservedGpus);

    return {
      maxCpu,
      maxMemoryBytes,
      maxGpus,
      reservedCpu,
      reservedMemoryBytes,
      reservedGpus,
      freeCpu,
      freeMemoryBytes,
      freeGpus,
    };
  }

  /**
   * Independent deterministic resource-aware worker selection.
   * Returns the highest-scoring eligible worker or null if no worker fits without overcommitting.
   */
  select(task: SchedulableTask, workers: SchedulableWorker[]): SchedulableWorker | null {
    const scored: Array<{ worker: SchedulableWorker; score: number }> = [];

    const activeCounts = new Map<string, number>();
    for (const r of this.reservations.values()) {
      activeCounts.set(r.workerId, (activeCounts.get(r.workerId) ?? 0) + 1);
    }

    for (const worker of workers) {
      if (worker.status === "offline") continue;
      if (!worker.capabilities.supportedRuntimes.includes(task.runtime)) continue;

      const cap = this.computeCapacity(worker);

      // Strictly prevent CPU and RAM overcommit
      if (cap.freeCpu + 1e-6 < task.resources.cpu) continue;
      if (cap.freeMemoryBytes < task.resources.memoryBytes) continue;

      // GPU compatibility filtering
      if (task.resources.gpu === "required") {
        if (cap.freeGpus < 1) continue;
        const matchingGpus = worker.capabilities.gpus.filter((g) => {
          const backendOk =
            !task.resources.gpuBackend ||
            g.supportedBackends
              .map((b) => b.toLowerCase())
              .includes(task.resources.gpuBackend.toLowerCase());
          const vramOk =
            !task.resources.gpuMemoryBytes || g.memoryAvailable >= task.resources.gpuMemoryBytes;
          return backendOk && vramOk;
        });
        if (matchingGpus.length === 0) continue;
      }

      // Compute multi-factor score with explicit GPU spread across peers
      const freeCpuRatio = cap.maxCpu > 0 ? cap.freeCpu / cap.maxCpu : 0;
      const freeMemRatio = cap.maxMemoryBytes > 0 ? cap.freeMemoryBytes / cap.maxMemoryBytes : 0;
      const freeGpuRatio = cap.maxGpus > 0 ? cap.freeGpus / cap.maxGpus : 0;
      const activeTasksOnWorker = activeCounts.get(worker.workerId) ?? 0;
      const spreadPenalty = Math.min(0.45, activeTasksOnWorker * 0.14);
      const liveLoadPenalty = (worker.capabilities.cpu.utilization / 100) * 0.2;
      const totalHistory = worker.completedTasks + worker.failedTasks;
      const failureRate = totalHistory > 0 ? worker.failedTasks / totalHistory : 0;
      const networkPenalty = Math.min(0.15, ((worker.heartbeatJitterMs ?? 0) / 5000) * 0.15);
      const gpuBonus =
        task.resources.gpu !== "none" && cap.freeGpus > 0 ? 0.15 + freeGpuRatio * 0.25 : 0;
      const priorityFactor = 1 + (task.priority - 50) / 1000;

      // Prefer spreading work across workers with higher free ratio & capacity
      const score =
        (freeCpuRatio * 0.40 +
          freeMemRatio * 0.28 +
          (cap.freeCpu / (cap.freeCpu + 4)) * 0.12 +
          gpuBonus -
          spreadPenalty -
          liveLoadPenalty -
          failureRate * 0.35 -
          networkPenalty) *
        priorityFactor;

      scored.push({ worker, score });
    }

    if (scored.length === 0) {
      return null;
    }

    // Sort by score descending, deterministic tie-breaker by workerId ascending
    scored.sort((a, b) => {
      const diff = b.score - a.score;
      if (Math.abs(diff) > 1e-9) return diff;
      return a.worker.workerId.localeCompare(b.worker.workerId);
    });

    return scored[0]!.worker;
  }

  reserve(task: SchedulableTask, workerId: string): ResourceReservation {
    const reservation: ResourceReservation = {
      taskId: task.taskId,
      workerId,
      cpu: task.resources.cpu,
      memoryBytes: task.resources.memoryBytes,
      gpus: task.resources.gpu === "required" ? 1 : 0,
      reservedAt: Date.now(),
    };
    this.reservations.set(task.taskId, reservation);
    return reservation;
  }

  release(taskId: string): boolean {
    return this.reservations.delete(taskId);
  }

  releaseForWorker(workerId: string): ResourceReservation[] {
    const released: ResourceReservation[] = [];
    for (const [taskId, res] of this.reservations.entries()) {
      if (res.workerId === workerId) {
        released.push(res);
        this.reservations.delete(taskId);
      }
    }
    return released;
  }

  listReservations(workerId?: string): ResourceReservation[] {
    const all = Array.from(this.reservations.values());
    return workerId ? all.filter((r) => r.workerId === workerId) : all;
  }
}
