import { z } from "zod";
export const PROTOCOL_VERSION = 1;
export const SUPPORTED_PROTOCOL_VERSIONS = [1];
export const MAX_CONTROL_FRAME_BYTES = 256 * 1024; // 256 KB
export const SUPPORTED_RUNTIMES = ["python", "wasm", "container"];
export const ALL_RUNTIMES = [
    "python",
    "container",
    "wasm",
    "gpu",
    "pytorch",
    "tensorflow",
    "jax",
];
export const SUPPORTED_STRATEGIES = ["task-parallel", "remote"];
export const ALL_STRATEGIES = [
    "task-parallel",
    "remote",
    "data-parallel",
    "model-parallel",
    "pipeline-parallel",
];
export const RuntimeSchema = z.enum(ALL_RUNTIMES);
export const ExecutionStrategySchema = z.enum(ALL_STRATEGIES);
export const GpuRequirementSchema = z.enum(["none", "optional", "required"]);
export const WorkerStatusEnumSchema = z.enum(["online", "busy", "offline"]);
export const MemorySpecSchema = z.union([
    z.number().int().nonnegative(),
    z.string().regex(/^\d+(\.\d+)?\s*(B|KB|MB|GB|TB|KIB|MIB|GIB|TIB)?$/i, "Invalid memory specification"),
]);
export function parseMemoryBytes(spec) {
    if (typeof spec === "number") {
        if (!Number.isFinite(spec) || spec < 0) {
            throw new Error(`Invalid memory byte count: ${spec}`);
        }
        return Math.floor(spec);
    }
    const match = spec.trim().match(/^(\d+(?:\.\d+)?)\s*(B|KB|MB|GB|TB|KIB|MIB|GIB|TIB)?$/i);
    if (!match) {
        throw new Error(`Invalid memory specification: "${spec}"`);
    }
    const value = Number(match[1]);
    const unit = (match[2] ?? "B").toUpperCase();
    const multipliers = {
        B: 1,
        KB: 1024,
        KIB: 1024,
        MB: 1024 ** 2,
        MIB: 1024 ** 2,
        GB: 1024 ** 3,
        GIB: 1024 ** 3,
        TB: 1024 ** 4,
        TIB: 1024 ** 4,
    };
    const multiplier = multipliers[unit];
    if (!multiplier) {
        throw new Error(`Unknown memory unit: ${unit}`);
    }
    return Math.floor(value * multiplier);
}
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
export const ResourceRequirementsSchema = z.object({
    cpu: z.number().positive().default(1),
    memory: MemorySpecSchema.default("512MB"),
    gpu: GpuRequirementSchema.default("none"),
    gpuBackend: z.string().optional(),
    gpuMemoryBytes: z.number().int().positive().optional(),
});
export const ArtifactRefSchema = z.object({
    artifactId: z.string().min(1),
    filename: z.string().min(1),
    sha256: z.string().regex(/^[a-f0-9]{64}$/i),
    sizeBytes: z.number().int().nonnegative(),
    shared: z.boolean().optional(),
});
export const TaskSpecSchema = z.object({
    taskId: z.string().min(1).optional(),
    index: z.number().int().nonnegative(),
    name: z.string().optional(),
    entrypoint: z.string().min(1),
    args: z.array(z.string()).default([]),
    env: z.record(z.string(), z.string()).default({}),
    inputs: z.array(ArtifactRefSchema).default([]),
    outputFilename: z.string().default("output.bin"),
    metadata: z.record(z.string(), z.unknown()).optional(),
});
export const AggregationSpecSchema = z.object({
    type: z.enum(["none", "concat-npy-rows", "collect-json"]).default("none"),
    outputFilename: z.string().optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
});
export const SchedulingPolicySchema = z.object({
    algorithm: z.enum(["guided", "fifo", "priority", "work-stealing"]).default("work-stealing"),
    chunkSize: z.number().int().positive().optional(),
    minChunkSize: z.number().int().positive().default(1),
    maxChunkSize: z.number().int().positive().optional(),
    factor: z.number().positive().default(2),
    leaseTimeoutSec: z.number().int().positive().optional(),
});
export const JobSpecSchema = z.object({
    specVersion: z.literal(1).default(1),
    name: z.string().min(1),
    runtime: RuntimeSchema,
    execution: z.object({
        strategy: ExecutionStrategySchema,
        workers: z.union([z.literal("auto"), z.number().int().positive()]).default("auto"),
        partitions: z.number().int().positive().optional(),
    }),
    scheduling: SchedulingPolicySchema.optional(),
    resources: ResourceRequirementsSchema.default({
        cpu: 1,
        memory: "512MB",
        gpu: "none",
    }),
    timeoutSec: z.number().int().positive().default(600),
    retry: z
        .object({
        maxAttempts: z.number().int().min(1).max(20).default(3),
    })
        .default({ maxAttempts: 3 }),
    priority: z.number().int().min(0).max(100).default(50),
    input: z.string().optional(),
    output: z.string().optional(),
    entrypoint: z.string().optional(),
    args: z.array(z.string()).default([]),
    sharedArtifacts: z.array(ArtifactRefSchema).default([]),
    tasks: z.array(TaskSpecSchema).optional(),
    aggregation: AggregationSpecSchema.optional(),
});
export const ErrorCodeSchema = z.enum([
    "NOT_IMPLEMENTED",
    "UNSUPPORTED_PROTOCOL_VERSION",
    "FRAME_TOO_LARGE",
    "INVALID_MESSAGE",
    "AUTH_FAILED",
    "INVALID_SIGNATURE",
    "ROOM_NOT_FOUND",
    "WORKER_NOT_FOUND",
    "JOB_NOT_FOUND",
    "NO_ELIGIBLE_WORKER",
    "TIMEOUT",
    "CANCELLED",
    "ARTIFACT_CORRUPT",
    "EXECUTION_FAILED",
    "INTERNAL_ERROR",
]);
export const MessageTypeSchema = z.enum([
    "worker.register",
    "worker.heartbeat",
    "worker.status",
    "job.submit",
    "job.accepted",
    "job.cancel",
    "job.completed",
    "job.failed",
    "job.log",
    "task.assign",
    "task.started",
    "task.progress",
    "task.completed",
    "task.failed",
    "task.cancel",
    "task.pull",
    "task.yield",
    "artifact.request",
    "artifact.response",
    "error",
    "ack",
]);
export const MessageEnvelopeSchema = z.object({
    v: z.number().int().positive(),
    id: z.string().min(1),
    ts: z.number().int().nonnegative(),
    from: z.string().min(1),
    type: MessageTypeSchema,
    payload: z.record(z.string(), z.unknown()),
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
export const JobSubmitPayloadSchema = z.object({
    roomId: z.string().min(1),
    spec: JobSpecSchema,
});
export const JobAcceptedPayloadSchema = z.object({
    jobId: z.string().min(1),
    roomId: z.string().min(1),
    taskCount: z.number().int().nonnegative(),
    status: z.string(),
});
export const JobCancelPayloadSchema = z.object({
    jobId: z.string().min(1),
    reason: z.string().optional(),
    taskId: z.string().optional(),
});
export const JobCompletedPayloadSchema = z.object({
    jobId: z.string().min(1),
    roomId: z.string().min(1),
    durationMs: z.number().nonnegative(),
    resultArtifactId: z.string().optional(),
    outputs: z.array(ArtifactRefSchema).default([]),
    summary: z.record(z.string(), z.unknown()).optional(),
});
export const JobFailedPayloadSchema = z.object({
    jobId: z.string().min(1),
    roomId: z.string().min(1),
    code: ErrorCodeSchema,
    message: z.string(),
});
export const JobLogPayloadSchema = z.object({
    jobId: z.string().min(1),
    taskId: z.string().min(1),
    workerId: z.string().min(1),
    stream: z.enum(["stdout", "stderr", "system"]),
    line: z.string(),
    ts: z.number().int().nonnegative(),
});
export const TaskManifestSchema = z.object({
    jobId: z.string().min(1),
    taskId: z.string().min(1),
    roomId: z.string().min(1),
    attempt: z.number().int().positive(),
    runtime: RuntimeSchema,
    entrypoint: z.string().min(1),
    args: z.array(z.string()),
    env: z.record(z.string(), z.string()),
    inputs: z.array(ArtifactRefSchema),
    outputFilename: z.string().min(1),
    timeoutSec: z.number().int().positive(),
    resources: z.object({
        cpu: z.number().positive(),
        memoryBytes: z.number().int().positive(),
        gpu: GpuRequirementSchema,
    }),
    metadata: z.record(z.string(), z.unknown()).optional(),
});
export const TaskAssignPayloadSchema = z.object({
    manifest: TaskManifestSchema,
    signature: z.string().regex(/^[a-f0-9]{64}$/i),
});
export const TaskStartedPayloadSchema = z.object({
    jobId: z.string().min(1),
    taskId: z.string().min(1),
    workerId: z.string().min(1),
    attempt: z.number().int().positive(),
    startedAt: z.number().int().nonnegative(),
});
export const TaskProgressPayloadSchema = z.object({
    jobId: z.string().min(1),
    taskId: z.string().min(1),
    workerId: z.string().min(1),
    percent: z.number().min(0).max(100),
    message: z.string().optional(),
});
export const TaskCompletedPayloadSchema = z.object({
    jobId: z.string().min(1),
    taskId: z.string().min(1),
    workerId: z.string().min(1),
    attempt: z.number().int().positive(),
    durationMs: z.number().nonnegative(),
    downloadMs: z.number().nonnegative().default(0),
    computeMs: z.number().nonnegative().default(0),
    uploadMs: z.number().nonnegative().default(0),
    output: ArtifactRefSchema.optional(),
    exitCode: z.number().int().default(0),
});
export const TaskFailedPayloadSchema = z.object({
    jobId: z.string().min(1),
    taskId: z.string().min(1),
    workerId: z.string().min(1),
    attempt: z.number().int().positive(),
    code: ErrorCodeSchema,
    message: z.string(),
    retryable: z.boolean().default(true),
});
export const TaskCancelPayloadSchema = z.object({
    taskId: z.string().min(1),
    jobId: z.string().min(1).optional(),
    reason: z.string().optional(),
});
export const TaskPullPayloadSchema = z.object({
    workerId: z.string().min(1),
    roomId: z.string().min(1),
    maxTasks: z.number().int().positive().optional(),
    batchSize: z.number().int().positive().optional(),
    currentLoad: z.number().min(0).max(100).optional(),
});
export const TaskYieldPayloadSchema = z.object({
    workerId: z.string().min(1),
    roomId: z.string().min(1),
    taskId: z.string().min(1),
    reason: z.string().optional(),
});
export const ArtifactRequestPayloadSchema = z.object({
    artifactId: z.string().min(1),
    roomId: z.string().min(1),
});
export const ArtifactResponsePayloadSchema = z.object({
    artifactId: z.string().min(1),
    exists: z.boolean(),
    sha256: z.string().optional(),
    sizeBytes: z.number().int().nonnegative().optional(),
    downloadPath: z.string().optional(),
});
export const ErrorPayloadSchema = z.object({
    code: ErrorCodeSchema,
    message: z.string(),
    refId: z.string().optional(),
    details: z.record(z.string(), z.unknown()).optional(),
});
export const AckPayloadSchema = z.object({
    refId: z.string().min(1),
    ok: z.boolean(),
    message: z.string().optional(),
});
export const PAYLOAD_SCHEMAS = {
    "worker.register": WorkerRegisterPayloadSchema,
    "worker.heartbeat": WorkerHeartbeatPayloadSchema,
    "worker.status": WorkerStatusPayloadSchema,
    "job.submit": JobSubmitPayloadSchema,
    "job.accepted": JobAcceptedPayloadSchema,
    "job.cancel": JobCancelPayloadSchema,
    "job.completed": JobCompletedPayloadSchema,
    "job.failed": JobFailedPayloadSchema,
    "job.log": JobLogPayloadSchema,
    "task.assign": TaskAssignPayloadSchema,
    "task.started": TaskStartedPayloadSchema,
    "task.progress": TaskProgressPayloadSchema,
    "task.completed": TaskCompletedPayloadSchema,
    "task.failed": TaskFailedPayloadSchema,
    "task.cancel": TaskCancelPayloadSchema,
    "task.pull": TaskPullPayloadSchema,
    "task.yield": TaskYieldPayloadSchema,
    "artifact.request": ArtifactRequestPayloadSchema,
    "artifact.response": ArtifactResponsePayloadSchema,
    error: ErrorPayloadSchema,
    ack: AckPayloadSchema,
};
//# sourceMappingURL=schemas.js.map