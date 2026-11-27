import { z } from "zod";
import { WorkerStatusEnumSchema } from "./common.js";
export const GpuInfoSchema = z.object({
    vendor: z.string().min(1),
    model: z.string().min(1),
    memoryTotal: z.number().nonnegative(),
    memoryAvailable: z.number().nonnegative(),
    utilization: z.number().min(0).max(100).optional(),
    supportedBackends: z.array(z.string()),
});
export const WorkerLimitsSchema = z.object({
    cpuLimitPercent: z.number().min(1).max(100).optional(),
    memoryLimitBytes: z.number().int().positive().optional(),
    gpuEnabled: z.boolean().default(false),
});
export const HostProcessInfoSchema = z.object({
    pid: z.number().int().nonnegative(),
    name: z.string().min(1),
    cpuPct: z.number().min(0).optional(),
    memoryMb: z.number().nonnegative().optional(),
    role: z.string().optional(),
});
export const HostServiceInfoSchema = z.object({
    name: z.string().min(1),
    status: z.enum(["running", "ready", "stopped"]),
    detail: z.string().optional(),
});
export const GpuAdapterTelemetrySchema = z.object({
    name: z.string().min(1),
    kind: z.enum(["integrated", "dedicated", "virtual"]),
    utilizationPct: z.number().min(0).max(100).optional(),
    vramUsedMb: z.number().nonnegative().optional(),
    vramTotalMb: z.number().nonnegative().optional(),
    sharedUsedMb: z.number().nonnegative().optional(),
    temperatureC: z.number().optional(),
    driverVersion: z.string().optional(),
});
export const NetworkTelemetrySchema = z.object({
    adapterName: z.string().optional(),
    connectionType: z.enum(["wifi", "ethernet", "other"]).optional(),
    ssid: z.string().optional(),
    radioType: z.string().optional(),
    signalPct: z.number().min(0).max(100).optional(),
    linkSpeedMbps: z.number().nonnegative().optional(),
    rxKbps: z.number().nonnegative().optional(),
    txKbps: z.number().nonnegative().optional(),
    totalRxBytes: z.number().nonnegative().optional(),
    totalTxBytes: z.number().nonnegative().optional(),
});
export const DiskTelemetrySchema = z.object({
    activePct: z.number().min(0).max(100).optional(),
    readKbps: z.number().nonnegative().optional(),
    writeKbps: z.number().nonnegative().optional(),
});
export const TaskManagerDetailsSchema = z.object({
    cpuClockMhz: z.number().nonnegative().optional(),
    cpuMaxClockMhz: z.number().nonnegative().optional(),
    processCount: z.number().int().nonnegative().optional(),
    threadCount: z.number().int().nonnegative().optional(),
    handleCount: z.number().int().nonnegative().optional(),
    committedBytes: z.number().nonnegative().optional(),
    commitLimitBytes: z.number().nonnegative().optional(),
});
export const SystemTelemetrySchema = z.object({
    uptimeSec: z.number().nonnegative().optional(),
    loadAvg: z.array(z.number()).optional(),
    processes: z.array(HostProcessInfoSchema).optional(),
    services: z.array(HostServiceInfoSchema).optional(),
    gpuAdapters: z.array(GpuAdapterTelemetrySchema).optional(),
    network: NetworkTelemetrySchema.optional(),
    disk: DiskTelemetrySchema.optional(),
    taskManager: TaskManagerDetailsSchema.optional(),
});
export const WorkerCapabilitiesSchema = z.object({
    workerId: z.string().min(1),
    hostname: z.string().min(1),
    operatingSystem: z.string().min(1),
    architecture: z.string().min(1),
    cpu: z.object({
        model: z.string().min(1),
        cores: z.number().int().positive(),
        utilization: z.number().min(0).max(100),
    }),
    memory: z.object({
        total: z.number().int().positive(),
        available: z.number().int().nonnegative(),
        utilization: z.number().min(0).max(100),
    }),
    gpus: z.array(GpuInfoSchema),
    supportedRuntimes: z.array(z.string()),
    status: WorkerStatusEnumSchema,
    limits: WorkerLimitsSchema.optional(),
    systemTelemetry: SystemTelemetrySchema.optional(),
});
export const WorkerRegisterPayloadSchema = z.object({
    roomId: z.string().min(1),
    capabilities: WorkerCapabilitiesSchema,
    daemonVersion: z.string().default("0.1.0"),
});
export const WorkerHeartbeatPayloadSchema = z.object({
    workerId: z.string().min(1),
    roomId: z.string().min(1),
    status: WorkerStatusEnumSchema,
    cpuUtilization: z.number().min(0).max(100),
    memoryAvailable: z.number().int().nonnegative(),
    memoryUtilization: z.number().min(0).max(100),
    gpuUtilizations: z.array(z.number().min(0).max(100)).default([]),
    activeTaskIds: z.array(z.string()).default([]),
    systemTelemetry: SystemTelemetrySchema.optional(),
});
export const WorkerStatusPayloadSchema = z.object({
    workerId: z.string().min(1),
    roomId: z.string().min(1),
    status: WorkerStatusEnumSchema,
    reason: z.string().optional(),
});
//# sourceMappingURL=worker.js.map