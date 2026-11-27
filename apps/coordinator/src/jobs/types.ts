import type { ArtifactRef, JobSpec, MessageEnvelope } from "@sharedots/protocol";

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
