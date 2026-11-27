import { z } from "zod";
import { ErrorCodeSchema, GpuRequirementSchema, RuntimeSchema } from "./common.js";
import { ArtifactRefSchema } from "./job.js";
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
//# sourceMappingURL=task.js.map