import { basename } from "node:path";
import type { ArtifactRef, JobSpecInput, TaskSpec } from "@sharedots/protocol";

export interface PresetConfig {
  id: "matrix_mult" | "monte_carlo" | "wasm_wasi" | "custom_python" | "stress_test" | "ml_train";
  name: string;
  description: string;
  runtime: "python" | "wasm" | "container";
  defaultPartitions: number;
}

export const AVAILABLE_PRESETS: PresetConfig[] = [
  {
    id: "matrix_mult",
    name: "Distributed Matrix Multiplication",
    description: "Multiplies large float32 matrices split into K row blocks across cluster nodes and verifies result",
    runtime: "python",
    defaultPartitions: 4,
  },
  {
    id: "monte_carlo",
    name: "Monte Carlo Parameter Sweep",
    description: "Distributes 10,000+ stochastic simulation trials across available CPU cores with parallel reduction",
    runtime: "python",
    defaultPartitions: 4,
  },
  {
    id: "wasm_wasi",
    name: "Wasmtime WASI Sandboxed Compute",
    description: "Executes sandboxed WebAssembly bytecode with deterministic CPU fuel limits and memory sandboxing",
    runtime: "wasm",
    defaultPartitions: 2,
  },
  {
    id: "custom_python",
    name: "Custom Python Script Workload",
    description: "Executes custom Python script across nodes with custom arguments and data artifacts",
    runtime: "python",
    defaultPartitions: 2,
  },
  {
    id: "stress_test",
    name: "All-Core CPU + GPU Stress Test",
    description: "Saturates all logical CPU cores via multiprocessing and exercises GPU compute (CUDA/MPS/DirectML/OpenCL) when available",
    runtime: "python",
    defaultPartitions: 1,
  },
  {
    id: "ml_train",
    name: "Distributed ML Training (PyTorch / NumPy)",
    description: "Trains neural classifier shards across hyperparameter configs using PyTorch (GPU/CPU) with automatic NumPy fallback",
    runtime: "python",
    defaultPartitions: 4,
  },
];

export function buildScriptJobSpec(options: {
  scriptName: string;
  artifact: ArtifactRef;
  partitions?: number;
  args?: string[];
  cpu?: number;
  memory?: string;
  gpu?: boolean;
  timeout?: number;
  priority?: number;
}): JobSpecInput {
  const partitions = options.partitions && options.partitions > 0 ? options.partitions : 4;
  const dotIdx = options.scriptName.lastIndexOf(".");
  const ext = dotIdx >= 0 ? options.scriptName.slice(dotIdx) : "";
  const scriptBase = basename(options.scriptName, ext);
  const extraArgs = options.args ?? [];

  const tasks: TaskSpec[] = [];
  for (let i = 0; i < partitions; i++) {
    tasks.push({
      index: i,
      name: `${scriptBase}-task-${i + 1}`,
      entrypoint: options.scriptName,
      args: [...extraArgs, "--partition", String(i), "--partitions", String(partitions)],
      env: {},
      inputs: [options.artifact],
      outputFilename: `output_task_${i}.json`,
      metadata: { partition: i, partitions },
    });
  }

  const isWasm = options.scriptName.endsWith(".wasm");

  return {
    specVersion: 1,
    name: `run-${scriptBase}`,
    runtime: isWasm ? "wasm" : "python",
    execution: {
      strategy: "task-parallel",
      workers: "auto",
      partitions,
    },
    resources: {
      cpu: options.cpu ?? 1,
      memory: options.memory ?? "512MB",
      gpu: options.gpu ? "required" : "optional",
    },
    timeoutSec: options.timeout ?? 300,
    retry: { maxAttempts: 2 },
    priority: options.priority ?? 60,
    sharedArtifacts: [options.artifact],
    tasks,
    aggregation: {
      type: "collect-json",
      outputFilename: "aggregated_output.json",
    },
  };
}

