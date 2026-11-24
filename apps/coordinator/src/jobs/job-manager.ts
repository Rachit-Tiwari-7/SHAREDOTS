import { randomUUID } from "node:crypto";
import { EventEmitter } from "node:events";
import {
  JobSpecSchema,
  NotImplementedError,
  SUPPORTED_RUNTIMES,
  SUPPORTED_STRATEGIES,
  SharedotsProtocolError,
  createEnvelope,
  parseMemoryBytes,
  signTaskManifest,
  type ArtifactRef,
  type JobLogPayload,
  type JobSpec,
  type MessageEnvelope,
  type TaskCompletedPayload,
  type TaskFailedPayload,
  type TaskManifest,
  type TaskProgressPayload,
  type TaskSpec,
  type TaskStartedPayload,
} from "@sharedots/protocol";
import type { ArtifactStore } from "../artifacts/artifact-store.js";
import type { RoomManager } from "../rooms/room-manager.js";
import type { ResourceScheduler, SchedulableTask } from "../scheduler/scheduler.js";
import { WorkStealingQueue } from "../scheduler/work-stealing-queue.js";
import type { CoordinatorDatabase, JobRow, TaskRow } from "../storage/sqlite.js";
import type { RegisteredWorker, WorkerRegistry } from "../workers/worker-registry.js";
import { concatNpyRows } from "./npy.js";

export type SendToWorkerFn = (workerId: string, envelope: MessageEnvelope) => boolean;

export interface JobEvent {
  type:
    | "job.accepted"
    | "job.progress"
    | "job.log"
    | "job.completed"
    | "job.failed"
    | "job.cancelled"
    | "task.assigned"
    | "task.started"
    | "task.completed"
    | "task.failed"
    | "task.reassigned";
  jobId: string;
  roomId: string;
  data: Record<string, unknown>;
}

