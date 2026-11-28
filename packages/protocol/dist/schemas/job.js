import { z } from "zod";
import { ErrorCodeSchema, ExecutionStrategySchema, GpuRequirementSchema, MemorySpecSchema, RuntimeSchema, } from "./common.js";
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
    type: z.enum(["none", "concat-npy-rows", "collect-json", "fedavg-json"]).default("none"),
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
//# sourceMappingURL=job.js.map