export function buildPresetMonteCarloSpec(options: {
  trials?: number;
  totalTrials?: number;
  partitions?: number;
  cpuPerTask?: number;
  artifact?: ArtifactRef;
}): JobSpecInput {
  const totalTrials = options.trials ?? options.totalTrials ?? 20000;
  const partitions = options.partitions ?? 4;
  const trialsPerTask = Math.floor(totalTrials / partitions);

  const tasks: TaskSpec[] = [];
  for (let i = 0; i < partitions; i++) {
    const taskTrials = i === partitions - 1 ? totalTrials - i * trialsPerTask : trialsPerTask;
    tasks.push({
      index: i,
      name: `monte-carlo-batch-${i + 1}`,
      entrypoint: "monte_carlo.py",
      args: [
        "--trials",
        String(taskTrials),
        "--seed",
        String(1000 + i * 42),
        "--partition",
        String(i),
        "--partitions",
        String(partitions),
      ],
      env: {},
      inputs: options.artifact ? [options.artifact] : [],
      outputFilename: `trials_${i}.json`,
      metadata: { trials: taskTrials, batchIndex: i },
    });
  }

  return {
    specVersion: 1,
    name: `monte-carlo-sweep-${totalTrials}-trials`,
    runtime: "python",
    execution: {
      strategy: "task-parallel",
      workers: "auto",
      partitions,
    },
    resources: { cpu: options.cpuPerTask ?? 1, memory: "256MB", gpu: "none" },
    timeoutSec: 180,
    retry: { maxAttempts: 2 },
    priority: 50,
    sharedArtifacts: options.artifact ? [options.artifact] : [],
    tasks,
    aggregation: {
      type: "collect-json",
      outputFilename: "simulation_summary.json",
    },
  };
}

export function buildPresetMatrixMultSpec(options: {
  matrixSize?: number;
  partitions?: number;
  cpuPerTask?: number;
  memoryPerTask?: string;
  artifact?: ArtifactRef;
  aggregationType?: "concat-npy-rows" | "collect-json";
}): JobSpecInput {
  const size = options.matrixSize ?? 1024;
  const partitions = options.partitions ?? 4;
  const rowsPerPartition = Math.floor(size / partitions);
  const aggregationType = options.aggregationType ?? "collect-json";
  const isNpy = aggregationType === "concat-npy-rows";

  const tasks: TaskSpec[] = [];
  for (let i = 0; i < partitions; i++) {
    const rowStart = i * rowsPerPartition;
    const rowEnd = i === partitions - 1 ? size : (i + 1) * rowsPerPartition;
    tasks.push({
      index: i,
      name: isNpy ? `matmul-rows-${rowStart}-${rowEnd}` : `matmul-block-${i + 1}`,
      entrypoint: "matrix_block.py",
      args: [
        "--size",
        String(size),
        "--row-start",
        String(rowStart),
        "--row-end",
        String(rowEnd),
        "--partition",
        String(i),
        "--partitions",
        String(partitions),
      ],
      env: { MKL_NUM_THREADS: "1", OPENBLAS_NUM_THREADS: "1" },
      inputs: options.artifact ? [options.artifact] : [],
      outputFilename: isNpy ? `C_block_${i}.npy` : `block_${i}.json`,
      metadata: { rowStart, rowEnd, size },
    });
  }

  return {
    specVersion: 1,
    name: `distributed-matmul-${size}x${size}`,
    runtime: "python",
    execution: {
      strategy: "task-parallel",
      workers: "auto",
      partitions,
    },
    resources: {
      cpu: options.cpuPerTask ?? 1,
      memory: options.memoryPerTask ?? "512MB",
      gpu: "optional",
    },
    timeoutSec: 300,
    retry: { maxAttempts: 2 },
    priority: 70,
    sharedArtifacts: options.artifact ? [options.artifact] : [],
    tasks,
    aggregation: {
      type: aggregationType,
      outputFilename: isNpy ? "C_result.npy" : "matrix_result.json",
    },
  };
}

export function buildPresetWasmSpec(options: {
  fuelLimit?: number;
  partitions?: number;
  artifact?: ArtifactRef;
}): JobSpecInput {
  const partitions = options.partitions ?? 2;
  const fuel = options.fuelLimit ?? 1_000_000;

  const tasks: TaskSpec[] = [];
  for (let i = 0; i < partitions; i++) {
    tasks.push({
      index: i,
      name: `wasm-task-${i + 1}`,
      entrypoint: "compute.wasm",
      args: ["--fuel", String(fuel), "--partition", String(i), "--partitions", String(partitions)],
      env: {},
      inputs: options.artifact ? [options.artifact] : [],
      outputFilename: `wasm_out_${i}.bin`,
      metadata: { fuel, partition: i },
    });
  }

  return {
    specVersion: 1,
    name: `wasm-sandboxed-compute-${partitions}-tasks`,
    runtime: "wasm",
    execution: {
      strategy: "task-parallel",
      workers: "auto",
      partitions,
    },
    resources: { cpu: 1, memory: "256MB", gpu: "none" },
    timeoutSec: 120,
    retry: { maxAttempts: 2 },
    priority: 40,
    sharedArtifacts: options.artifact ? [options.artifact] : [],
    tasks,
    aggregation: {
      type: "none",
    },
  };
}

