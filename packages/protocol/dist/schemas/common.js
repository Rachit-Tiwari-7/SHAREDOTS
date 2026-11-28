import { z } from "zod";
export const PROTOCOL_VERSION = 1;
export const SUPPORTED_PROTOCOL_VERSIONS = [1];
export const MAX_CONTROL_FRAME_BYTES = 256 * 1024; // 256 KB
export const SUPPORTED_RUNTIMES = ["python", "wasm", "container", "gpu"];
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
//# sourceMappingURL=common.js.map