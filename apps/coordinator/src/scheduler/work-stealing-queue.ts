import type { TaskSpec } from "@sharedots/protocol";

export interface QueuedTask {
  taskId: string;
  jobId: string;
  roomId: string;
  taskIndex: number;
  priority: number;
  spec: TaskSpec;
  status: "pending" | "leased" | "completed" | "failed";
  attempt: number;
  maxAttempts: number;
  createdAt: number;
  lastWorkerId?: string;
}

export interface TaskLease {
  taskId: string;
  jobId: string;
  roomId: string;
  workerId: string;
  attempt: number;
  leasedAt: number;
  expiresAt: number;
  leaseDurationMs: number;
  maxExpiresAt: number;
  lastProgressAt?: number;
}

export interface LeasedTaskEvent {
  task: QueuedTask;
  previousWorkerId: string;
  reason: "lease_expired" | "worker_lost" | "yielded" | "retry";
}

export interface WorkStealingStats {
  queuedCount: number;
  leasedCount: number;
  completedCount: number;
  failedCount: number;
  stolenCount: number;
  workerCompletions: Record<string, number>;
}

export interface GssOptions {
  factor?: number;
  minChunk?: number;
  maxChunk?: number;
  workerCapacity?: number;
}

/**
 * Pure Guided Self-Scheduling (GSS) batch size calculation.
 * Computes optimal adaptive chunk size:
 *   K = ceil(remaining / (factor * activeWorkers))
 * Bounded by minChunk, maxChunk, and workerCapacity.
 *
 * Near completion (remaining is small), automatically shrinks down to 1 (micro-chunking)
 * to completely eliminate tail latency and worker stragglers.
 */
export function computeGssChunkSize(
  remaining: number,
  activeWorkers: number,
  options?: GssOptions,
): number {
  if (remaining <= 0) return 0;
  const p = Math.max(1, activeWorkers);
  const minChunk = Math.max(1, options?.minChunk ?? 1);
  const maxChunk = options?.maxChunk ?? Math.max(minChunk, Math.ceil(remaining / p));

  let chunkSize: number;
  if (p === 1) {
    // If only 1 worker is available, allow worker to utilize its full capacity
    chunkSize = options?.workerCapacity ?? remaining;
  } else {
    const factor = options?.factor ?? 2;
    chunkSize = Math.ceil(remaining / (factor * p));
  }

  chunkSize = Math.max(minChunk, chunkSize);
  chunkSize = Math.min(chunkSize, maxChunk, remaining);

  if (options?.workerCapacity !== undefined && options.workerCapacity > 0) {
    chunkSize = Math.min(chunkSize, options.workerCapacity);
  }

  return Math.max(1, chunkSize);
}

export class WorkStealingQueue {
  private readonly tasks = new Map<string, QueuedTask>();
  private readonly activeLeases = new Map<string, TaskLease>();
  private readonly workerCompletions: Record<string, number> = {};
  private stolenCount = 0;
  private defaultLeaseTimeoutMs: number;

  constructor(defaultLeaseTimeoutMs = 15_000) {
    this.defaultLeaseTimeoutMs = defaultLeaseTimeoutMs;
  }

  setDefaultLeaseTimeoutMs(ms: number): void {
    this.defaultLeaseTimeoutMs = ms;
  }

  getDefaultLeaseTimeoutMs(): number {
    return this.defaultLeaseTimeoutMs;
  }

  /**
   * Enqueue a batch of tasks for a job.
   */
  enqueueTask(task: QueuedTask): void {
    this.tasks.set(task.taskId, { ...task });
  }

  enqueueTasks(tasks: QueuedTask[]): void {
    for (const t of tasks) {
      this.enqueueTask(t);
    }
  }

  getTask(taskId: string): QueuedTask | undefined {
    return this.tasks.get(taskId);
  }

  hasTask(taskId: string): boolean {
    return this.tasks.has(taskId);
  }

  /**
   * Explicitly record a lease for a task (e.g. when coordinator assigns it directly).
   */
  recordLease(
    taskId: string,
    workerId: string,
    timeoutMs?: number,
    attempt?: number,
    maxLeaseTimeoutMs?: number,
  ): TaskLease | undefined {
    const task = this.tasks.get(taskId);
    if (!task) return undefined;
    task.status = "leased";
    task.lastWorkerId = undefined;
    if (attempt !== undefined) {
      task.attempt = attempt;
    } else {
      task.attempt += 1;
    }
    const duration = timeoutMs ?? this.defaultLeaseTimeoutMs;
    const maxDuration = maxLeaseTimeoutMs ?? duration * 3;
    const now = Date.now();
    const lease: TaskLease = {
      taskId: task.taskId,
      jobId: task.jobId,
      roomId: task.roomId,
      workerId,
      attempt: task.attempt,
      leasedAt: now,
      expiresAt: now + duration,
      leaseDurationMs: duration,
      maxExpiresAt: now + maxDuration,
    };
    this.activeLeases.set(task.taskId, lease);
    return lease;
  }

