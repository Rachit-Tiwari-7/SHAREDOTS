import { z } from "zod";
export declare const TaskManifestSchema: z.ZodObject<{
    jobId: z.ZodString;
    taskId: z.ZodString;
    roomId: z.ZodString;
    attempt: z.ZodNumber;
    runtime: z.ZodEnum<["python", "container", "wasm", "gpu", "pytorch", "tensorflow", "jax"]>;
    entrypoint: z.ZodString;
    args: z.ZodArray<z.ZodString, "many">;
    env: z.ZodRecord<z.ZodString, z.ZodString>;
    inputs: z.ZodArray<z.ZodObject<{
        artifactId: z.ZodString;
        filename: z.ZodString;
        sha256: z.ZodString;
        sizeBytes: z.ZodNumber;
        shared: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        artifactId: string;
        filename: string;
        sha256: string;
        sizeBytes: number;
        shared?: boolean | undefined;
    }, {
        artifactId: string;
        filename: string;
        sha256: string;
        sizeBytes: number;
        shared?: boolean | undefined;
    }>, "many">;
    outputFilename: z.ZodString;
    timeoutSec: z.ZodNumber;
    resources: z.ZodObject<{
        cpu: z.ZodNumber;
        memoryBytes: z.ZodNumber;
        gpu: z.ZodEnum<["none", "optional", "required"]>;
    }, "strip", z.ZodTypeAny, {
        gpu: "none" | "optional" | "required";
        cpu: number;
        memoryBytes: number;
    }, {
        gpu: "none" | "optional" | "required";
        cpu: number;
        memoryBytes: number;
    }>;
    metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, "strip", z.ZodTypeAny, {
    roomId: string;
    taskId: string;
    entrypoint: string;
    args: string[];
    env: Record<string, string>;
    inputs: {
        artifactId: string;
        filename: string;
        sha256: string;
        sizeBytes: number;
        shared?: boolean | undefined;
    }[];
    outputFilename: string;
    runtime: "python" | "wasm" | "container" | "gpu" | "pytorch" | "tensorflow" | "jax";
    resources: {
        gpu: "none" | "optional" | "required";
        cpu: number;
        memoryBytes: number;
    };
    timeoutSec: number;
    jobId: string;
    attempt: number;
    metadata?: Record<string, unknown> | undefined;
}, {
    roomId: string;
    taskId: string;
    entrypoint: string;
    args: string[];
    env: Record<string, string>;
    inputs: {
        artifactId: string;
        filename: string;
        sha256: string;
        sizeBytes: number;
        shared?: boolean | undefined;
    }[];
    outputFilename: string;
    runtime: "python" | "wasm" | "container" | "gpu" | "pytorch" | "tensorflow" | "jax";
    resources: {
        gpu: "none" | "optional" | "required";
        cpu: number;
        memoryBytes: number;
    };
    timeoutSec: number;
    jobId: string;
    attempt: number;
    metadata?: Record<string, unknown> | undefined;
}>;
export declare const TaskAssignPayloadSchema: z.ZodObject<{
    manifest: z.ZodObject<{
        jobId: z.ZodString;
        taskId: z.ZodString;
        roomId: z.ZodString;
        attempt: z.ZodNumber;
        runtime: z.ZodEnum<["python", "container", "wasm", "gpu", "pytorch", "tensorflow", "jax"]>;
        entrypoint: z.ZodString;
        args: z.ZodArray<z.ZodString, "many">;
        env: z.ZodRecord<z.ZodString, z.ZodString>;
        inputs: z.ZodArray<z.ZodObject<{
            artifactId: z.ZodString;
            filename: z.ZodString;
            sha256: z.ZodString;
            sizeBytes: z.ZodNumber;
            shared: z.ZodOptional<z.ZodBoolean>;
        }, "strip", z.ZodTypeAny, {
            artifactId: string;
            filename: string;
            sha256: string;
            sizeBytes: number;
            shared?: boolean | undefined;
        }, {
            artifactId: string;
            filename: string;
            sha256: string;
            sizeBytes: number;
            shared?: boolean | undefined;
        }>, "many">;
        outputFilename: z.ZodString;
        timeoutSec: z.ZodNumber;
        resources: z.ZodObject<{
            cpu: z.ZodNumber;
            memoryBytes: z.ZodNumber;
            gpu: z.ZodEnum<["none", "optional", "required"]>;
        }, "strip", z.ZodTypeAny, {
            gpu: "none" | "optional" | "required";
            cpu: number;
            memoryBytes: number;
        }, {
            gpu: "none" | "optional" | "required";
            cpu: number;
            memoryBytes: number;
        }>;
        metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, "strip", z.ZodTypeAny, {
        roomId: string;
        taskId: string;
        entrypoint: string;
        args: string[];
        env: Record<string, string>;
        inputs: {
            artifactId: string;
            filename: string;
            sha256: string;
            sizeBytes: number;
            shared?: boolean | undefined;
        }[];
        outputFilename: string;
        runtime: "python" | "wasm" | "container" | "gpu" | "pytorch" | "tensorflow" | "jax";
        resources: {
            gpu: "none" | "optional" | "required";
            cpu: number;
            memoryBytes: number;
        };
        timeoutSec: number;
        jobId: string;
        attempt: number;
        metadata?: Record<string, unknown> | undefined;
    }, {
        roomId: string;
        taskId: string;
        entrypoint: string;
        args: string[];
        env: Record<string, string>;
        inputs: {
            artifactId: string;
            filename: string;
            sha256: string;
            sizeBytes: number;
            shared?: boolean | undefined;
        }[];
        outputFilename: string;
        runtime: "python" | "wasm" | "container" | "gpu" | "pytorch" | "tensorflow" | "jax";
        resources: {
            gpu: "none" | "optional" | "required";
            cpu: number;
            memoryBytes: number;
        };
        timeoutSec: number;
        jobId: string;
        attempt: number;
        metadata?: Record<string, unknown> | undefined;
    }>;
    signature: z.ZodString;
}, "strip", z.ZodTypeAny, {
    manifest: {
        roomId: string;
        taskId: string;
        entrypoint: string;
        args: string[];
        env: Record<string, string>;
        inputs: {
            artifactId: string;
            filename: string;
            sha256: string;
            sizeBytes: number;
            shared?: boolean | undefined;
        }[];
        outputFilename: string;
        runtime: "python" | "wasm" | "container" | "gpu" | "pytorch" | "tensorflow" | "jax";
        resources: {
            gpu: "none" | "optional" | "required";
            cpu: number;
            memoryBytes: number;
        };
        timeoutSec: number;
        jobId: string;
        attempt: number;
        metadata?: Record<string, unknown> | undefined;
    };
    signature: string;
}, {
    manifest: {
        roomId: string;
        taskId: string;
        entrypoint: string;
        args: string[];
        env: Record<string, string>;
        inputs: {
            artifactId: string;
            filename: string;
            sha256: string;
            sizeBytes: number;
            shared?: boolean | undefined;
        }[];
        outputFilename: string;
        runtime: "python" | "wasm" | "container" | "gpu" | "pytorch" | "tensorflow" | "jax";
        resources: {
            gpu: "none" | "optional" | "required";
            cpu: number;
            memoryBytes: number;
        };
        timeoutSec: number;
        jobId: string;
        attempt: number;
        metadata?: Record<string, unknown> | undefined;
    };
    signature: string;
}>;
export declare const TaskStartedPayloadSchema: z.ZodObject<{
    jobId: z.ZodString;
    taskId: z.ZodString;
    workerId: z.ZodString;
    attempt: z.ZodNumber;
    startedAt: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    workerId: string;
    taskId: string;
    jobId: string;
    attempt: number;
    startedAt: number;
}, {
    workerId: string;
    taskId: string;
    jobId: string;
    attempt: number;
    startedAt: number;
}>;
export declare const TaskProgressPayloadSchema: z.ZodObject<{
    jobId: z.ZodString;
    taskId: z.ZodString;
    workerId: z.ZodString;
    percent: z.ZodNumber;
    message: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    workerId: string;
    taskId: string;
    jobId: string;
    percent: number;
    message?: string | undefined;
}, {
    workerId: string;
    taskId: string;
    jobId: string;
    percent: number;
    message?: string | undefined;
}>;
export declare const TaskCompletedPayloadSchema: z.ZodObject<{
    jobId: z.ZodString;
    taskId: z.ZodString;
    workerId: z.ZodString;
    attempt: z.ZodNumber;
    durationMs: z.ZodNumber;
    downloadMs: z.ZodDefault<z.ZodNumber>;
    computeMs: z.ZodDefault<z.ZodNumber>;
    uploadMs: z.ZodDefault<z.ZodNumber>;
    output: z.ZodOptional<z.ZodObject<{
        artifactId: z.ZodString;
        filename: z.ZodString;
        sha256: z.ZodString;
        sizeBytes: z.ZodNumber;
        shared: z.ZodOptional<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        artifactId: string;
        filename: string;
        sha256: string;
        sizeBytes: number;
        shared?: boolean | undefined;
    }, {
        artifactId: string;
        filename: string;
        sha256: string;
        sizeBytes: number;
        shared?: boolean | undefined;
    }>>;
    exitCode: z.ZodDefault<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    workerId: string;
    taskId: string;
    jobId: string;
    durationMs: number;
    attempt: number;
    downloadMs: number;
    computeMs: number;
    uploadMs: number;
    exitCode: number;
    output?: {
        artifactId: string;
        filename: string;
        sha256: string;
        sizeBytes: number;
        shared?: boolean | undefined;
    } | undefined;
}, {
    workerId: string;
    taskId: string;
    jobId: string;
    durationMs: number;
    attempt: number;
    output?: {
        artifactId: string;
        filename: string;
        sha256: string;
        sizeBytes: number;
        shared?: boolean | undefined;
    } | undefined;
    downloadMs?: number | undefined;
    computeMs?: number | undefined;
    uploadMs?: number | undefined;
    exitCode?: number | undefined;
}>;
export declare const TaskFailedPayloadSchema: z.ZodObject<{
    jobId: z.ZodString;
    taskId: z.ZodString;
    workerId: z.ZodString;
    attempt: z.ZodNumber;
    code: z.ZodEnum<["NOT_IMPLEMENTED", "UNSUPPORTED_PROTOCOL_VERSION", "FRAME_TOO_LARGE", "INVALID_MESSAGE", "AUTH_FAILED", "INVALID_SIGNATURE", "ROOM_NOT_FOUND", "WORKER_NOT_FOUND", "JOB_NOT_FOUND", "NO_ELIGIBLE_WORKER", "TIMEOUT", "CANCELLED", "ARTIFACT_CORRUPT", "EXECUTION_FAILED", "INTERNAL_ERROR"]>;
    message: z.ZodString;
    retryable: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    code: "NOT_IMPLEMENTED" | "UNSUPPORTED_PROTOCOL_VERSION" | "FRAME_TOO_LARGE" | "INVALID_MESSAGE" | "AUTH_FAILED" | "INVALID_SIGNATURE" | "ROOM_NOT_FOUND" | "WORKER_NOT_FOUND" | "JOB_NOT_FOUND" | "NO_ELIGIBLE_WORKER" | "TIMEOUT" | "CANCELLED" | "ARTIFACT_CORRUPT" | "EXECUTION_FAILED" | "INTERNAL_ERROR";
    message: string;
    workerId: string;
    taskId: string;
    jobId: string;
    attempt: number;
    retryable: boolean;
}, {
    code: "NOT_IMPLEMENTED" | "UNSUPPORTED_PROTOCOL_VERSION" | "FRAME_TOO_LARGE" | "INVALID_MESSAGE" | "AUTH_FAILED" | "INVALID_SIGNATURE" | "ROOM_NOT_FOUND" | "WORKER_NOT_FOUND" | "JOB_NOT_FOUND" | "NO_ELIGIBLE_WORKER" | "TIMEOUT" | "CANCELLED" | "ARTIFACT_CORRUPT" | "EXECUTION_FAILED" | "INTERNAL_ERROR";
    message: string;
    workerId: string;
    taskId: string;
    jobId: string;
    attempt: number;
    retryable?: boolean | undefined;
}>;
export declare const TaskCancelPayloadSchema: z.ZodObject<{
    taskId: z.ZodString;
    jobId: z.ZodOptional<z.ZodString>;
    reason: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    taskId: string;
    reason?: string | undefined;
    jobId?: string | undefined;
}, {
    taskId: string;
    reason?: string | undefined;
    jobId?: string | undefined;
}>;
export declare const TaskPullPayloadSchema: z.ZodObject<{
    workerId: z.ZodString;
    roomId: z.ZodString;
    maxTasks: z.ZodOptional<z.ZodNumber>;
    batchSize: z.ZodOptional<z.ZodNumber>;
    currentLoad: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    workerId: string;
    roomId: string;
    maxTasks?: number | undefined;
    batchSize?: number | undefined;
    currentLoad?: number | undefined;
}, {
    workerId: string;
    roomId: string;
    maxTasks?: number | undefined;
    batchSize?: number | undefined;
    currentLoad?: number | undefined;
}>;
export declare const TaskYieldPayloadSchema: z.ZodObject<{
    workerId: z.ZodString;
    roomId: z.ZodString;
    taskId: z.ZodString;
    reason: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    workerId: string;
    roomId: string;
    taskId: string;
    reason?: string | undefined;
}, {
    workerId: string;
    roomId: string;
    taskId: string;
    reason?: string | undefined;
}>;
//# sourceMappingURL=task.d.ts.map