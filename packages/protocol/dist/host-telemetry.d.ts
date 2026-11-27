import type { GpuAdapterTelemetry, GpuInfo, SystemTelemetry } from "./types.js";
export interface HostTelemetrySnapshot {
    hostname: string;
    platform: string;
    collectedAt: number;
    systemTelemetry: SystemTelemetry;
}
export interface NvidiaSmiRow {
    name: string;
    utilizationPct?: number;
    vramUsedMb?: number;
    vramTotalMb?: number;
    temperatureC?: number;
}
/** Classifies a GPU adapter name into dedicated, integrated, or virtual. */
export declare function classifyGpuKind(name: string): "integrated" | "dedicated" | "virtual";
/** Parses `nvidia-smi --query-gpu=name,utilization.gpu,memory.used,memory.total,temperature.gpu` CSV lines. */
export declare function parseNvidiaSmiOutput(lines: string[]): NvidiaSmiRow[];
/** Converts SystemTelemetry GPU adapters into scheduler-compatible GpuInfo entries. */
export declare function gpuAdaptersToWorkerGpus(adapters: GpuAdapterTelemetry[] | undefined): GpuInfo[];
/** Samples real cross-platform CPU utilization percentage using `os.cpus()` tick deltas. */
export declare function sampleCpuUtilizationPct(): number;
/**
 * Stale-while-revalidate host telemetry collector shared across the web control plane
 * and Node.js worker daemons so GPU, Wi-Fi, Disk, and Task Manager charts populate remotely.
 */
export declare function getHostTelemetrySnapshot(): Promise<HostTelemetrySnapshot>;
//# sourceMappingURL=host-telemetry.d.ts.map