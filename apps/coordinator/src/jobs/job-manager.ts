import { randomUUID } from "node:crypto";
import { EventEmitter } from "node:events";
import {
  JobSpecSchema,
  NotImplementedError,
  SUPPORTED_RUNTIMES,
  SUPPORTED_STRATEGIES,
  SharedotsProtocolError,
  createEnvelope,
  type ArtifactRef,
  type JobLogPayload,
  type JobSpec,
  type TaskCompletedPayload,
  type TaskFailedPayload,
  type TaskProgressPayload,
  type TaskSpec,
  type TaskStartedPayload,
} from "@sharedots/protocol";
import type { ArtifactStore } from "../artifacts/artifact-store.js";
import type { RoomManager } from "../rooms/room-manager.js";
import type { ResourceScheduler } from "../scheduler/scheduler.js";
import { WorkStealingQueue } from "../scheduler/work-stealing-queue.js";
import type { CoordinatorDatabase, JobRow, TaskRow } from "../storage/sqlite.js";
import type { RegisteredWorker, WorkerRegistry } from "../workers/worker-registry.js";
import {
  recoverLostWorkerTasks,
  sweepExpiredLeases,
  yieldWorkerTask,
  type LeaseManagerDeps,
} from "./lease-manager.js";
import { buildAggregatedJobResult } from "./result-aggregator.js";
import {
  pullTasksForWorker,
  schedulePendingTasks as runSchedulePendingTasks,
  type DispatcherDeps,
} from "./task-dispatcher.js";
import type { JobDetail, JobEvent, SendToWorkerFn } from "./types.js";

export type { JobDetail, JobEvent, SendToWorkerFn } from "./types.js";

export class JobManager extends EventEmitter {
  private sendToWorker: SendToWorkerFn = () => false;
  readonly workStealingQueue: WorkStealingQueue;

  constructor(
    private readonly db: CoordinatorDatabase,
    private readonly rooms: RoomManager,
    private readonly workers: WorkerRegistry,
    private readonly scheduler: ResourceScheduler,
    private readonly artifacts: ArtifactStore,
    workStealingQueue?: WorkStealingQueue,
  ) {
    super();
    this.workStealingQueue = workStealingQueue ?? new WorkStealingQueue();
  }

  setSendToWorker(fn: SendToWorkerFn): void {
    this.sendToWorker = fn;
  }

  private get dispatcherDeps(): DispatcherDeps {
    return {
      db: this.db,
      rooms: this.rooms,
      workers: this.workers,
      scheduler: this.scheduler,
      workStealingQueue: this.workStealingQueue,
      sendToWorker: () => this.sendToWorker,
      emitEvent: (e) => this.emitEvent(e),
    };
  }

  private get leaseDeps(): LeaseManagerDeps {
    return {
      db: this.db,
      workers: this.workers,
      scheduler: this.scheduler,
      workStealingQueue: this.workStealingQueue,
      emitEvent: (e) => this.emitEvent(e),
      failJob: (job, code, message) => this.failJob(job, code, message),
      schedulePendingTasks: (roomId) => this.schedulePendingTasks(roomId),
    };
  }

