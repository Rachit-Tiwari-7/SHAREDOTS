import { z } from "zod";
import { ErrorCodeSchema } from "./common.js";
import { JobAcceptedPayloadSchema, JobCancelPayloadSchema, JobCompletedPayloadSchema, JobFailedPayloadSchema, JobLogPayloadSchema, JobSubmitPayloadSchema, } from "./job.js";
import { TaskAssignPayloadSchema, TaskCancelPayloadSchema, TaskCompletedPayloadSchema, TaskFailedPayloadSchema, TaskProgressPayloadSchema, TaskPullPayloadSchema, TaskStartedPayloadSchema, TaskYieldPayloadSchema, } from "./task.js";
import { WorkerHeartbeatPayloadSchema, WorkerRegisterPayloadSchema, WorkerStatusPayloadSchema, } from "./worker.js";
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
//# sourceMappingURL=envelope.js.map