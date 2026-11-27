import type { ResourceScheduler } from "../scheduler/scheduler.js";
import type { WorkStealingQueue } from "../scheduler/work-stealing-queue.js";
import type { CoordinatorDatabase, JobRow } from "../storage/sqlite.js";
import type { RegisteredWorker, WorkerRegistry } from "../workers/worker-registry.js";
import type { JobEvent } from "./types.js";

export interface LeaseManagerDeps {
  db: CoordinatorDatabase;
  workers: WorkerRegistry;
  scheduler: ResourceScheduler;
  workStealingQueue: WorkStealingQueue;
  emitEvent: (event: JobEvent) => void;
  failJob: (job: JobRow, code: string, message: string) => void;
  schedulePendingTasks: (roomId: string) => number;
}

export function yieldWorkerTask(
  deps: LeaseManagerDeps,
  workerId: string,
  roomId: string,
  taskId: string,
  reason?: string,
): boolean {
  const ok = deps.workStealingQueue.yieldTask(taskId, workerId);
  if (!ok) return false;
  deps.scheduler.release(taskId);
  deps.db.updateTask(taskId, {
    status: "pending",
    workerId: null,
    errorCode: "YIELDED",
    errorMessage: reason ?? "Worker voluntarily yielded task",
  });
  const task = deps.db.getTask(taskId);
  if (task) {
    deps.emitEvent({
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
  deps.schedulePendingTasks(roomId);
  return true;
}

export function sweepExpiredLeases(deps: LeaseManagerDeps): number {
  const expired = deps.workStealingQueue.checkExpiredLeases();
  for (const { task, previousWorkerId } of expired) {
    deps.scheduler.release(task.taskId);
    if (task.attempt < task.maxAttempts) {
      deps.db.updateTask(task.taskId, {
        status: "pending",
        workerId: null,
        errorCode: "TIMEOUT",
        errorMessage: `Task lease expired on worker ${previousWorkerId} after timeout`,
      });
      deps.emitEvent({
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
      deps.db.updateTask(task.taskId, {
        status: "failed",
        errorCode: "TIMEOUT",
        errorMessage: `Task lease expired and max retries (${task.maxAttempts}) exhausted`,
      });
      const job = deps.db.getJob(task.jobId);
      if (job) {
        deps.failJob(job, "TIMEOUT", `Task ${task.taskId} lease expired and retries exhausted`);
      }
    }
  }

  if (expired.length > 0) {
    const roomIds = new Set(expired.map((e) => e.task.roomId));
    for (const rid of roomIds) {
      deps.schedulePendingTasks(rid);
    }
  }

  return expired.length;
}

export function recoverLostWorkerTasks(
  deps: LeaseManagerDeps,
  worker: RegisteredWorker,
  reason: string,
): void {
  deps.workStealingQueue.revokeWorkerLeases(worker.workerId, "worker_lost");
  const released = deps.scheduler.releaseForWorker(worker.workerId);
  const activeJobs = deps.db
    .listJobs(worker.roomId)
    .filter((j) => j.status === "running" || j.status === "queued");

  for (const job of activeJobs) {
    const tasks = deps.db.listTasksForJob(job.jobId);
    for (const task of tasks) {
      if (
        task.workerId === worker.workerId &&
        (task.status === "assigned" || task.status === "running")
      ) {
        deps.workers.recordTaskOutcome(worker.workerId, false);
        deps.scheduler.release(task.taskId);

        if (task.attempt < task.maxAttempts) {
          deps.db.insertJobLog({
            jobId: job.jobId,
            taskId: task.taskId,
            workerId: "coordinator",
            stream: "system",
            line: `Worker ${worker.workerId} lost (${reason}). Releasing reservation and reassigning task ${task.taskId} (attempt ${task.attempt}/${task.maxAttempts}).`,
            ts: Date.now(),
          });
          deps.db.updateTask(task.taskId, {
            status: "pending",
            workerId: null,
            errorCode: "WORKER_NOT_FOUND",
            errorMessage: `Worker lost: ${reason}`,
          });
          deps.emitEvent({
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
          deps.db.updateTask(task.taskId, {
            status: "failed",
            errorCode: "WORKER_NOT_FOUND",
            errorMessage: `Worker ${worker.workerId} lost and max attempts (${task.maxAttempts}) exhausted`,
            completedAt: Date.now(),
          });
          deps.failJob(
            job,
            "WORKER_NOT_FOUND",
            `Task ${task.taskId} exhausted retries after worker ${worker.workerId} loss`,
          );
        }
      }
    }
  }

  if (released.length > 0 || activeJobs.length > 0) {
    deps.schedulePendingTasks(worker.roomId);
  }
}
