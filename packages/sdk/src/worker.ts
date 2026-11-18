import type { WorkerCapabilities, WorkerStatus } from "@sharedots/protocol";

export interface WorkerInfo {
  workerId: string;
  roomId: string;
  capabilities: WorkerCapabilities;
  status: WorkerStatus;
  lastHeartbeatAt: number;
  registeredAt: number;
  activeTaskIds: string[];
  completedTasks: number;
  failedTasks: number;
}

export function summarizeWorkers(workers: WorkerInfo[]) {
  const online = workers.filter((w) => w.status !== "offline");
  return {
    total: workers.length,
    online: online.length,
    totalCpuCores: online.reduce((s, w) => s + w.capabilities.cpu.cores, 0),
    totalMemoryBytes: online.reduce((s, w) => s + w.capabilities.memory.total, 0),
    availableMemoryBytes: online.reduce((s, w) => s + w.capabilities.memory.available, 0),
    totalGpus: online.reduce((s, w) => s + w.capabilities.gpus.length, 0),
  };
}