  submitJob(roomId: string, rawSpec: unknown): JobDetail {
    const room = this.rooms.getRoom(roomId);
    if (!room) {
      throw new SharedotsProtocolError("ROOM_NOT_FOUND", `Room '${roomId}' not found`);
    }

    const parsed = JobSpecSchema.safeParse(rawSpec);
    if (!parsed.success) {
      throw new SharedotsProtocolError("INVALID_MESSAGE", "Invalid job specification", {
        issues: parsed.error.issues,
      });
    }
    const spec = parsed.data;

    if (!(SUPPORTED_RUNTIMES as readonly string[]).includes(spec.runtime)) {
      throw new NotImplementedError(`runtime '${spec.runtime}'`, {
        runtime: spec.runtime,
        supportedRuntimes: [...SUPPORTED_RUNTIMES],
      });
    }
    if (!(SUPPORTED_STRATEGIES as readonly string[]).includes(spec.execution.strategy)) {
      throw new NotImplementedError(`execution strategy '${spec.execution.strategy}'`, {
        strategy: spec.execution.strategy,
        supportedStrategies: [...SUPPORTED_STRATEGIES],
      });
    }

    const tasksToCreate: TaskSpec[] = [];
    if (spec.tasks && spec.tasks.length > 0) {
      for (let i = 0; i < spec.tasks.length; i++) {
        const t = spec.tasks[i]!;
        const existingIds = new Set(t.inputs.map((a) => a.artifactId));
        tasksToCreate.push({
          ...t,
          index: t.index ?? i,
          inputs: [
            ...spec.sharedArtifacts.filter((sa) => !existingIds.has(sa.artifactId)),
            ...t.inputs,
          ],
        });
      }
    } else if (spec.entrypoint) {
      tasksToCreate.push({
        index: 0,
        name: spec.name,
        entrypoint: spec.entrypoint,
        args: spec.args ?? [],
        env: {},
        inputs: [...spec.sharedArtifacts],
        outputFilename: "output.bin",
      });
    } else {
      throw new SharedotsProtocolError(
        "INVALID_MESSAGE",
        "Job specification must include either 'tasks' or 'entrypoint'",
      );
    }

    const now = Date.now();
    const jobId = `job-${randomUUID().slice(0, 10)}`;

    this.db.insertJob({
      jobId,
      roomId,
      name: spec.name,
      runtime: spec.runtime,
      strategy: spec.execution.strategy,
      status: "queued",
      specJson: JSON.stringify(spec),
      resultJson: null,
      errorCode: null,
      errorMessage: null,
      createdAt: now,
      startedAt: null,
      completedAt: null,
    });

    for (const tSpec of tasksToCreate) {
      const taskId = tSpec.taskId ?? `task-${jobId.slice(4)}-${tSpec.index}`;
      this.db.insertTask({
        taskId,
        jobId,
        roomId,
        taskIndex: tSpec.index,
        status: "pending",
        workerId: null,
        attempt: 0,
        maxAttempts: spec.retry.maxAttempts,
        specJson: JSON.stringify(tSpec),
        outputJson: null,
        durationMs: null,
        downloadMs: null,
        computeMs: null,
        uploadMs: null,
        errorCode: null,
        errorMessage: null,
        createdAt: now,
        startedAt: null,
        completedAt: null,
      });

      this.workStealingQueue.enqueueTask({
        taskId,
        jobId,
        roomId,
        taskIndex: tSpec.index,
        priority: spec.priority,
        spec: tSpec,
        status: "pending",
        attempt: 0,
        maxAttempts: spec.retry.maxAttempts,
        createdAt: now,
      });
    }

    this.db.audit(roomId, "coordinator", "job.submit", {
      jobId,
      name: spec.name,
      runtime: spec.runtime,
      strategy: spec.execution.strategy,
      taskCount: tasksToCreate.length,
    });

    this.emitEvent({
      type: "job.accepted",
      jobId,
      roomId,
      data: { taskCount: tasksToCreate.length, status: "queued" },
    });

    this.schedulePendingTasks(roomId);
    return this.getJobDetail(jobId)!;
  }

  schedulePendingTasks(roomId: string): number {
    return runSchedulePendingTasks(this.dispatcherDeps, roomId);
  }

  pullTasks(
    workerId: string,
    roomId: string,
    options?: { maxTasks?: number; batchSize?: number },
  ): number {
    return pullTasksForWorker(this.dispatcherDeps, workerId, roomId, options);
  }

  yieldTask(workerId: string, roomId: string, taskId: string, reason?: string): boolean {
    return yieldWorkerTask(this.leaseDeps, workerId, roomId, taskId, reason);
  }

  renewWorkerLeases(workerId: string): number {
    return this.workStealingQueue.renewWorkerLeases(workerId);
  }

  renewTaskLease(taskId: string, hasProgress = false): boolean {
    return this.workStealingQueue.renewTaskLease(taskId, hasProgress);
  }

  checkExpiredLeases(): number {
    return sweepExpiredLeases(this.leaseDeps);
  }

  handleTaskStarted(payload: TaskStartedPayload): void {
    const task = this.db.getTask(payload.taskId);
    if (!task || task.attempt !== payload.attempt || task.status === "cancelled") return;
    this.db.updateTask(task.taskId, {
      status: "running",
      startedAt: payload.startedAt,
    });
    this.emitEvent({
      type: "task.started",
      jobId: payload.jobId,
      roomId: task.roomId,
      data: {
        taskId: payload.taskId,
        workerId: payload.workerId,
        attempt: payload.attempt,
      },
    });
  }

  handleTaskProgress(payload: TaskProgressPayload): void {
    const task = this.db.getTask(payload.taskId);
    if (!task) return;
    this.emitEvent({
      type: "job.progress",
      jobId: payload.jobId,
      roomId: task.roomId,
      data: {
        taskId: payload.taskId,
        workerId: payload.workerId,
        percent: payload.percent,
        message: payload.message,
      },
    });
  }

  handleJobLog(payload: JobLogPayload): void {
    const job = this.db.getJob(payload.jobId);
    if (!job) return;
    this.db.insertJobLog({
      jobId: payload.jobId,
      taskId: payload.taskId,
      workerId: payload.workerId,
      stream: payload.stream,
      line: payload.line,
      ts: payload.ts,
    });
    this.emitEvent({
      type: "job.log",
      jobId: payload.jobId,
      roomId: job.roomId,
      data: { ...payload },
    });
  }