  /**
   * Get all pending tasks, ordered by priority descending, createdAt ascending, taskIndex ascending.
   */
  getPendingTasks(roomId?: string, jobId?: string): QueuedTask[] {
    const result: QueuedTask[] = [];
    for (const t of this.tasks.values()) {
      if (t.status !== "pending") continue;
      if (roomId && t.roomId !== roomId) continue;
      if (jobId && t.jobId !== jobId) continue;
      result.push(t);
    }

    result.sort((a, b) => {
      if (b.priority !== a.priority) return b.priority - a.priority;
      if (a.createdAt !== b.createdAt) return a.createdAt - b.createdAt;
      return a.taskIndex - b.taskIndex;
    });

    return result;
  }

  /**
   * Atomic task claiming with Guided Self-Scheduling.
   * Pulls next micro-chunks or batch for the requesting worker.
   */
  claimTasksForWorker(
    workerId: string,
    roomId: string,
    options?: {
      jobId?: string;
      maxTasks?: number;
      workerCapacity?: number;
      activeWorkersCount?: number;
      leaseTimeoutMs?: number;
      maxLeaseTimeoutMs?: number;
      gssFactor?: number;
      minChunkSize?: number;
      maxChunkSize?: number;
    },
  ): QueuedTask[] {
    const available = this.getPendingTasks(roomId, options?.jobId);
    if (available.length === 0) return [];

    const targetJobId = options?.jobId ?? available[0]!.jobId;
    let jobPending = available.filter((t) => t.jobId === targetJobId);
    if (jobPending.length === 0) return [];

    // Prioritize tasks that were not previously failed or yielded by this specific worker
    const preferred = jobPending.filter((t) => t.lastWorkerId !== workerId);
    if (preferred.length > 0 && preferred.length < jobPending.length) {
      const rest = jobPending.filter((t) => t.lastWorkerId === workerId);
      jobPending = [...preferred, ...rest];
    }

    const activeWorkers = options?.activeWorkersCount ?? 1;
    const gssChunkSize = computeGssChunkSize(jobPending.length, activeWorkers, {
      factor: options?.gssFactor ?? 2,
      minChunk: options?.minChunkSize ?? 1,
      maxChunk: options?.maxChunkSize ?? options?.workerCapacity ?? options?.maxTasks,
      workerCapacity: options?.workerCapacity ?? options?.maxTasks,
    });

    const claimed: QueuedTask[] = [];
    const timeoutMs = options?.leaseTimeoutMs ?? this.defaultLeaseTimeoutMs;
    const maxTimeoutMs = options?.maxLeaseTimeoutMs ?? timeoutMs * 3;
    const now = Date.now();

    for (let i = 0; i < gssChunkSize && i < jobPending.length; i++) {
      const task = jobPending[i]!;
      task.status = "leased";
      task.lastWorkerId = undefined;
      task.attempt += 1;

      const lease: TaskLease = {
        taskId: task.taskId,
        jobId: task.jobId,
        roomId: task.roomId,
        workerId,
        attempt: task.attempt,
        leasedAt: now,
        expiresAt: now + timeoutMs,
        leaseDurationMs: timeoutMs,
        maxExpiresAt: now + maxTimeoutMs,
      };
      this.activeLeases.set(task.taskId, lease);
      claimed.push(task);
    }

    return claimed;
  }

