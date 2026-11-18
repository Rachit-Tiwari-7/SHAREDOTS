import type { ArtifactRef } from "@sharedots/protocol";
import { TypedEventEmitter, type JobEventMap, type JobLogEvent } from "./events.js";

export interface JobStatusSnapshot {
  jobId: string;
  roomId: string;
  name: string;
  runtime: string;
  strategy: string;
  status: string;
  result: JobResultData | null;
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

export interface JobResultData {
  jobId: string;
  status: string;
  durationMs: number;
  resultArtifact: ArtifactRef | null;
  resultArtifactId: string | null;
  outputs: ArtifactRef[];
  aggregation: Record<string, unknown> | null;
  metrics: {
    wallClockMs: number;
    totalDownloadMs: number;
    totalComputeMs: number;
    totalUploadMs: number;
    transferOverheadMs: number;
    workerCount: number;
    perWorker: Record<
      string,
      { tasks: number; totalDurationMs: number; computeMs: number; transferMs: number }
    >;
  };
}

export interface JobHandleTransport {
  getJob(jobId: string): Promise<JobStatusSnapshot>;
  getJobLogs(jobId: string): Promise<JobLogEvent[]>;
  cancelJob(jobId: string, reason?: string): Promise<JobStatusSnapshot>;
  downloadArtifact(artifactId: string): Promise<Buffer>;
}

export class JobHandle extends TypedEventEmitter<JobEventMap> {
  readonly jobId: string;
  readonly roomId: string;

  constructor(
    initial: JobStatusSnapshot,
    private readonly transport: JobHandleTransport,
  ) {
    super();
    this.jobId = initial.jobId;
    this.roomId = initial.roomId;
  }

  /** @internal */
  _dispatchProgress(ev: JobEventMap["progress"][0]): void {
    this.emit("progress", ev);
  }

  /** @internal */
  _dispatchLog(ev: JobLogEvent): void {
    this.emit("log", ev);
  }

  async status(): Promise<JobStatusSnapshot> {
    return this.transport.getJob(this.jobId);
  }

  async logs(): Promise<JobLogEvent[]> {
    return this.transport.getJobLogs(this.jobId);
  }

  async cancel(reason?: string): Promise<JobStatusSnapshot> {
    return this.transport.cancelJob(this.jobId, reason);
  }

  async downloadResult(): Promise<Buffer | null> {
    const res = await this.result();
    if (!res.resultArtifactId) return null;
    return this.transport.downloadArtifact(res.resultArtifactId);
  }

  async result(options?: { pollIntervalMs?: number; timeoutMs?: number }): Promise<JobResultData> {
    const pollMs = options?.pollIntervalMs ?? 250;
    const timeoutMs = options?.timeoutMs ?? 600_000;
    const deadline = Date.now() + timeoutMs;
    let lastPercent = -1;

    while (Date.now() < deadline) {
      const snap = await this.transport.getJob(this.jobId);
      if (snap.progress.percent !== lastPercent) {
        lastPercent = snap.progress.percent;
        this.emit("progress", {
          jobId: this.jobId,
          percent: snap.progress.percent,
          completedTasks: snap.progress.completedTasks,
          totalTasks: snap.progress.totalTasks,
        });
      }

      if (snap.status === "completed" && snap.result) {
        this.emit("completed", snap.result as unknown as Record<string, unknown>);
        return snap.result;
      }
      if (snap.status === "failed" || snap.status === "cancelled") {
        const err = new Error(
          `Job ${this.jobId} ${snap.status}: [${snap.errorCode ?? "UNKNOWN"}] ${snap.errorMessage ?? "no error details"}`,
        );
        this.emit("failed", err);
        throw err;
      }

      await new Promise((r) => setTimeout(r, pollMs));
    }

    throw new Error(`Timed out waiting for job ${this.jobId} after ${timeoutMs}ms`);
  }
}