  handleTaskCompleted(payload: TaskCompletedPayload): void {
    const task = this.db.getTask(payload.taskId);
    if (!task) return;
    if (task.attempt !== payload.attempt || task.status === "completed" || task.status === "cancelled") {
      return;
    }

    this.workStealingQueue.completeTask(payload.taskId, payload.workerId);
    this.scheduler.release(task.taskId);
    this.workers.recordTaskOutcome(payload.workerId, true);

    this.db.updateTask(task.taskId, {
      status: "completed",
      outputJson: payload.output ? JSON.stringify(payload.output) : null,
      durationMs: payload.durationMs,
      downloadMs: payload.downloadMs,
      computeMs: payload.computeMs,
      uploadMs: payload.uploadMs,
      completedAt: Date.now(),
    });

    const job = this.db.getJob(task.jobId);
    if (!job) return;

    const allTasks = this.db.listTasksForJob(job.jobId);
    const completedCount = allTasks.filter((t) => t.status === "completed").length;
    const percent = Math.round((completedCount / allTasks.length) * 100);

    this.emitEvent({
      type: "task.completed",
      jobId: job.jobId,
      roomId: job.roomId,
      data: {
        taskId: task.taskId,
        workerId: payload.workerId,
        durationMs: payload.durationMs,
        completedTasks: completedCount,
        totalTasks: allTasks.length,
        percent,
      },
    });

    this.emitEvent({
      type: "job.progress",
      jobId: job.jobId,
      roomId: job.roomId,
      data: {
        completedTasks: completedCount,
        totalTasks: allTasks.length,
        percent,
      },
    });

    if (completedCount === allTasks.length && job.status !== "completed" && job.status !== "cancelled") {
      this.finalizeJob(job, allTasks);
    }

    this.schedulePendingTasks(job.roomId);
  }

  handleTaskFailed(payload: TaskFailedPayload): void {
    const task = this.db.getTask(payload.taskId);
    if (!task) return;
    if (task.attempt !== payload.attempt || task.status === "completed" || task.status === "cancelled") {
      return;
    }

    this.workStealingQueue.failTask(payload.taskId, payload.retryable, payload.workerId);
    this.scheduler.release(task.taskId);
    this.workers.recordTaskOutcome(payload.workerId, false);

    const job = this.db.getJob(task.jobId);
    if (!job || job.status === "cancelled" || job.status === "failed") {
      return;
    }

    this.emitEvent({
      type: "task.failed",
      jobId: job.jobId,
      roomId: job.roomId,
      data: {
        taskId: task.taskId,
        workerId: payload.workerId,
        attempt: payload.attempt,
        code: payload.code,
        message: payload.message,
      },
    });

    if (payload.retryable && task.attempt < task.maxAttempts) {
      this.db.insertJobLog({
        jobId: job.jobId,
        taskId: task.taskId,
        workerId: "coordinator",
        stream: "system",
        line: `Task ${task.taskId} failed on ${payload.workerId} (attempt ${task.attempt}/${task.maxAttempts}): ${payload.message}. Re-queueing.`,
        ts: Date.now(),
      });
      this.db.updateTask(task.taskId, {
        status: "pending",
        workerId: null,
        errorCode: payload.code,
        errorMessage: payload.message,
      });
      this.schedulePendingTasks(job.roomId);
    } else {
      this.db.updateTask(task.taskId, {
        status: "failed",
        errorCode: payload.code,
        errorMessage: payload.message,
        completedAt: Date.now(),
      });
      this.failJob(job, payload.code, payload.message);
    }
  }

  handleWorkerLost(worker: RegisteredWorker, reason: string): void {
    recoverLostWorkerTasks(this.leaseDeps, worker, reason);
  }

  cancelJob(jobId: string, reason = "Cancelled by user"): JobDetail | null {
    this.workStealingQueue.cancelJobTasks(jobId);
    const job = this.db.getJob(jobId);
    if (!job) return null;
    if (job.status === "completed" || job.status === "failed" || job.status === "cancelled") {
      return this.getJobDetail(jobId);
    }

    const tasks = this.db.listTasksForJob(jobId);
    for (const task of tasks) {
      if (task.status === "assigned" || task.status === "running") {
        this.scheduler.release(task.taskId);
        if (task.workerId) {
          this.sendToWorker(
            task.workerId,
            createEnvelope("job.cancel", "coordinator", {
              jobId,
              taskId: task.taskId,
              reason,
            }),
          );
        }
      }
      if (task.status !== "completed" && task.status !== "failed") {
        this.db.updateTask(task.taskId, {
          status: "cancelled",
          errorCode: "CANCELLED",
          errorMessage: reason,
          completedAt: Date.now(),
        });
      }
    }

    this.db.updateJob(jobId, {
      status: "cancelled",
      errorCode: "CANCELLED",
      errorMessage: reason,
      completedAt: Date.now(),
    });

    this.emitEvent({
      type: "job.cancelled",
      jobId,
      roomId: job.roomId,
      data: { reason },
    });

    this.schedulePendingTasks(job.roomId);
    return this.getJobDetail(jobId);
  }