  /**
   * Work-stealing: an idle worker steals an unstarted or queued task from a busy/slower worker.
   * Implements LIFO work-stealing from victim worker (steals victim's latest-assigned task),
   * allowing the victim worker to finish its in-flight task while the stealer processes the queued task.
   */
  stealUnstartedTask(
    stealerWorkerId: string,
    roomId: string,
    jobId?: string,
    leaseTimeoutMs?: number,
    minStealAgeMs?: number,
  ): { task: QueuedTask; victimWorkerId: string } | undefined {
    const candidateLeases: TaskLease[] = [];
    const workerTaskCounts = new Map<string, number>();

    for (const lease of this.activeLeases.values()) {
      if (lease.roomId !== roomId) continue;
      if (jobId && lease.jobId !== jobId) continue;
      if (lease.workerId === stealerWorkerId) continue;
      candidateLeases.push(lease);
      workerTaskCounts.set(lease.workerId, (workerTaskCounts.get(lease.workerId) ?? 0) + 1);
    }

    if (candidateLeases.length === 0) return undefined;

    const timeout = leaseTimeoutMs ?? this.defaultLeaseTimeoutMs;
    const minAge = minStealAgeMs ?? Math.min(60, Math.max(25, Math.floor(timeout / 10)));
    const now = Date.now();

    // A victim worker MUST have a backlog (count >= 2) AND at least one task unstarted for >= minAge.
    // This prevents thrashing or stealing newly assigned tasks from healthy nodes.
    const sortedVictims = Array.from(workerTaskCounts.entries())
      .filter(([wid, count]) => {
        return (
          count >= 2 &&
          candidateLeases.some((l) => l.workerId === wid && now - l.leasedAt >= minAge)
        );
      })
      .sort((a, b) => b[1] - a[1]);

    const targetVictimId = sortedVictims[0]?.[0];
    if (!targetVictimId) return undefined;

    // From victim's leases, steal newest assigned task (LIFO deque work-stealing from back of queue)
    const victimLeases = candidateLeases
      .filter((l) => l.workerId === targetVictimId)
      .sort((a, b) => {
        if (b.leasedAt !== a.leasedAt) return b.leasedAt - a.leasedAt;
        const bTask = this.tasks.get(b.taskId);
        const aTask = this.tasks.get(a.taskId);
        return (bTask?.taskIndex ?? 0) - (aTask?.taskIndex ?? 0);
      });

    // Pick candidate that isn't ping-ponging back to lastWorkerId, hasn't exhausted maxAttempts, and is >= minAge
    const stolenLease = victimLeases.find((l) => {
      const t = this.tasks.get(l.taskId);
      return (
        t &&
        t.lastWorkerId !== stealerWorkerId &&
        t.attempt < t.maxAttempts &&
        now - l.leasedAt >= minAge
      );
    });

    if (!stolenLease) return undefined;

    const task = this.tasks.get(stolenLease.taskId);
    if (!task) return undefined;

    this.activeLeases.delete(stolenLease.taskId);
    const duration = leaseTimeoutMs ?? this.defaultLeaseTimeoutMs;
    const maxDuration = duration * 3;

    task.status = "leased";
    task.lastWorkerId = targetVictimId;
    task.attempt += 1;
    this.stolenCount++;

    const newLease: TaskLease = {
      taskId: task.taskId,
      jobId: task.jobId,
      roomId: task.roomId,
      workerId: stealerWorkerId,
      attempt: task.attempt,
      leasedAt: now,
      expiresAt: now + duration,
      leaseDurationMs: duration,
      maxExpiresAt: now + maxDuration,
    };
    this.activeLeases.set(task.taskId, newLease);

    return { task, victimWorkerId: targetVictimId };
  }

  /**
   * Renew all active leases for a worker (e.g. called on worker.heartbeat).
   * Heartbeats extend lease duration, but cannot exceed maxExpiresAt without actual progress.
   */
  renewWorkerLeases(workerId: string, now = Date.now()): number {
    let renewed = 0;
    for (const lease of this.activeLeases.values()) {
      if (lease.workerId === workerId) {
        const target = now + lease.leaseDurationMs;
        lease.expiresAt = Math.min(target, lease.maxExpiresAt);
        renewed++;
      }
    }
    return renewed;
  }

  /**
   * Renew lease for a specific task.
   * If hasProgress is true, resets the progress window and extends maxExpiresAt.
   */
  renewTaskLease(taskId: string, hasProgress = false, now = Date.now()): boolean {
    const lease = this.activeLeases.get(taskId);
    if (!lease) return false;
    if (hasProgress) {
      lease.lastProgressAt = now;
      lease.maxExpiresAt = now + lease.leaseDurationMs * 3;
    }
    const target = now + lease.leaseDurationMs;
    lease.expiresAt = Math.min(target, lease.maxExpiresAt);
    return true;
  }

  /**
   * Check for expired task leases and return stranded tasks to the pending queue for stealing.
   */
  checkExpiredLeases(now = Date.now()): LeasedTaskEvent[] {
    const expired: LeasedTaskEvent[] = [];
    for (const [taskId, lease] of this.activeLeases.entries()) {
      if (now > lease.expiresAt) {
        this.activeLeases.delete(taskId);
        const task = this.tasks.get(taskId);
        if (task && task.status === "leased") {
          task.status = "pending";
          task.lastWorkerId = lease.workerId;
          this.stolenCount++;
          expired.push({
            task,
            previousWorkerId: lease.workerId,
            reason: "lease_expired",
          });
        }
      }
    }
    return expired;
  }