export interface JobDetail {
  jobId: string;
  roomId: string;
  name: string;
  runtime: string;
  strategy: string;
  status: string;
  spec: JobSpec;
  result: Record<string, unknown> | null;
  errorCode: string | null;
  errorMessage: string | null;
  createdAt: number;
  startedAt: number | null;
  completedAt: number | null;
  progress: {
    totalTasks: number;
    completedTasks: number;
    failedTasks: number;
    runningTasks: number;
    percent: number;
  };
  tasks: Array<{
    taskId: string;
    taskIndex: number;
    status: string;
    workerId: string | null;
    attempt: number;
    maxAttempts: number;
    durationMs: number | null;
    downloadMs: number | null;
    computeMs: number | null;
    uploadMs: number | null;
    output: ArtifactRef | null;
    errorCode: string | null;
    errorMessage: string | null;
  }>;
}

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
        const mergedInputs = [
          ...spec.sharedArtifacts.filter((sa) => !existingIds.has(sa.artifactId)),
          ...t.inputs,
        ];
        tasksToCreate.push({
          ...t,
          index: t.index ?? i,
          inputs: mergedInputs,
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

    const jobRow: JobRow = {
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
    };
    this.db.insertJob(jobRow);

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
    const room = this.rooms.getRoom(roomId);
    if (!room) return 0;

    const onlineWorkers = this.workers.listOnline(roomId);
    if (onlineWorkers.length === 0) return 0;

    const jobs = this.db
      .listJobs(roomId)
      .filter((j) => j.status === "queued" || j.status === "running");

    // Sort active jobs by priority desc, createdAt asc
    const jobSpecMap = new Map<string, JobSpec>();
    for (const j of jobs) {
      jobSpecMap.set(j.jobId, JSON.parse(j.specJson) as JobSpec);
    }
    jobs.sort((a, b) => {
      const pa = jobSpecMap.get(a.jobId)?.priority ?? 50;
      const pb = jobSpecMap.get(b.jobId)?.priority ?? 50;
      if (pb !== pa) return pb - pa;
      return a.createdAt - b.createdAt;
    });

    let dispatched = 0;

    for (const job of jobs) {
      const spec = jobSpecMap.get(job.jobId)!;
      const isWorkStealing =
        spec.scheduling?.algorithm === "work-stealing" || spec.scheduling?.algorithm === "guided";
      const memoryBytes = Math.max(1024 * 1024, parseMemoryBytes(spec.resources.memory));
      const pendingTasks = this.db
        .listTasksForJob(job.jobId)
        .filter((t) => t.status === "pending");

      if (pendingTasks.length === 0) continue;

      if (isWorkStealing) {
        const leaseTimeoutMs =
          spec.scheduling?.leaseTimeoutSec !== undefined
            ? spec.scheduling.leaseTimeoutSec * 1000
            : this.workStealingQueue.getDefaultLeaseTimeoutMs();

        for (const pt of pendingTasks) {
          if (!this.workStealingQueue.hasTask(pt.taskId)) {
            this.workStealingQueue.enqueueTask({
              taskId: pt.taskId,
              jobId: pt.jobId,
              roomId,
              taskIndex: pt.taskIndex,
              priority: spec.priority,
              spec: JSON.parse(pt.specJson) as TaskSpec,
              status: "pending",
              attempt: pt.attempt,
              maxAttempts: pt.maxAttempts,
              createdAt: pt.createdAt,
            });
          }
        }

        // Prioritize workers that did not just fail or lose a lease on these pending tasks
        const firstPending = pendingTasks[0];
        const queuedFirst = firstPending ? this.workStealingQueue.getTask(firstPending.taskId) : undefined;
        const avoidWorkerId = queuedFirst?.lastWorkerId ?? (firstPending?.errorCode ? firstPending.workerId : undefined);

        const candidateWorkers =
          avoidWorkerId && onlineWorkers.length > 1
            ? [
                ...onlineWorkers.filter((w) => w.workerId !== avoidWorkerId),
                ...onlineWorkers.filter((w) => w.workerId === avoidWorkerId),
              ]
            : onlineWorkers;

        for (const worker of candidateWorkers) {
          if (!worker.capabilities.supportedRuntimes.includes(spec.runtime)) continue;

          // In work-stealing mode, do not push extra chunks onto a worker that already has in-flight work.
          // Workers pull additional chunks dynamically when their execution pipeline finishes work.
          const inFlight = this.workStealingQueue
            .listActiveLeases(job.jobId)
            .filter((l) => l.workerId === worker.workerId);
          if (inFlight.length > 0) continue;

          const cap = this.scheduler.computeCapacity(worker);
          if (cap.freeCpu + 1e-6 < spec.resources.cpu) continue;
          if (cap.freeMemoryBytes < memoryBytes) continue;
          if (spec.resources.gpu === "required" && cap.freeGpus < 1) continue;

          const maxByCpu = Math.max(1, Math.floor(cap.freeCpu / Math.max(1, spec.resources.cpu)));

          const claimed = this.workStealingQueue.claimTasksForWorker(worker.workerId, roomId, {
            jobId: job.jobId,
            workerCapacity: maxByCpu,
            activeWorkersCount: onlineWorkers.length,
            leaseTimeoutMs,
            gssFactor: spec.scheduling?.factor,
            minChunkSize: spec.scheduling?.minChunkSize,
            maxChunkSize: spec.scheduling?.maxChunkSize,
          });

          for (const task of claimed) {
            const schedTask: SchedulableTask = {
              taskId: task.taskId,
              runtime: spec.runtime,
              priority: spec.priority,
              resources: {
                cpu: spec.resources.cpu,
                memoryBytes,
                gpu: spec.resources.gpu,
                gpuBackend: spec.resources.gpuBackend,
                gpuMemoryBytes: spec.resources.gpuMemoryBytes,
              },
            };

            this.scheduler.reserve(schedTask, worker.workerId);
            const manifest: TaskManifest = {
              jobId: job.jobId,
              taskId: task.taskId,
              roomId,
              attempt: task.attempt,
              runtime: spec.runtime,
              entrypoint: task.spec.entrypoint,
              args: task.spec.args ?? [],
              env: task.spec.env ?? {},
              inputs: task.spec.inputs ?? [],
              outputFilename: task.spec.outputFilename ?? "output.bin",
              timeoutSec: spec.timeoutSec,
              resources: {
                cpu: spec.resources.cpu,
                memoryBytes,
                gpu: spec.resources.gpu,
              },
              metadata: task.spec.metadata,
            };

            const signature = signTaskManifest(room.secret, manifest);
            const envelope = createEnvelope("task.assign", "coordinator", {
              manifest,
              signature,
            });

            const sent = this.sendToWorker(worker.workerId, envelope);
            if (!sent) {
              this.workStealingQueue.revokeWorkerLeases(worker.workerId);
              this.scheduler.release(task.taskId);
              this.workers.markOffline(worker.workerId, "websocket send failed during task.assign");
              break;
            }

            this.db.updateTask(task.taskId, {
              status: "assigned",
              workerId: worker.workerId,
              attempt: task.attempt,
              errorCode: null,
              errorMessage: null,
            });

            if (job.status === "queued") {
              this.db.updateJob(job.jobId, {
                status: "running",
                startedAt: job.startedAt ?? Date.now(),
              });
              job.status = "running";
            }

            dispatched++;
            this.emitEvent({
              type: "task.assigned",
              jobId: job.jobId,
              roomId,
              data: {
                taskId: task.taskId,
                workerId: worker.workerId,
                attempt: task.attempt,
              },
            });
          }
        }
      } else {
        for (const task of pendingTasks) {
          const schedTask: SchedulableTask = {
            taskId: task.taskId,
            runtime: spec.runtime,
            priority: spec.priority,
            resources: {
              cpu: spec.resources.cpu,
              memoryBytes,
              gpu: spec.resources.gpu,
              gpuBackend: spec.resources.gpuBackend,
              gpuMemoryBytes: spec.resources.gpuMemoryBytes,
            },
          };

          const queued = this.workStealingQueue.getTask(task.taskId);
          const lastWorkerId = queued?.lastWorkerId ?? (task.errorCode === "YIELDED" ? task.workerId : undefined);
          const candidateWorkers =
            lastWorkerId && onlineWorkers.length > 1
              ? onlineWorkers.filter((w) => w.workerId !== lastWorkerId)
              : onlineWorkers;

          const chosen =
            this.scheduler.select(schedTask, candidateWorkers) ??
            this.scheduler.select(schedTask, onlineWorkers);
          if (!chosen) {
            continue;
          }

          this.scheduler.reserve(schedTask, chosen.workerId);
          const nextAttempt = task.attempt + 1;
          const taskSpec = JSON.parse(task.specJson) as TaskSpec;

          const manifest: TaskManifest = {
            jobId: job.jobId,
            taskId: task.taskId,
            roomId,
            attempt: nextAttempt,
            runtime: spec.runtime,
            entrypoint: taskSpec.entrypoint,
            args: taskSpec.args ?? [],
            env: taskSpec.env ?? {},
            inputs: taskSpec.inputs ?? [],
            outputFilename: taskSpec.outputFilename ?? "output.bin",
            timeoutSec: spec.timeoutSec,
            resources: {
              cpu: spec.resources.cpu,
              memoryBytes,
              gpu: spec.resources.gpu,
            },
            metadata: taskSpec.metadata,
          };

          const signature = signTaskManifest(room.secret, manifest);
          const envelope = createEnvelope("task.assign", "coordinator", {
            manifest,
            signature,
          });

          const sent = this.sendToWorker(chosen.workerId, envelope);
          if (!sent) {
            this.workStealingQueue.revokeWorkerLeases(chosen.workerId);
            this.scheduler.release(task.taskId);
            this.workers.markOffline(chosen.workerId, "websocket send failed during task.assign");
            continue;
          }

          const leaseTimeoutMs =
            spec.scheduling?.leaseTimeoutSec !== undefined
              ? spec.scheduling.leaseTimeoutSec * 1000
              : this.workStealingQueue.getDefaultLeaseTimeoutMs();
          if (!this.workStealingQueue.hasTask(task.taskId)) {
            this.workStealingQueue.enqueueTask({
              taskId: task.taskId,
              jobId: job.jobId,
              roomId,
              taskIndex: task.taskIndex,
              priority: spec.priority,
              spec: taskSpec,
              status: "pending",
              attempt: task.attempt,
              maxAttempts: task.maxAttempts,
              createdAt: task.createdAt,
            });
          }
          this.workStealingQueue.recordLease(task.taskId, chosen.workerId, leaseTimeoutMs, nextAttempt);

          this.db.updateTask(task.taskId, {
            status: "assigned",
            workerId: chosen.workerId,
            attempt: nextAttempt,
            errorCode: null,
            errorMessage: null,
          });

          if (job.status === "queued") {
            this.db.updateJob(job.jobId, {
              status: "running",
              startedAt: job.startedAt ?? Date.now(),
            });
            job.status = "running";
          }

          dispatched++;
          this.emitEvent({
            type: "task.assigned",
            jobId: job.jobId,
            roomId,
            data: {
              taskId: task.taskId,
              workerId: chosen.workerId,
              attempt: nextAttempt,
            },
          });
        }
      }
    }

    return dispatched;
  }

  pullTasks(
    workerId: string,
    roomId: string,
    options?: { maxTasks?: number; batchSize?: number },
  ): number {
    const room = this.rooms.getRoom(roomId);
    if (!room) return 0;
    const worker = this.workers.get(workerId);
    if (!worker || worker.status === "offline") return 0;

    const onlineWorkers = this.workers.listOnline(roomId);
    const activeJobs = this.db
      .listJobs(roomId)
      .filter((j) => j.status === "queued" || j.status === "running");

    if (activeJobs.length === 0) return 0;

    const jobSpecMap = new Map<string, JobSpec>();
    for (const j of activeJobs) {
      jobSpecMap.set(j.jobId, JSON.parse(j.specJson) as JobSpec);
    }
    activeJobs.sort((a, b) => {
      const pa = jobSpecMap.get(a.jobId)?.priority ?? 50;
      const pb = jobSpecMap.get(b.jobId)?.priority ?? 50;
      if (pb !== pa) return pb - pa;
      return a.createdAt - b.createdAt;
    });

    let dispatched = 0;

    for (const job of activeJobs) {
      const spec = jobSpecMap.get(job.jobId)!;
      const memoryBytes = Math.max(1024 * 1024, parseMemoryBytes(spec.resources.memory));
      const cap = this.scheduler.computeCapacity(worker);

      if (!worker.capabilities.supportedRuntimes.includes(spec.runtime)) continue;
      if (cap.freeCpu + 1e-6 < spec.resources.cpu) continue;
      if (cap.freeMemoryBytes < memoryBytes) continue;
      if (spec.resources.gpu === "required" && cap.freeGpus < 1) continue;

      const maxByCpu = Math.max(1, Math.floor(cap.freeCpu / Math.max(1, spec.resources.cpu)));
      const requestedTasks = options?.batchSize ?? options?.maxTasks ?? maxByCpu;
      const effectiveCapacity = Math.min(maxByCpu, requestedTasks);

      const dbPending = this.db.listTasksForJob(job.jobId).filter((t) => t.status === "pending");
      for (const pt of dbPending) {
        if (!this.workStealingQueue.hasTask(pt.taskId)) {
          this.workStealingQueue.enqueueTask({
            taskId: pt.taskId,
            jobId: pt.jobId,
            roomId,
            taskIndex: pt.taskIndex,
            priority: spec.priority,
            spec: JSON.parse(pt.specJson) as TaskSpec,
            status: "pending",
            attempt: pt.attempt,
            maxAttempts: pt.maxAttempts,
            createdAt: pt.createdAt,
          });
        }
      }

      const claimed = this.workStealingQueue.claimTasksForWorker(workerId, roomId, {
        jobId: job.jobId,
        workerCapacity: effectiveCapacity,
        activeWorkersCount: onlineWorkers.length,
        leaseTimeoutMs:
          spec.scheduling?.leaseTimeoutSec !== undefined
            ? spec.scheduling.leaseTimeoutSec * 1000
            : this.workStealingQueue.getDefaultLeaseTimeoutMs(),
        gssFactor: spec.scheduling?.factor,
        minChunkSize: spec.scheduling?.minChunkSize,
        maxChunkSize: spec.scheduling?.maxChunkSize,
      });

      for (const task of claimed) {
        const schedTask: SchedulableTask = {
          taskId: task.taskId,
          runtime: spec.runtime,
          priority: spec.priority,
          resources: {
            cpu: spec.resources.cpu,
            memoryBytes,
            gpu: spec.resources.gpu,
            gpuBackend: spec.resources.gpuBackend,
            gpuMemoryBytes: spec.resources.gpuMemoryBytes,
          },
        };

        this.scheduler.reserve(schedTask, workerId);
        const manifest: TaskManifest = {
          jobId: job.jobId,
          taskId: task.taskId,
          roomId,
          attempt: task.attempt,
          runtime: spec.runtime,
          entrypoint: task.spec.entrypoint,
          args: task.spec.args ?? [],
          env: task.spec.env ?? {},
          inputs: task.spec.inputs ?? [],
          outputFilename: task.spec.outputFilename ?? "output.bin",
          timeoutSec: spec.timeoutSec,
          resources: {
            cpu: spec.resources.cpu,
            memoryBytes,
            gpu: spec.resources.gpu,
          },
          metadata: task.spec.metadata,
        };

        const signature = signTaskManifest(room.secret, manifest);
        const envelope = createEnvelope("task.assign", "coordinator", {
          manifest,
          signature,
        });

        const sent = this.sendToWorker(workerId, envelope);
        if (!sent) {
          this.workStealingQueue.revokeWorkerLeases(workerId);
          this.scheduler.release(task.taskId);
          this.workers.markOffline(workerId, "websocket send failed during task.pull task.assign");
          return dispatched;
        }

        this.db.updateTask(task.taskId, {
          status: "assigned",
          workerId,
          attempt: task.attempt,
          errorCode: null,
          errorMessage: null,
        });

        if (job.status === "queued") {
          this.db.updateJob(job.jobId, {
            status: "running",
            startedAt: job.startedAt ?? Date.now(),
          });
          job.status = "running";
        }

        dispatched++;
        this.emitEvent({
          type: "task.assigned",
          jobId: job.jobId,
          roomId,
          data: {
            taskId: task.taskId,
            workerId,
            attempt: task.attempt,
          },
        });
      }

      if (dispatched > 0) break;
    }

    return dispatched;
  }

  yieldTask(workerId: string, roomId: string, taskId: string, reason?: string): boolean {
    const ok = this.workStealingQueue.yieldTask(taskId, workerId);
    if (!ok) return false;
    this.scheduler.release(taskId);
    this.db.updateTask(taskId, {
      status: "pending",
      workerId: null,
      errorCode: "YIELDED",
      errorMessage: reason ?? "Worker voluntarily yielded task",
    });
    const task = this.db.getTask(taskId);
    if (task) {
      this.emitEvent({
        type: "task.reassigned",
        jobId: task.jobId,
        roomId,
        data: {
          taskId,
          lostWorkerId: workerId,
          reason: reason ?? "yielded",
        },
      });
    }
    this.schedulePendingTasks(roomId);
    return true;
  }

  renewWorkerLeases(workerId: string): number {
    return this.workStealingQueue.renewWorkerLeases(workerId);
  }

  renewTaskLease(taskId: string, hasProgress = false): boolean {
    return this.workStealingQueue.renewTaskLease(taskId, hasProgress);
  }

  checkExpiredLeases(): number {
    const expired = this.workStealingQueue.checkExpiredLeases();
    for (const { task, previousWorkerId } of expired) {
      this.scheduler.release(task.taskId);
      if (task.attempt < task.maxAttempts) {
        this.db.updateTask(task.taskId, {
          status: "pending",
          workerId: null,
          errorCode: "TIMEOUT",
          errorMessage: `Task lease expired on worker ${previousWorkerId} after timeout`,
        });
        this.emitEvent({
          type: "task.reassigned",
          jobId: task.jobId,
          roomId: task.roomId,
          data: {
            taskId: task.taskId,
            lostWorkerId: previousWorkerId,
            reason: "lease_expired",
          },
        });
      } else {
        this.db.updateTask(task.taskId, {
          status: "failed",
          errorCode: "TIMEOUT",
          errorMessage: `Task lease expired and max retries (${task.maxAttempts}) exhausted`,
        });
        const job = this.db.getJob(task.jobId);
        if (job) {
          this.failJob(job, "TIMEOUT", `Task ${task.taskId} lease expired and retries exhausted`);
        }
      }
    }

    if (expired.length > 0) {
      const roomIds = new Set(expired.map((e) => e.task.roomId));
      for (const rid of roomIds) {
        this.schedulePendingTasks(rid);
      }
    }

    return expired.length;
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
    // Ignore stale completions from previous attempts or already finished tasks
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
    this.workStealingQueue.revokeWorkerLeases(worker.workerId, "worker_lost");
    const released = this.scheduler.releaseForWorker(worker.workerId);
    const activeJobs = this.db
      .listJobs(worker.roomId)
      .filter((j) => j.status === "running" || j.status === "queued");

    for (const job of activeJobs) {
      const tasks = this.db.listTasksForJob(job.jobId);
      for (const task of tasks) {
        if (
          task.workerId === worker.workerId &&
          (task.status === "assigned" || task.status === "running")
        ) {
          this.workers.recordTaskOutcome(worker.workerId, false);
          this.scheduler.release(task.taskId);

          if (task.attempt < task.maxAttempts) {
            this.db.insertJobLog({
              jobId: job.jobId,
              taskId: task.taskId,
              workerId: "coordinator",
              stream: "system",
              line: `Worker ${worker.workerId} lost (${reason}). Releasing reservation and reassigning task ${task.taskId} (attempt ${task.attempt}/${task.maxAttempts}).`,
              ts: Date.now(),
            });
            this.db.updateTask(task.taskId, {
              status: "pending",
              workerId: null,
              errorCode: "WORKER_NOT_FOUND",
              errorMessage: `Worker lost: ${reason}`,
            });
            this.emitEvent({
              type: "task.reassigned",
              jobId: job.jobId,
              roomId: job.roomId,
              data: {
                taskId: task.taskId,
                lostWorkerId: worker.workerId,
                reason,
              },
            });
          } else {
            this.db.updateTask(task.taskId, {
              status: "failed",
              errorCode: "WORKER_NOT_FOUND",
              errorMessage: `Worker ${worker.workerId} lost and max attempts (${task.maxAttempts}) exhausted`,
              completedAt: Date.now(),
            });
            this.failJob(
              job,
              "WORKER_NOT_FOUND",
              `Task ${task.taskId} exhausted retries after worker ${worker.workerId} loss`,
            );
          }
        }
      }
    }

    if (released.length > 0 || activeJobs.length > 0) {
      this.schedulePendingTasks(worker.roomId);
    }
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
          const cancelEnv = createEnvelope("job.cancel", "coordinator", {
            jobId,
            taskId: task.taskId,
            reason,
          });
          this.sendToWorker(task.workerId, cancelEnv);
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
    const spec = JSON.parse(job.specJson) as JobSpec;
    const completedAt = Date.now();
    const durationMs = completedAt - (job.startedAt ?? job.createdAt);

    const sortedTasks = [...tasks].sort((a, b) => a.taskIndex - b.taskIndex);
    const outputs: ArtifactRef[] = [];
    for (const t of sortedTasks) {
      if (t.outputJson) {
        outputs.push(JSON.parse(t.outputJson) as ArtifactRef);
      }
    }

    let aggregatedArtifact: ArtifactRef | null = null;
    let aggregationInfo: Record<string, unknown> | undefined;

    try {
      if (spec.aggregation?.type === "concat-npy-rows") {
        const buffers: Buffer[] = [];
        for (const out of outputs) {
          const buf = this.artifacts.getBuffer(out.artifactId);
          if (!buf) {
            throw new Error(`Missing output artifact ${out.artifactId} for aggregation`);
          }
          buffers.push(buf);
        }
        const combined = concatNpyRows(buffers);
        aggregatedArtifact = this.artifacts.put({
          roomId: job.roomId,
          jobId: job.jobId,
          filename: spec.aggregation.outputFilename ?? "result.npy",
          data: combined.buffer,
        });
        aggregationInfo = {
          type: "concat-npy-rows",
          shape: combined.shape,
          descr: combined.descr,
          blocksAggregated: buffers.length,
        };
      } else if (spec.aggregation?.type === "collect-json") {
        const items: unknown[] = [];
        for (const out of outputs) {
          const buf = this.artifacts.getBuffer(out.artifactId);
          if (buf) {
            items.push(JSON.parse(buf.toString("utf8")));
          }
        }
        aggregatedArtifact = this.artifacts.put({
          roomId: job.roomId,
          jobId: job.jobId,
          filename: spec.aggregation.outputFilename ?? "result.json",
          data: Buffer.from(JSON.stringify(items, null, 2), "utf8"),
        });
        aggregationInfo = {
          type: "collect-json",
          itemsAggregated: items.length,
        };
      } else if (outputs.length === 1) {
        aggregatedArtifact = outputs[0]!;
      }
    } catch (err) {
      this.failJob(
        job,
        "EXECUTION_FAILED",
        `Result aggregation failed: ${err instanceof Error ? err.message : String(err)}`,
      );
      return;
    }

    const totalDownloadMs = sortedTasks.reduce((acc, t) => acc + (t.downloadMs ?? 0), 0);
    const totalComputeMs = sortedTasks.reduce((acc, t) => acc + (t.computeMs ?? 0), 0);
    const totalUploadMs = sortedTasks.reduce((acc, t) => acc + (t.uploadMs ?? 0), 0);

    const perWorkerStats: Record<
      string,
      { tasks: number; totalDurationMs: number; computeMs: number; transferMs: number }
    > = {};
    for (const t of sortedTasks) {
      const wid = t.workerId ?? "unknown";
      const entry = perWorkerStats[wid] ?? {
        tasks: 0,
        totalDurationMs: 0,
        computeMs: 0,
        transferMs: 0,
      };
      entry.tasks += 1;
      entry.totalDurationMs += t.durationMs ?? 0;
      entry.computeMs += t.computeMs ?? 0;
      entry.transferMs += (t.downloadMs ?? 0) + (t.uploadMs ?? 0);
      perWorkerStats[wid] = entry;
    }

    const result = {
      jobId: job.jobId,
      status: "completed",
      durationMs,
      resultArtifact: aggregatedArtifact,
      resultArtifactId: aggregatedArtifact?.artifactId ?? null,
      outputs,
      aggregation: aggregationInfo ?? null,
      metrics: {
        wallClockMs: durationMs,
        totalDownloadMs,
        totalComputeMs,
        totalUploadMs,
        transferOverheadMs: totalDownloadMs + totalUploadMs,
        workerCount: Object.keys(perWorkerStats).length,
        perWorker: perWorkerStats,
      },
    };

    this.db.updateJob(job.jobId, {
      status: "completed",
      resultJson: JSON.stringify(result),
      completedAt,
    });

    this.db.audit(job.roomId, "coordinator", "job.completed", {
      jobId: job.jobId,
      durationMs,
      workers: Object.keys(perWorkerStats),
    });

    this.emitEvent({
      type: "job.completed",
      jobId: job.jobId,
      roomId: job.roomId,
      data: result,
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
