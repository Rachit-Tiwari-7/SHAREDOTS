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
  } else if (spec.aggregation?.type === "fedavg-json") {
    const shards: Array<Record<string, unknown>> = [];
    for (const out of outputs) {
      const buf = artifacts.getBuffer(out.artifactId);
      if (buf) {
        shards.push(JSON.parse(buf.toString("utf8")) as Record<string, unknown>);
      }
    }
    const mergedModel = mergeFedAvgShards(shards);
    aggregatedArtifact = artifacts.put({
      roomId: job.roomId,
      jobId: job.jobId,
      filename: spec.aggregation.outputFilename ?? "merged_model.json",
      data: Buffer.from(JSON.stringify(mergedModel, null, 2), "utf8"),
    });
    aggregationInfo = {
      type: "fedavg-json",
      shardsMerged: shards.length,
      totalSamples: mergedModel.totalSamples,
      meanValAccuracy: mergedModel.meanValAccuracy,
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

function addWeightedTensor(target: unknown, source: unknown, weight: number): unknown {
  if (typeof source === "number") {
    const base = typeof target === "number" ? target : 0;
    return base + source * weight;
  }
  if (Array.isArray(source)) {
    const prev = Array.isArray(target) ? target : [];
    return source.map((item, idx) => addWeightedTensor(prev[idx], item, weight));
  }
  return source;
}

/**
 * Aggregates data-parallel ML shard outputs via sample-weighted FedAvg parameter averaging.
 */
export function mergeFedAvgShards(shards: Array<Record<string, unknown>>): Record<string, unknown> {
  if (shards.length === 0) {
    return { strategy: "fedavg", shards: [], totalSamples: 0, weights: {}, meanValAccuracy: 0 };
  }

  const weightsSum = shards.map((s) => Math.max(1, Number(s.samples ?? 1)));
  const totalSamples = weightsSum.reduce((a, b) => a + b, 0);

  let mergedWeights: Record<string, unknown> = {};
  let weightedTrainLoss = 0;
  let weightedValLoss = 0;
  let weightedValAcc = 0;
  let modelSchema: unknown = null;
  const backends: string[] = [];

  for (let i = 0; i < shards.length; i++) {
    const shard = shards[i]!;
    const frac = weightsSum[i]! / totalSamples;
    weightedTrainLoss += Number(shard.train_loss ?? shard.trainLoss ?? 0) * frac;
    weightedValLoss += Number(shard.val_loss ?? shard.valLoss ?? 0) * frac;
    weightedValAcc += Number(shard.val_accuracy ?? shard.valAccuracy ?? 0) * frac;
    if (typeof shard.backend === "string") backends.push(shard.backend);
    if (!modelSchema && shard.model_schema) modelSchema = shard.model_schema;

    const shardWeights = shard.weights as Record<string, unknown> | undefined;
    if (shardWeights && typeof shardWeights === "object") {
      const next: Record<string, unknown> = { ...mergedWeights };
      for (const [k, v] of Object.entries(shardWeights)) {
        next[k] = addWeightedTensor(next[k], v, frac);
      }
      mergedWeights = next;
    }
  }

  return {
    strategy: "fedavg-mesh",
    shardsMerged: shards.length,
    totalSamples,
    meanTrainLoss: Number(weightedTrainLoss.toFixed(6)),
    meanValLoss: Number(weightedValLoss.toFixed(6)),
    meanValAccuracy: Number(weightedValAcc.toFixed(6)),
    backends: Array.from(new Set(backends)),
    modelSchema,
    weights: mergedWeights,
    shardSummaries: shards.map((s, idx) => ({
      shard: s.partition ?? s.shard ?? idx,
      backend: s.backend ?? "unknown",
      samples: s.samples ?? 0,
      valAccuracy: s.val_accuracy ?? s.valAccuracy ?? null,
      valLoss: s.val_loss ?? s.valLoss ?? null,
    })),
  };
}