  private finalizeJob(job: JobRow, tasks: TaskRow[]): void {
    const completedAt = Date.now();
    let aggregated;
    try {
      aggregated = buildAggregatedJobResult(job, tasks, this.artifacts, completedAt);
    } catch (err) {
      this.failJob(
        job,
        "EXECUTION_FAILED",
        `Result aggregation failed: ${err instanceof Error ? err.message : String(err)}`,
      );
      return;
    }

    const { workerIds, ...resultPayload } = aggregated;

    this.db.updateJob(job.jobId, {
      status: "completed",
      resultJson: JSON.stringify(resultPayload),
      completedAt,
    });

    this.db.audit(job.roomId, "coordinator", "job.completed", {
      jobId: job.jobId,
      durationMs: aggregated.durationMs,
      workers: workerIds,
    });

    this.emitEvent({
      type: "job.completed",
      jobId: job.jobId,
      roomId: job.roomId,
      data: resultPayload,
    });
  }

  private failJob(job: JobRow, code: string, message: string): void {
    const tasks = this.db.listTasksForJob(job.jobId);
    for (const t of tasks) {
      if (t.status === "assigned" || t.status === "running") {
        this.scheduler.release(t.taskId);
        if (t.workerId) {
          this.sendToWorker(
            t.workerId,
            createEnvelope("job.cancel", "coordinator", {
              jobId: job.jobId,
              taskId: t.taskId,
              reason: `Sibling task failed: ${message}`,
            }),
          );
        }
        this.db.updateTask(t.taskId, { status: "cancelled", completedAt: Date.now() });
      } else if (t.status === "pending") {
        this.db.updateTask(t.taskId, { status: "cancelled", completedAt: Date.now() });
      }
    }

    this.db.updateJob(job.jobId, {
      status: "failed",
      errorCode: code,
      errorMessage: message,
      completedAt: Date.now(),
    });

    this.emitEvent({
      type: "job.failed",
      jobId: job.jobId,
      roomId: job.roomId,
      data: { code, message },
    });
  }

  getJobDetail(jobId: string): JobDetail | null {
    const job = this.db.getJob(jobId);
    if (!job) return null;
    const tasks = this.db.listTasksForJob(jobId);
    const completedTasks = tasks.filter((t) => t.status === "completed").length;
    const failedTasks = tasks.filter((t) => t.status === "failed").length;
    const runningTasks = tasks.filter((t) => t.status === "running" || t.status === "assigned").length;
    const percent = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

    return {
      jobId: job.jobId,
      roomId: job.roomId,
      name: job.name,
      runtime: job.runtime,
      strategy: job.strategy,
      status: job.status,
      spec: JSON.parse(job.specJson) as JobSpec,
      result: job.resultJson ? (JSON.parse(job.resultJson) as Record<string, unknown>) : null,
      errorCode: job.errorCode,
      errorMessage: job.errorMessage,
      createdAt: job.createdAt,
      startedAt: job.startedAt,
      completedAt: job.completedAt,
      progress: {
        totalTasks: tasks.length,
        completedTasks,
        failedTasks,
        runningTasks,
        percent,
      },
      tasks: tasks.map((t) => ({
        taskId: t.taskId,
        taskIndex: t.taskIndex,
        status: t.status,
        workerId: t.workerId,
        attempt: t.attempt,
        maxAttempts: t.maxAttempts,
        durationMs: t.durationMs,
        downloadMs: t.downloadMs,
        computeMs: t.computeMs,
        uploadMs: t.uploadMs,
        output: t.outputJson ? (JSON.parse(t.outputJson) as ArtifactRef) : null,
        errorCode: t.errorCode,
        errorMessage: t.errorMessage,
      })),
    };
  }

  listJobs(roomId?: string): JobDetail[] {
    return this.db
      .listJobs(roomId)
      .map((j) => this.getJobDetail(j.jobId)!)
      .filter(Boolean);
  }

  getJobLogs(jobId: string, limit = 500) {
    return this.db.listJobLogs(jobId, limit);
  }

  /** Fetch recent backend logs across all distributed jobs and workers. */
  getRecentLogs(limit = 500) {
    return this.db.listRecentLogs(limit);
  }

  private emitEvent(event: JobEvent): void {
    this.emit("event", event);
  }
}
