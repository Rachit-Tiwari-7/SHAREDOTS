import { describe, expect, it } from "vitest";
import { JobSpecSchema } from "@sharedots/protocol";

describe("Job Studio Presets Spec Validation", () => {
  it("validates distributed matrix multiplication job spec", () => {
    const partitions = 4;
    const matrixDim = 2048;
    const shardTasks = Array.from({ length: partitions }, (_, idx) => ({
      index: idx,
      name: `matmul-shard-${idx + 1}`,
      entrypoint: "matrix_worker.py",
      args: ["--dim", String(matrixDim), "--partition", String(idx), "--total-partitions", String(partitions)],
      env: {},
      inputs: [],
      outputFilename: `matrix_part_${idx}.bin`,
    }));

    const spec = {
      specVersion: 1,
      name: `distributed-matmul-${matrixDim}x${matrixDim}`,
      runtime: "python",
      execution: {
        strategy: "task-parallel",
        workers: partitions,
        partitions,
      },
      resources: {
        cpu: 1,
        memory: "512MB",
        gpu: "none",
      },
      entrypoint: "matrix_worker.py",
      args: ["--dim", String(matrixDim), "--partitions", String(partitions)],
      tasks: shardTasks,
      timeoutSec: 300,
    };

    const parsed = JobSpecSchema.safeParse(spec);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.tasks).toHaveLength(4);
      expect(parsed.data.execution.strategy).toBe("task-parallel");
    }
  });

  it("validates monte carlo pi job spec", () => {
    const partitions = 8;
    const samplesCount = 20000000;
    const samplesPerShard = Math.floor(samplesCount / partitions);
    const shardTasks = Array.from({ length: partitions }, (_, idx) => ({
      index: idx,
      name: `pi-shard-${idx + 1}`,
      entrypoint: "monte_carlo_pi.py",
      args: ["--samples", String(samplesPerShard), "--shard", String(idx), "--total-shards", String(partitions)],
      env: {},
      inputs: [],
      outputFilename: `pi_part_${idx}.json`,
    }));

    const spec = {
      specVersion: 1,
      name: `monte-carlo-pi-${partitions}-shards`,
      runtime: "python",
      execution: {
        strategy: "task-parallel",
        workers: partitions,
        partitions,
      },
      resources: {
        cpu: 1,
        memory: "256MB",
        gpu: "none",
      },
      entrypoint: "monte_carlo_pi.py",
      args: ["--samples", String(samplesCount), "--partitions", String(partitions)],
      tasks: shardTasks,
      timeoutSec: 180,
    };

    const parsed = JobSpecSchema.safeParse(spec);
    expect(parsed.success).toBe(true);
  });

  it("validates wasm compute job spec", () => {
    const partitions = 2;
    const shardTasks = Array.from({ length: partitions }, (_, idx) => ({
      index: idx,
      name: `wasm-shard-${idx + 1}`,
      entrypoint: "compute.wasm",
      args: ["run", "--shard", String(idx)],
      env: {},
      inputs: [],
      outputFilename: `wasm_out_${idx}.bin`,
    }));

    const spec = {
      specVersion: 1,
      name: "wasi-sandboxed-compute",
      runtime: "wasm",
      execution: {
        strategy: "task-parallel",
        workers: partitions,
        partitions,
      },
      resources: {
        cpu: 1,
        memory: "128MB",
        gpu: "none",
      },
      entrypoint: "compute.wasm",
      args: ["run"],
      tasks: shardTasks,
      timeoutSec: 120,
    };

    const parsed = JobSpecSchema.safeParse(spec);
    expect(parsed.success).toBe(true);
  });
});
