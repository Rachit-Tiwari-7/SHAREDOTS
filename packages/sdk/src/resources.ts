import { parseMemoryBytes, type ResourceRequirements } from "@sharedots/protocol";

export function normalizeResources(input?: Partial<ResourceRequirements>): ResourceRequirements {
  return {
    cpu: input?.cpu ?? 1,
    memory: input?.memory ?? "512MB",
    gpu: input?.gpu ?? "none",
    gpuBackend: input?.gpuBackend,
    gpuMemoryBytes: input?.gpuMemoryBytes,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let value = bytes;
  let unitIdx = -1;
  while (value >= 1024 && unitIdx < units.length - 1) {
    value /= 1024;
    unitIdx++;
  }
  return `${value.toFixed(2)} ${units[unitIdx]}`;
}

export { parseMemoryBytes };
