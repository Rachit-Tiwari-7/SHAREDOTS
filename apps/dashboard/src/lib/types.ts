import type { WorkerCapabilities } from "@sharedots/protocol";

export interface OverviewData {
  roomsCount: number;
  workersTotal: number;
  workersOnline: number;
  totalCpuCores: number;
  totalMemoryBytes: number;
  availableMemoryBytes: number;
  totalGpus: number;
  reservedCpu: number;
  reservedMemoryBytes: number;
  jobs: {
    total: number;
    active: number;
    completed: number;
    failed: number;
    cancelled: number;
  };
  ts: number;
}

export interface RoomSummary {
  roomId: string;
  name: string;
  createdAt: number;
  workerCount: number;
  onlineWorkerCount: number;
  totalCpuCores: number;
  availableMemoryBytes: number;
  totalGpus: number;
}

export interface LiveWorker {
  workerId: string;
  roomId: string;
  status: "online" | "busy" | "offline";
  capabilities: WorkerCapabilities;
  lastHeartbeatAt: number;
  registeredAt: number;
  activeTaskIds: string[];
  completedTasks: number;
  failedTasks: number;
  ip?: string;
  heartbeatJitterMs?: number;
  capacity?: {
    maxCpu: number;
    reservedCpu: number;
    freeCpu: number;
    maxMemoryBytes: number;
    reservedMemoryBytes: number;
    freeMemoryBytes: number;
  };
}

export interface LiveJob {
  jobId: string;
  roomId: string;
  name: string;
  runtime: string;
  strategy: string;
  status: string;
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
    durationMs: number | null;
    computeMs: number | null;
    downloadMs: number | null;
    uploadMs: number | null;
    errorCode: string | null;
    errorMessage: string | null;
  }>;
  result: Record<string, unknown> | null;
}

export interface LiveJobLog {
  id: number;
  jobId: string;
  taskId: string;
  workerId: string;
  stream: string;
  line: string;
  ts: number;
}

export interface BenchmarkReport {
  file: string;
  timestamp: string;
  workload: string;
  matrixSize: number;
  partitions: number;
  workerCount: number;
  singleMachineMs: number;
  distributedWallClockMs: number;
  transferOverheadMs: number;
  computeTotalMs: number;
  speedup: number;
  parallelEfficiency: number;
  verifiedAccurate: boolean;
  perWorker: Record<
    string,
    { tasks: number; totalDurationMs: number; computeMs: number; transferMs: number }
  >;
  notes?: string;
}