export function buildCustomPythonJobSpec(options: {
  name?: string;
  scriptPath: string;
  args?: string[];
  partitions?: number;
  cpu?: number;
  memory?: string;
}): JobSpecInput {
  const partitions = options.partitions ?? 2;
  const tasks: TaskSpec[] = [];
  for (let i = 0; i < partitions; i++) {
    tasks.push({
      index: i,
      name: `python-task-${i + 1}`,
      entrypoint: options.scriptPath,
      args: [...(options.args ?? []), "--partition", String(i)],
      env: {},
      inputs: [],
      outputFilename: `task_${i}_output.json`,
      metadata: { partition: i },
    });
  }

  return {
    specVersion: 1,
    name: options.name ?? "custom-python-job",
    runtime: "python",
    execution: {
      strategy: "task-parallel",
      workers: "auto",
      partitions,
    },
    resources: {
      cpu: options.cpu ?? 1,
      memory: options.memory ?? "512MB",
      gpu: "optional",
    },
    timeoutSec: 300,
    retry: { maxAttempts: 3 },
    priority: 50,
    tasks,
    aggregation: {
      type: "collect-json",
      outputFilename: "aggregated_output.json",
    },
  };
}

export function buildPresetStressTestSpec(options: {
  durationSec?: number;
  partitions?: number;
  cpuPerTask?: number;
  gpu?: boolean;
  artifact?: ArtifactRef;
} = {}): JobSpecInput {
  const durationSec = Math.max(1, options.durationSec ?? 30);
  const partitions = options.partitions && options.partitions > 0 ? options.partitions : 1;

  const tasks: TaskSpec[] = [];
  for (let i = 0; i < partitions; i++) {
    tasks.push({
      index: i,
      name: `stress-test-shard-${i + 1}`,
      entrypoint: "stress_test.py",
      args: [
        "--seconds",
        String(durationSec),
        "--partition",
        String(i),
        "--partitions",
        String(partitions),
      ],
      env: { PYTHONIOENCODING: "utf-8", PYTHONUNBUFFERED: "1" },
      inputs: options.artifact ? [options.artifact] : [],
      outputFilename: `stress_part_${i}.json`,
      metadata: { durationSec, partition: i, partitions },
    });
  }

  return {
    specVersion: 1,
    name: `all-core-stress-${durationSec}s`,
    runtime: "python",
    execution: {
      strategy: "task-parallel",
      workers: "auto",
      partitions,
    },
    resources: {
      cpu: options.cpuPerTask ?? 1,
      memory: "512MB",
      gpu: options.gpu ? "required" : "optional",
    },
    timeoutSec: Math.max(300, durationSec + 60),
    retry: { maxAttempts: 1 },
    priority: 75,
    sharedArtifacts: options.artifact ? [options.artifact] : [],
    tasks,
    aggregation: {
      type: "collect-json",
      outputFilename: "stress_summary.json",
    },
  };
}

export function buildPresetMlTrainSpec(options: {
  epochs?: number;
  samples?: number;
  partitions?: number;
  datasetUrl?: string;
  kaggleDataset?: string;
  cpuPerTask?: number;
  gpu?: boolean;
  artifact?: ArtifactRef;
} = {}): JobSpecInput {
  const epochs = Math.max(1, options.epochs ?? 15);
  const samples = Math.max(200, options.samples ?? 6000);
  const partitions = options.partitions && options.partitions > 0 ? options.partitions : 4;

  const extraArgs: string[] = ["--epochs", String(epochs), "--samples", String(samples)];
  if (options.datasetUrl) extraArgs.push("--dataset-url", options.datasetUrl);
  if (options.kaggleDataset) extraArgs.push("--kaggle-dataset", options.kaggleDataset);

  const tasks: TaskSpec[] = [];
  for (let i = 0; i < partitions; i++) {
    tasks.push({
      index: i,
      name: `ml-train-shard-${i + 1}`,
      entrypoint: "ml_train.py",
      args: [
        ...extraArgs,
        "--partition",
        String(i),
        "--partitions",
        String(partitions),
      ],
      env: { PYTHONIOENCODING: "utf-8", PYTHONUNBUFFERED: "1" },
      inputs: options.artifact ? [options.artifact] : [],
      outputFilename: `ml_part_${i}.json`,
      metadata: { epochs, samples, partition: i, partitions },
    });
  }

  return {
    specVersion: 1,
    name: `ml-hyperparam-sweep-${epochs}ep`,
    runtime: "python",
    execution: {
      strategy: "task-parallel",
      workers: "auto",
      partitions,
    },
    resources: {
      cpu: options.cpuPerTask ?? 1,
      memory: "512MB",
      gpu: options.gpu ? "required" : "optional",
    },
    timeoutSec: 300,
    retry: { maxAttempts: 2 },
    priority: 70,
    sharedArtifacts: options.artifact ? [options.artifact] : [],
    tasks,
    aggregation: {
      type: "collect-json",
      outputFilename: "ml_training_summary.json",
    },
  };
}