  /**
   * Revoke all leases for a worker (e.g. on disconnect/unresponsiveness).
   * Tasks are immediately returned to pending queue for stealing by remaining workers.
   */
  revokeWorkerLeases(workerId: string, reason: "worker_lost" | "yielded" = "worker_lost"): LeasedTaskEvent[] {
    const revoked: LeasedTaskEvent[] = [];
    for (const [taskId, lease] of this.activeLeases.entries()) {
      if (lease.workerId === workerId) {
        this.activeLeases.delete(taskId);
        const task = this.tasks.get(taskId);
        if (task && task.status === "leased") {
          task.status = "pending";
          task.lastWorkerId = workerId;
          this.stolenCount++;
          revoked.push({
            task,
            previousWorkerId: workerId,
            reason,
          });
        }
      }
    }
    return revoked;
  }

  /**
   * Voluntarily yield a task lease back to the queue (e.g. worker overloaded).
   */
  yieldTask(taskId: string, workerId: string): boolean {
    const lease = this.activeLeases.get(taskId);
    if (!lease || lease.workerId !== workerId) return false;
    this.activeLeases.delete(taskId);
    const task = this.tasks.get(taskId);
    if (task && task.status === "leased") {
      task.status = "pending";
      task.lastWorkerId = workerId;
      this.stolenCount++;
      return true;
    }
    return false;
  }

  /**
   * Mark a task as completed and release its lease.
   */
  completeTask(taskId: string, workerId?: string): boolean {
    this.activeLeases.delete(taskId);
    const task = this.tasks.get(taskId);
    if (task) {
      task.status = "completed";
      const wid = workerId ?? "unknown";
      this.workerCompletions[wid] = (this.workerCompletions[wid] ?? 0) + 1;
      return true;
    }
    return false;
  }

  /**
   * Handle task failure. Returns whether the task can be retried.
   */
  failTask(taskId: string, retryable: boolean, workerId?: string): { canRetry: boolean; attempt: number } {
    const lease = this.activeLeases.get(taskId);
    this.activeLeases.delete(taskId);
    const task = this.tasks.get(taskId);
    if (!task) return { canRetry: false, attempt: 0 };

    task.lastWorkerId = workerId ?? lease?.workerId ?? task.lastWorkerId;

    if (retryable && task.attempt < task.maxAttempts) {
      task.status = "pending";
      this.stolenCount++;
      return { canRetry: true, attempt: task.attempt };
    } else {
      task.status = "failed";
      return { canRetry: false, attempt: task.attempt };
    }
  }

  /**
   * Cancel all tasks for a job.
   */
  cancelJobTasks(jobId: string): string[] {
    const cancelledTaskIds: string[] = [];
    for (const [taskId, lease] of this.activeLeases.entries()) {
      if (lease.jobId === jobId) {
        this.activeLeases.delete(taskId);
      }
    }
    for (const task of this.tasks.values()) {
      if (task.jobId === jobId) {
        task.status = "failed";
        cancelledTaskIds.push(task.taskId);
      }
    }
    return cancelledTaskIds;
  }

  getLease(taskId: string): TaskLease | undefined {
    return this.activeLeases.get(taskId);
  }

  listActiveLeases(jobId?: string): TaskLease[] {
    const all = Array.from(this.activeLeases.values());
    return jobId ? all.filter((l) => l.jobId === jobId) : all;
  }

  getStats(jobId?: string): WorkStealingStats {
    let queuedCount = 0;
    let leasedCount = 0;
    let completedCount = 0;
    let failedCount = 0;

    for (const t of this.tasks.values()) {
      if (jobId && t.jobId !== jobId) continue;
      if (t.status === "pending") queuedCount++;
      else if (t.status === "leased") leasedCount++;
      else if (t.status === "completed") completedCount++;
      else if (t.status === "failed") failedCount++;
    }

    return {
      queuedCount,
      leasedCount,
      completedCount,
      failedCount,
      stolenCount: this.stolenCount,
      workerCompletions: { ...this.workerCompletions },
    };
  }

  clear(): void {
    this.tasks.clear();
    this.activeLeases.clear();
    this.stolenCount = 0;
    for (const k of Object.keys(this.workerCompletions)) {
      delete this.workerCompletions[k];
    }
  }
}
