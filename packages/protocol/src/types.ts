import type { z } from "zod";
import type {
  AckPayloadSchema,
  AggregationSpecSchema,
  ArtifactRefSchema,
  ArtifactRequestPayloadSchema,
  ArtifactResponsePayloadSchema,
  DiskTelemetrySchema,
  ErrorCodeSchema,
  ErrorPayloadSchema,
  ExecutionStrategySchema,
  GpuAdapterTelemetrySchema,
  GpuInfoSchema,
  GpuRequirementSchema,
  HostProcessInfoSchema,
  HostServiceInfoSchema,
  JobAcceptedPayloadSchema,
  JobCancelPayloadSchema,
  JobCompletedPayloadSchema,
  JobFailedPayloadSchema,
  JobLogPayloadSchema,
  JobSpecSchema,
  JobSubmitPayloadSchema,
  MessageEnvelopeSchema,
  MessageTypeSchema,
  NetworkTelemetrySchema,
  ResourceRequirementsSchema,
  RuntimeSchema,
  SchedulingPolicySchema,
  SystemTelemetrySchema,
  TaskAssignPayloadSchema,
  TaskCancelPayloadSchema,
  TaskCompletedPayloadSchema,
  TaskFailedPayloadSchema,
  TaskManagerDetailsSchema,
  TaskManifestSchema,
  TaskProgressPayloadSchema,
  TaskPullPayloadSchema,
  TaskSpecSchema,
  TaskStartedPayloadSchema,
  TaskYieldPayloadSchema,
  WorkerCapabilitiesSchema,
  WorkerHeartbeatPayloadSchema,
  WorkerLimitsSchema,
  WorkerRegisterPayloadSchema,
  WorkerStatusEnumSchema,
  WorkerStatusPayloadSchema,
} from "./schemas.js";

export type Runtime = z.infer<typeof RuntimeSchema>;
export type ExecutionStrategy = z.infer<typeof ExecutionStrategySchema>;
export type GpuRequirement = z.infer<typeof GpuRequirementSchema>;
export type WorkerStatus = z.infer<typeof WorkerStatusEnumSchema>;
export type GpuInfo = z.infer<typeof GpuInfoSchema>;
export type GpuAdapterTelemetry = z.infer<typeof GpuAdapterTelemetrySchema>;
export type NetworkTelemetry = z.infer<typeof NetworkTelemetrySchema>;
export type DiskTelemetry = z.infer<typeof DiskTelemetrySchema>;
export type TaskManagerDetails = z.infer<typeof TaskManagerDetailsSchema>;
export type HostProcessInfo = z.infer<typeof HostProcessInfoSchema>;
export type HostServiceInfo = z.infer<typeof HostServiceInfoSchema>;
export type SystemTelemetry = z.infer<typeof SystemTelemetrySchema>;
export type WorkerLimits = z.infer<typeof WorkerLimitsSchema>;
export type WorkerCapabilities = z.infer<typeof WorkerCapabilitiesSchema>;
export type ResourceRequirements = z.infer<typeof ResourceRequirementsSchema>;
export type ArtifactRef = z.infer<typeof ArtifactRefSchema>;
export type TaskSpec = z.infer<typeof TaskSpecSchema>;
export type AggregationSpec = z.infer<typeof AggregationSpecSchema>;
export type JobSpec = z.infer<typeof JobSpecSchema>;
export type JobSpecInput = z.input<typeof JobSpecSchema>;
export type SchedulingPolicy = z.infer<typeof SchedulingPolicySchema>;
export type ErrorCode = z.infer<typeof ErrorCodeSchema>;
export type MessageType = z.infer<typeof MessageTypeSchema>;
export type MessageEnvelope = z.infer<typeof MessageEnvelopeSchema>;

export type WorkerRegisterPayload = z.infer<typeof WorkerRegisterPayloadSchema>;
export type WorkerHeartbeatPayload = z.infer<typeof WorkerHeartbeatPayloadSchema>;
export type WorkerStatusPayload = z.infer<typeof WorkerStatusPayloadSchema>;
export type JobSubmitPayload = z.infer<typeof JobSubmitPayloadSchema>;
export type JobAcceptedPayload = z.infer<typeof JobAcceptedPayloadSchema>;
export type JobCancelPayload = z.infer<typeof JobCancelPayloadSchema>;
export type JobCompletedPayload = z.infer<typeof JobCompletedPayloadSchema>;
export type JobFailedPayload = z.infer<typeof JobFailedPayloadSchema>;
export type JobLogPayload = z.infer<typeof JobLogPayloadSchema>;
export type TaskManifest = z.infer<typeof TaskManifestSchema>;
export type TaskAssignPayload = z.infer<typeof TaskAssignPayloadSchema>;
export type TaskStartedPayload = z.infer<typeof TaskStartedPayloadSchema>;
export type TaskProgressPayload = z.infer<typeof TaskProgressPayloadSchema>;
export type TaskCompletedPayload = z.infer<typeof TaskCompletedPayloadSchema>;
export type TaskFailedPayload = z.infer<typeof TaskFailedPayloadSchema>;
export type TaskCancelPayload = z.infer<typeof TaskCancelPayloadSchema>;
export type TaskPullPayload = z.infer<typeof TaskPullPayloadSchema>;
export type TaskYieldPayload = z.infer<typeof TaskYieldPayloadSchema>;
export type ArtifactRequestPayload = z.infer<typeof ArtifactRequestPayloadSchema>;
export type ArtifactResponsePayload = z.infer<typeof ArtifactResponsePayloadSchema>;
export type ErrorPayload = z.infer<typeof ErrorPayloadSchema>;
export type AckPayload = z.infer<typeof AckPayloadSchema>;

// Executor abstraction (Section 7.4)
export interface ExecutorCapabilities {
  runtime: Runtime;
  available: boolean;
  version?: string;
  executablePath?: string;
  supportedBackends: string[];
  details?: Record<string, unknown>;
}

export interface ValidationResult {
  valid: boolean;
  code?: ErrorCode;
  errors: string[];
}

export interface ExecutionContext {
  workDir: string;
  inputDir: string;
  outputPath: string;
  signal?: AbortSignal;
  onLog?: (stream: "stdout" | "stderr", line: string) => void;
  onProgress?: (percent: number, message?: string) => void;
}

export interface ExecutionResult {
  exitCode: number;
  outputPath?: string;
  durationMs: number;
  stdout?: string;
  stderr?: string;
}

export interface Executor {
  readonly runtime: Runtime;
  detectCapabilities(): Promise<ExecutorCapabilities>;
  validateJob(job: JobSpec): Promise<ValidationResult>;
  execute(manifest: TaskManifest, context: ExecutionContext): Promise<ExecutionResult>;
  terminate(jobId: string): Promise<void>;
}

export class SharedotsProtocolError extends Error {
  readonly code: ErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(code: ErrorCode, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = "SharedotsProtocolError";
    this.code = code;
    this.details = details;
  }
}

export class NotImplementedError extends SharedotsProtocolError {
  constructor(feature: string, details?: Record<string, unknown>) {
    super("NOT_IMPLEMENTED", `${feature} is not implemented yet`, details);
    this.name = "NotImplementedError";
  }
}
