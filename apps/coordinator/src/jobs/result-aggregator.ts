import type { ArtifactRef, JobSpec } from "@sharedots/protocol";
import type { ArtifactStore } from "../artifacts/artifact-store.js";
import type { JobRow, TaskRow } from "../storage/sqlite.js";
import { concatNpyRows } from "./npy.js";

export interface AggregatedJobResult {
  jobId: string;
  status: "completed";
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
  workerIds: string[];
}

export function buildAggregatedJobResult(
  job: JobRow,
  tasks: TaskRow[],
  artifacts: ArtifactStore,
  completedAt: number,
): AggregatedJobResult {
  const spec = JSON.parse(job.specJson) as JobSpec;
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

  if (spec.aggregation?.type === "concat-npy-rows") {
    const buffers: Buffer[] = [];
    for (const out of outputs) {
      const buf = artifacts.getBuffer(out.artifactId);
      if (!buf) {
        throw new Error(`Missing output artifact ${out.artifactId} for aggregation`);
      }
      buffers.push(buf);
    }
    const combined = concatNpyRows(buffers);
    aggregatedArtifact = artifacts.put({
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
      const buf = artifacts.getBuffer(out.artifactId);
      if (buf) {
        items.push(JSON.parse(buf.toString("utf8")));
      }
    }
    aggregatedArtifact = artifacts.put({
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

  return {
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
    workerIds: Object.keys(perWorkerStats),
  };
}
