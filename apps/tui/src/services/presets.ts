import type { JobSpecInput, TaskSpec } from "@sharedots/protocol";

export interface PresetConfig {
  id: "matrix_mult" | "monte_carlo" | "wasm_wasi" | "custom_python";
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
];

export function buildMatrixMultJobSpec(options: {
  matrixSize?: number;
  partitions?: number;
  cpuPerTask?: number;
  memoryPerTask?: string;
}): JobSpecInput {
  const size = options.matrixSize || 1000;
  const partitions = options.partitions || 4;
  const rowsPerPartition = Math.floor(size / partitions);

  const tasks: TaskSpec[] = [];
  for (let i = 0; i < partitions; i++) {
    const rowStart = i * rowsPerPartition;
    const rowEnd = i === partitions - 1 ? size : (i + 1) * rowsPerPartition;
    tasks.push({
      index: i,
      name: `matmul-rows-${rowStart}-${rowEnd}`,
      entrypoint: "matrix_block.py",
      args: ["--row-start", String(rowStart), "--row-end", String(rowEnd), "--size", String(size)],
      env: { MKL_NUM_THREADS: "1", OPENBLAS_NUM_THREADS: "1" },
      inputs: [],
      outputFilename: `C_block_${i}.npy`,
      metadata: { rowStart, rowEnd, rows: rowEnd - rowStart, matrixSize: size },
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
      cpu: options.cpuPerTask || 1,
      memory: options.memoryPerTask || "512MB",
      gpu: "optional",
    },
    timeoutSec: 300,
    retry: { maxAttempts: 3 },
    priority: 70,
    tasks,
    aggregation: {
      type: "concat-npy-rows",
      outputFilename: "C_result.npy",
    },
  };
}

export function buildMonteCarloJobSpec(options: {
  totalTrials?: number;
  partitions?: number;
  cpuPerTask?: number;
}): JobSpecInput {
  const totalTrials = options.totalTrials || 10000;
  const partitions = options.partitions || 4;
  const trialsPerTask = Math.floor(totalTrials / partitions);

  const tasks: TaskSpec[] = [];
  for (let i = 0; i < partitions; i++) {
    const taskTrials = i === partitions - 1 ? totalTrials - i * trialsPerTask : trialsPerTask;
    tasks.push({
      index: i,
      name: `monte-carlo-trial-batch-${i + 1}`,
      entrypoint: "monte_carlo.py",
      args: ["--trials", String(taskTrials), "--seed", String(1000 + i * 42)],
      env: {},
      inputs: [],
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
    resources: {
      cpu: options.cpuPerTask || 1,
      memory: "256MB",
      gpu: "none",
    },
    timeoutSec: 180,
    retry: { maxAttempts: 2 },
    priority: 50,
    tasks,
    aggregation: {
      type: "collect-json",
      outputFilename: "simulation_summary.json",
    },
  };
}

export function buildWasmJobSpec(options: {
  fuelLimit?: number;
  partitions?: number;
}): JobSpecInput {
  const partitions = options.partitions || 2;
  const fuel = options.fuelLimit || 1_000_000;

  const tasks: TaskSpec[] = [];
  for (let i = 0; i < partitions; i++) {
    tasks.push({
      index: i,
      name: `wasm-task-${i + 1}`,
      entrypoint: "compute.wasm",
      args: ["--fuel", String(fuel), "--partition", String(i)],
      env: {},
      inputs: [],
      outputFilename: `wasm_out_${i}.bin`,
      metadata: { fuel, partition: i },
    });
  }

  return {
    specVersion: 1,
    name: `wasm-sandboxed-compute-${partitions}-nodes`,
    runtime: "wasm",
    execution: {
      strategy: "task-parallel",
      workers: "auto",
      partitions,
    },
    resources: {
      cpu: 1,
      memory: "256MB",
      gpu: "none",
    },
    timeoutSec: 120,
    retry: { maxAttempts: 2 },
    priority: 40,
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
  const partitions = options.partitions || 2;
  const tasks: TaskSpec[] = [];
  for (let i = 0; i < partitions; i++) {
    tasks.push({
      index: i,
      name: `python-task-${i + 1}`,
      entrypoint: options.scriptPath,
      args: [...(options.args || []), "--partition", String(i)],
      env: {},
      inputs: [],
      outputFilename: `task_${i}_output.json`,
      metadata: { partition: i },
    });
  }

  return {
    specVersion: 1,
    name: options.name || "custom-python-job",
    runtime: "python",
    execution: {
      strategy: "task-parallel",
      workers: "auto",
      partitions,
    },
    resources: {
      cpu: options.cpu || 1,
      memory: options.memory || "512MB",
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
