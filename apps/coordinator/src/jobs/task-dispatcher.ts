import {
  createEnvelope,
  parseMemoryBytes,
  signTaskManifest,
  type JobSpec,
  type TaskManifest,
  type TaskSpec,
} from "@sharedots/protocol";
import type { RoomManager } from "../rooms/room-manager.js";
import type { ResourceScheduler, SchedulableTask } from "../scheduler/scheduler.js";
import type { WorkStealingQueue } from "../scheduler/work-stealing-queue.js";
import type { CoordinatorDatabase, JobRow, TaskRow } from "../storage/sqlite.js";
import type { WorkerRegistry } from "../workers/worker-registry.js";
import type { JobEvent, SendToWorkerFn } from "./types.js";

export interface DispatcherDeps {
  db: CoordinatorDatabase;
  rooms: RoomManager;
  workers: WorkerRegistry;
  scheduler: ResourceScheduler;
  workStealingQueue: WorkStealingQueue;
  sendToWorker: () => SendToWorkerFn;
  emitEvent: (event: JobEvent) => void;
}

function buildSchedTask(taskId: string, spec: JobSpec, memoryBytes: number): SchedulableTask {
  return {
    taskId,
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
}

function enqueuePendingTasksIfMissing(
  queue: WorkStealingQueue,
  pendingTasks: TaskRow[],
  roomId: string,
  priority: number,
): void {
  for (const pt of pendingTasks) {
    if (!queue.hasTask(pt.taskId)) {
      queue.enqueueTask({
        taskId: pt.taskId,
        jobId: pt.jobId,
        roomId,
        taskIndex: pt.taskIndex,
        priority,
        spec: JSON.parse(pt.specJson) as TaskSpec,
        status: "pending",
        attempt: pt.attempt,
        maxAttempts: pt.maxAttempts,
        createdAt: pt.createdAt,
      });
    }
  }
}

function dispatchToWorker(
  deps: DispatcherDeps,
  params: {
    job: JobRow;
    spec: JobSpec;
    roomSecret: string;
    taskId: string;
    taskSpec: TaskSpec;
    attempt: number;
    workerId: string;
    memoryBytes: number;
    wsFailReason: string;
  },
): boolean {
  const { job, spec, roomSecret, taskId, taskSpec, attempt, workerId, memoryBytes } = params;
  const schedTask = buildSchedTask(taskId, spec, memoryBytes);
  deps.scheduler.reserve(schedTask, workerId);

  const manifest: TaskManifest = {
    jobId: job.jobId,
    taskId,
    roomId: job.roomId,
    attempt,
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

  const signature = signTaskManifest(roomSecret, manifest);
  const envelope = createEnvelope("task.assign", "coordinator", { manifest, signature });
  const sent = deps.sendToWorker()(workerId, envelope);

  if (!sent) {
    deps.workStealingQueue.revokeWorkerLeases(workerId);
    deps.scheduler.release(taskId);
    deps.workers.markOffline(workerId, params.wsFailReason);
    return false;
  }

  deps.db.updateTask(taskId, {
    status: "assigned",
    workerId,
    attempt,
    errorCode: null,
    errorMessage: null,
  });

  if (job.status === "queued") {
    deps.db.updateJob(job.jobId, {
      status: "running",
      startedAt: job.startedAt ?? Date.now(),
    });
    job.status = "running";
  }

  deps.emitEvent({
    type: "task.assigned",
    jobId: job.jobId,
    roomId: job.roomId,
    data: { taskId, workerId, attempt },
  });

  return true;
}

function loadSortedActiveJobs(db: CoordinatorDatabase, roomId: string) {
  const jobs = db
    .listJobs(roomId)
    .filter((j) => j.status === "queued" || j.status === "running");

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
  return { jobs, jobSpecMap };
}

export function schedulePendingTasks(deps: DispatcherDeps, roomId: string): number {
  const room = deps.rooms.getRoom(roomId);
  if (!room) return 0;

  const onlineWorkers = deps.workers.listOnline(roomId);
  if (onlineWorkers.length === 0) return 0;

  const { jobs, jobSpecMap } = loadSortedActiveJobs(deps.db, roomId);
  let dispatched = 0;

  for (const job of jobs) {
    const spec = jobSpecMap.get(job.jobId)!;
    const isWorkStealing =
      spec.scheduling?.algorithm === "work-stealing" || spec.scheduling?.algorithm === "guided";
    const memoryBytes = Math.max(1024 * 1024, parseMemoryBytes(spec.resources.memory));
    const pendingTasks = deps.db
      .listTasksForJob(job.jobId)
      .filter((t) => t.status === "pending");

    if (pendingTasks.length === 0) continue;

    const leaseTimeoutMs =
      spec.scheduling?.leaseTimeoutSec !== undefined
        ? spec.scheduling.leaseTimeoutSec * 1000
        : deps.workStealingQueue.getDefaultLeaseTimeoutMs();

    if (isWorkStealing) {
      enqueuePendingTasksIfMissing(deps.workStealingQueue, pendingTasks, roomId, spec.priority);

      const firstPending = pendingTasks[0];
      const queuedFirst = firstPending
        ? deps.workStealingQueue.getTask(firstPending.taskId)
        : undefined;
      const avoidWorkerId =
        queuedFirst?.lastWorkerId ??
        (firstPending?.errorCode ? firstPending.workerId : undefined);

      const candidateWorkers =
        avoidWorkerId && onlineWorkers.length > 1
          ? [
              ...onlineWorkers.filter((w) => w.workerId !== avoidWorkerId),
              ...onlineWorkers.filter((w) => w.workerId === avoidWorkerId),
            ]
          : onlineWorkers;

      for (const worker of candidateWorkers) {
        if (!worker.capabilities.supportedRuntimes.includes(spec.runtime)) continue;

        const inFlight = deps.workStealingQueue
          .listActiveLeases(job.jobId)
          .filter((l) => l.workerId === worker.workerId);
        if (inFlight.length > 0) continue;

        const cap = deps.scheduler.computeCapacity(worker);
        if (cap.freeCpu + 1e-6 < spec.resources.cpu) continue;
        if (cap.freeMemoryBytes < memoryBytes) continue;
        if (spec.resources.gpu === "required" && cap.freeGpus < 1) continue;

        const maxByCpu = Math.max(1, Math.floor(cap.freeCpu / Math.max(1, spec.resources.cpu)));
        const claimed = deps.workStealingQueue.claimTasksForWorker(worker.workerId, roomId, {
          jobId: job.jobId,
          workerCapacity: maxByCpu,
          activeWorkersCount: onlineWorkers.length,
          leaseTimeoutMs,
          gssFactor: spec.scheduling?.factor,
          minChunkSize: spec.scheduling?.minChunkSize,
          maxChunkSize: spec.scheduling?.maxChunkSize,
        });

        for (const task of claimed) {
          const ok = dispatchToWorker(deps, {
            job,
            spec,
            roomSecret: room.secret,
            taskId: task.taskId,
            taskSpec: task.spec,
            attempt: task.attempt,
            workerId: worker.workerId,
            memoryBytes,
            wsFailReason: "websocket send failed during task.assign",
          });
          if (!ok) break;
          dispatched++;
        }
      }
    } else {
      for (const task of pendingTasks) {
        const schedTask = buildSchedTask(task.taskId, spec, memoryBytes);
        const queued = deps.workStealingQueue.getTask(task.taskId);
        const lastWorkerId =
          queued?.lastWorkerId ?? (task.errorCode === "YIELDED" ? task.workerId : undefined);
        const candidateWorkers =
          lastWorkerId && onlineWorkers.length > 1
            ? onlineWorkers.filter((w) => w.workerId !== lastWorkerId)
            : onlineWorkers;

        const chosen =
          deps.scheduler.select(schedTask, candidateWorkers) ??
          deps.scheduler.select(schedTask, onlineWorkers);
        if (!chosen) continue;

        const nextAttempt = task.attempt + 1;
        const taskSpec = JSON.parse(task.specJson) as TaskSpec;

        if (!deps.workStealingQueue.hasTask(task.taskId)) {
          deps.workStealingQueue.enqueueTask({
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

        const ok = dispatchToWorker(deps, {
          job,
          spec,
          roomSecret: room.secret,
          taskId: task.taskId,
          taskSpec,
          attempt: nextAttempt,
          workerId: chosen.workerId,
          memoryBytes,
          wsFailReason: "websocket send failed during task.assign",
        });
        if (!ok) continue;

        deps.workStealingQueue.recordLease(
          task.taskId,
          chosen.workerId,
          leaseTimeoutMs,
          nextAttempt,
        );
        dispatched++;
      }
    }
  }

  return dispatched;
}

export function pullTasksForWorker(
  deps: DispatcherDeps,
  workerId: string,
  roomId: string,
  options?: { maxTasks?: number; batchSize?: number },
): number {
  const room = deps.rooms.getRoom(roomId);
  if (!room) return 0;
  const worker = deps.workers.get(workerId);
  if (!worker || worker.status === "offline") return 0;

  const onlineWorkers = deps.workers.listOnline(roomId);
  const { jobs, jobSpecMap } = loadSortedActiveJobs(deps.db, roomId);
  if (jobs.length === 0) return 0;

  let dispatched = 0;

  for (const job of jobs) {
    const spec = jobSpecMap.get(job.jobId)!;
    const memoryBytes = Math.max(1024 * 1024, parseMemoryBytes(spec.resources.memory));
    const cap = deps.scheduler.computeCapacity(worker);

    if (!worker.capabilities.supportedRuntimes.includes(spec.runtime)) continue;
    if (cap.freeCpu + 1e-6 < spec.resources.cpu) continue;
    if (cap.freeMemoryBytes < memoryBytes) continue;
    if (spec.resources.gpu === "required" && cap.freeGpus < 1) continue;

    const maxByCpu = Math.max(1, Math.floor(cap.freeCpu / Math.max(1, spec.resources.cpu)));
    const requestedTasks = options?.batchSize ?? options?.maxTasks ?? maxByCpu;
    const effectiveCapacity = Math.min(maxByCpu, requestedTasks);

    const dbPending = deps.db.listTasksForJob(job.jobId).filter((t) => t.status === "pending");
    enqueuePendingTasksIfMissing(deps.workStealingQueue, dbPending, roomId, spec.priority);

    const leaseTimeoutMs =
      spec.scheduling?.leaseTimeoutSec !== undefined
        ? spec.scheduling.leaseTimeoutSec * 1000
        : deps.workStealingQueue.getDefaultLeaseTimeoutMs();

    const claimed = deps.workStealingQueue.claimTasksForWorker(workerId, roomId, {
      jobId: job.jobId,
      workerCapacity: effectiveCapacity,
      activeWorkersCount: onlineWorkers.length,
      leaseTimeoutMs,
      gssFactor: spec.scheduling?.factor,
      minChunkSize: spec.scheduling?.minChunkSize,
      maxChunkSize: spec.scheduling?.maxChunkSize,
    });

    for (const task of claimed) {
      const ok = dispatchToWorker(deps, {
        job,
        spec,
        roomSecret: room.secret,
        taskId: task.taskId,
        taskSpec: task.spec,
        attempt: task.attempt,
        workerId,
        memoryBytes,
        wsFailReason: "websocket send failed during task.pull task.assign",
      });
      if (!ok) return dispatched;
      dispatched++;
    }

    if (dispatched > 0) break;
  }

  return dispatched;
}
