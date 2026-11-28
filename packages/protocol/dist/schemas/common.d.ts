import { z } from "zod";
export declare const PROTOCOL_VERSION: 1;
export declare const SUPPORTED_PROTOCOL_VERSIONS: readonly [1];
export declare const MAX_CONTROL_FRAME_BYTES: number;
export declare const SUPPORTED_RUNTIMES: readonly ["python", "wasm", "container", "gpu"];
export declare const ALL_RUNTIMES: readonly ["python", "container", "wasm", "gpu", "pytorch", "tensorflow", "jax"];
export declare const SUPPORTED_STRATEGIES: readonly ["task-parallel", "remote"];
export declare const ALL_STRATEGIES: readonly ["task-parallel", "remote", "data-parallel", "model-parallel", "pipeline-parallel"];
export declare const RuntimeSchema: z.ZodEnum<["python", "container", "wasm", "gpu", "pytorch", "tensorflow", "jax"]>;
export declare const ExecutionStrategySchema: z.ZodEnum<["task-parallel", "remote", "data-parallel", "model-parallel", "pipeline-parallel"]>;
export declare const GpuRequirementSchema: z.ZodEnum<["none", "optional", "required"]>;
export declare const WorkerStatusEnumSchema: z.ZodEnum<["online", "busy", "offline"]>;
export declare const MemorySpecSchema: z.ZodUnion<[z.ZodNumber, z.ZodString]>;
export declare function parseMemoryBytes(spec: string | number): number;
export declare const ErrorCodeSchema: z.ZodEnum<["NOT_IMPLEMENTED", "UNSUPPORTED_PROTOCOL_VERSION", "FRAME_TOO_LARGE", "INVALID_MESSAGE", "AUTH_FAILED", "INVALID_SIGNATURE", "ROOM_NOT_FOUND", "WORKER_NOT_FOUND", "JOB_NOT_FOUND", "NO_ELIGIBLE_WORKER", "TIMEOUT", "CANCELLED", "ARTIFACT_CORRUPT", "EXECUTION_FAILED", "INTERNAL_ERROR"]>;
//# sourceMappingURL=common.d.ts.map