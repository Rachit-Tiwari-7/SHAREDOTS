import type { LiveJob, LiveWorker, RoomSummary } from "@/lib/types";
import { exampleMesh } from "./exampleMesh";

export type MeshSource = "example" | "live";

interface MeshRecord {
  id: string;
  name: string;
  description: string;
}

export interface MeshPool extends MeshRecord {
  kind: "pool";
  computerIds: string[];
  workloadIds: string[];
}

export interface MeshComputer extends MeshRecord {
  kind: "computer";
  poolId: string;
  cores: number;
  cpuModel: string;
  memoryBytes: number;
  gpuModels: string[];
  platform: string;
  runtimes: string[];
  status: LiveWorker["status"];
  taskIds: string[];
  completedTasks: number;
  failedTasks: number;
}

export interface MeshWorkload extends MeshRecord {
  kind: "workload";
  poolId: string;
  runtime: string;
  strategy: string;
  status: string;
  taskIds: string[];
}

export interface MeshTask extends MeshRecord {
  kind: "task";
  poolId: string;
  workloadId: string;
  computerId: string | null;
  index: number;
  attempt: number;
  status: string;
  durationMs: number | null;
  computeMs: number | null;
  downloadMs: number | null;
  uploadMs: number | null;
  errorCode: string | null;
  errorMessage: string | null;
}

export type MeshEntity = MeshPool | MeshComputer | MeshWorkload | MeshTask;

export interface MeshTopologyData {
  source: MeshSource;
  pools: MeshPool[];
  computers: MeshComputer[];
  workloads: MeshWorkload[];
  tasks: MeshTask[];
  totalCores: number;
}

const meshLabels: Record<string, string> = {
  pool: "Cluster",
  pools: "Clusters",
  wasm: "WebAssembly",
  pytorch: "PyTorch",
  tensorflow: "TensorFlow",
  jax: "JAX",
  gpu: "GPU",
  "task-parallel": "Task parallel",
  "data-parallel": "Data parallel",
  "model-parallel": "Model parallel",
  "pipeline-parallel": "Pipeline parallel",
};

export function formatMeshLabel(value: string): string {
  return Object.hasOwn(meshLabels, value)
    ? meshLabels[value]
    : value.charAt(0).toUpperCase() + value.slice(1);
}

// The coordinator includes a submitted spec on job details. Jobs from earlier
// dashboard snapshots can still be drawn using their task IDs and indices.
type CoordinatorJob = LiveJob & {
  spec?: {
    entrypoint?: string;
    tasks?: Array<{ index: number; name?: string; entrypoint?: string }>;
  };
};

export function buildMeshTopologyData(
  workers: LiveWorker[] = [],
  jobs: CoordinatorJob[] = [],
  rooms: RoomSummary[] = [],
  source: MeshSource = workers.length || jobs.length || rooms.length ? "live" : "example",
): MeshTopologyData {
  if (source === "example") return exampleMesh;

  const poolsById = new Map<string, MeshPool>();
  function getPool(id: string, name = id): MeshPool {
    let pool = poolsById.get(id);
    if (!pool) {
      pool = {
        kind: "pool",
        id,
        name,
        description: "Workers in this room share compute resources for jobs submitted to the room.",
        computerIds: [],
        workloadIds: [],
      };
      poolsById.set(id, pool);
    }
    return pool;
  }
  rooms.forEach((room) => getPool(room.roomId, room.name || room.roomId));

  const computers = workers.map((worker): MeshComputer => {
    const pool = getPool(worker.roomId);
    pool.computerIds.push(worker.workerId);
    const caps = worker.capabilities;
    return {
      kind: "computer",
      id: worker.workerId,
      name: caps.hostname || worker.workerId,
      description: `Registered in ${pool.name} to run tasks assigned by the coordinator.`,
      poolId: pool.id,
      cores: caps.cpu.cores,
      cpuModel: caps.cpu.model,
      memoryBytes: caps.memory.total,
      gpuModels: caps.gpus.map((gpu) => gpu.model),
      platform: [caps.operatingSystem, caps.architecture].filter(Boolean).join(" · "),
      runtimes: caps.supportedRuntimes,
      status: worker.status,
      taskIds: [],
      completedTasks: worker.completedTasks,
      failedTasks: worker.failedTasks,
    };
  });
  const computersById = new Map(computers.map((computer) => [computer.id, computer]));
  const tasks: MeshTask[] = [];
  const workloads = jobs.map((job): MeshWorkload => {
    const pool = getPool(job.roomId);
    pool.workloadIds.push(job.jobId);
    const specByIndex = new Map(job.spec?.tasks?.map((spec) => [spec.index, spec]));
    const taskIds = job.tasks.map((task) => {
      const spec = specByIndex.get(task.taskIndex);
      const entrypoint = spec?.entrypoint ?? job.spec?.entrypoint;
      if (task.workerId) computersById.get(task.workerId)?.taskIds.push(task.taskId);
      tasks.push({
        kind: "task",
        id: task.taskId,
        name: spec?.name || `Partition ${task.taskIndex + 1}`,
        description: entrypoint
          ? `Runs ${entrypoint} for ${job.name}.`
          : `Partition ${task.taskIndex + 1} of ${job.name}.`,
        poolId: pool.id,
        workloadId: job.jobId,
        computerId: task.workerId,
        index: task.taskIndex,
        attempt: task.attempt,
        status: task.status,
        durationMs: task.durationMs,
        computeMs: task.computeMs,
        downloadMs: task.downloadMs,
        uploadMs: task.uploadMs,
        errorCode: task.errorCode,
        errorMessage: task.errorMessage,
      });
      return task.taskId;
    });
    return {
      kind: "workload",
      id: job.jobId,
      name: job.name || job.jobId,
      description: `Submitted to ${pool.name} using the ${formatMeshLabel(job.runtime)} runtime.`,
      poolId: pool.id,
      runtime: job.runtime,
      strategy: job.strategy,
      status: job.status,
      taskIds,
    };
  });
  return {
    source,
    pools: [...poolsById.values()],
    computers,
    workloads,
    tasks,
    totalCores: computers.reduce((sum, computer) => sum + computer.cores, 0),
  };
}
