import { z } from "zod";
export declare const ResourceRequirementsSchema: z.ZodObject<{
    cpu: z.ZodDefault<z.ZodNumber>;
    memory: z.ZodDefault<z.ZodUnion<[z.ZodNumber, z.ZodString]>>;
    gpu: z.ZodDefault<z.ZodEnum<["none", "optional", "required"]>>;
    gpuBackend: z.ZodOptional<z.ZodString>;
    gpuMemoryBytes: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    gpu: "none" | "optional" | "required";
    cpu: number;
    memory: string | number;
    gpuBackend?: string | undefined;
    gpuMemoryBytes?: number | undefined;
}, {
    gpu?: "none" | "optional" | "required" | undefined;
    cpu?: number | undefined;
    memory?: string | number | undefined;
    gpuBackend?: string | undefined;
    gpuMemoryBytes?: number | undefined;
}>;
export declare const ArtifactRefSchema: z.ZodObject<{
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
}>;
export declare const TaskSpecSchema: z.ZodObject<{
    taskId: z.ZodOptional<z.ZodString>;
    index: z.ZodNumber;
    name: z.ZodOptional<z.ZodString>;
    entrypoint: z.ZodString;
    args: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    env: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodString>>;
    inputs: z.ZodDefault<z.ZodArray<z.ZodObject<{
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
    }>, "many">>;
    outputFilename: z.ZodDefault<z.ZodString>;
    metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, "strip", z.ZodTypeAny, {
    index: number;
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
    name?: string | undefined;
    taskId?: string | undefined;
    metadata?: Record<string, unknown> | undefined;
}, {
    index: number;
    entrypoint: string;
    name?: string | undefined;
    taskId?: string | undefined;
    args?: string[] | undefined;
    env?: Record<string, string> | undefined;
    inputs?: {
        artifactId: string;
        filename: string;
        sha256: string;
        sizeBytes: number;
        shared?: boolean | undefined;
    }[] | undefined;
    outputFilename?: string | undefined;
    metadata?: Record<string, unknown> | undefined;
}>;
export declare const AggregationSpecSchema: z.ZodObject<{
    type: z.ZodDefault<z.ZodEnum<["none", "concat-npy-rows", "collect-json", "fedavg-json"]>>;
    outputFilename: z.ZodOptional<z.ZodString>;
    metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, "strip", z.ZodTypeAny, {
    type: "none" | "concat-npy-rows" | "collect-json" | "fedavg-json";
    outputFilename?: string | undefined;
    metadata?: Record<string, unknown> | undefined;
}, {
    type?: "none" | "concat-npy-rows" | "collect-json" | "fedavg-json" | undefined;
    outputFilename?: string | undefined;
    metadata?: Record<string, unknown> | undefined;
}>;
export declare const SchedulingPolicySchema: z.ZodObject<{
    algorithm: z.ZodDefault<z.ZodEnum<["guided", "fifo", "priority", "work-stealing"]>>;
    chunkSize: z.ZodOptional<z.ZodNumber>;
    minChunkSize: z.ZodDefault<z.ZodNumber>;
    maxChunkSize: z.ZodOptional<z.ZodNumber>;
    factor: z.ZodDefault<z.ZodNumber>;
    leaseTimeoutSec: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    algorithm: "guided" | "fifo" | "priority" | "work-stealing";
    minChunkSize: number;
    factor: number;
    chunkSize?: number | undefined;
    maxChunkSize?: number | undefined;
    leaseTimeoutSec?: number | undefined;
}, {
    algorithm?: "guided" | "fifo" | "priority" | "work-stealing" | undefined;
    chunkSize?: number | undefined;
    minChunkSize?: number | undefined;
    maxChunkSize?: number | undefined;
    factor?: number | undefined;
    leaseTimeoutSec?: number | undefined;
}>;
export declare const JobSpecSchema: z.ZodObject<{
    specVersion: z.ZodDefault<z.ZodLiteral<1>>;
    name: z.ZodString;
    runtime: z.ZodEnum<["python", "container", "wasm", "gpu", "pytorch", "tensorflow", "jax"]>;
    execution: z.ZodObject<{
        strategy: z.ZodEnum<["task-parallel", "remote", "data-parallel", "model-parallel", "pipeline-parallel"]>;
        workers: z.ZodDefault<z.ZodUnion<[z.ZodLiteral<"auto">, z.ZodNumber]>>;
        partitions: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        strategy: "task-parallel" | "remote" | "data-parallel" | "model-parallel" | "pipeline-parallel";
        workers: number | "auto";
        partitions?: number | undefined;
    }, {
        strategy: "task-parallel" | "remote" | "data-parallel" | "model-parallel" | "pipeline-parallel";
        workers?: number | "auto" | undefined;
        partitions?: number | undefined;
    }>;
    scheduling: z.ZodOptional<z.ZodObject<{
        algorithm: z.ZodDefault<z.ZodEnum<["guided", "fifo", "priority", "work-stealing"]>>;
        chunkSize: z.ZodOptional<z.ZodNumber>;
        minChunkSize: z.ZodDefault<z.ZodNumber>;
        maxChunkSize: z.ZodOptional<z.ZodNumber>;
        factor: z.ZodDefault<z.ZodNumber>;
        leaseTimeoutSec: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        algorithm: "guided" | "fifo" | "priority" | "work-stealing";
        minChunkSize: number;
        factor: number;
        chunkSize?: number | undefined;
        maxChunkSize?: number | undefined;
        leaseTimeoutSec?: number | undefined;
    }, {
        algorithm?: "guided" | "fifo" | "priority" | "work-stealing" | undefined;
        chunkSize?: number | undefined;
        minChunkSize?: number | undefined;
        maxChunkSize?: number | undefined;
        factor?: number | undefined;
        leaseTimeoutSec?: number | undefined;
    }>>;
    resources: z.ZodDefault<z.ZodObject<{
        cpu: z.ZodDefault<z.ZodNumber>;
        memory: z.ZodDefault<z.ZodUnion<[z.ZodNumber, z.ZodString]>>;
        gpu: z.ZodDefault<z.ZodEnum<["none", "optional", "required"]>>;
        gpuBackend: z.ZodOptional<z.ZodString>;
        gpuMemoryBytes: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        gpu: "none" | "optional" | "required";
        cpu: number;
        memory: string | number;
        gpuBackend?: string | undefined;
        gpuMemoryBytes?: number | undefined;
    }, {
        gpu?: "none" | "optional" | "required" | undefined;
        cpu?: number | undefined;
        memory?: string | number | undefined;
        gpuBackend?: string | undefined;
        gpuMemoryBytes?: number | undefined;
    }>>;
    timeoutSec: z.ZodDefault<z.ZodNumber>;
    retry: z.ZodDefault<z.ZodObject<{
        maxAttempts: z.ZodDefault<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        maxAttempts: number;
    }, {
        maxAttempts?: number | undefined;
    }>>;
    priority: z.ZodDefault<z.ZodNumber>;
    input: z.ZodOptional<z.ZodString>;
    output: z.ZodOptional<z.ZodString>;
    entrypoint: z.ZodOptional<z.ZodString>;
    args: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    sharedArtifacts: z.ZodDefault<z.ZodArray<z.ZodObject<{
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
    }>, "many">>;
    tasks: z.ZodOptional<z.ZodArray<z.ZodObject<{
        taskId: z.ZodOptional<z.ZodString>;
        index: z.ZodNumber;
        name: z.ZodOptional<z.ZodString>;
        entrypoint: z.ZodString;
        args: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        env: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodString>>;
        inputs: z.ZodDefault<z.ZodArray<z.ZodObject<{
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
        }>, "many">>;
        outputFilename: z.ZodDefault<z.ZodString>;
        metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, "strip", z.ZodTypeAny, {
        index: number;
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
        name?: string | undefined;
        taskId?: string | undefined;
        metadata?: Record<string, unknown> | undefined;
    }, {
        index: number;
        entrypoint: string;
        name?: string | undefined;
        taskId?: string | undefined;
        args?: string[] | undefined;
        env?: Record<string, string> | undefined;
        inputs?: {
            artifactId: string;
            filename: string;
            sha256: string;
            sizeBytes: number;
            shared?: boolean | undefined;
        }[] | undefined;
        outputFilename?: string | undefined;
        metadata?: Record<string, unknown> | undefined;
    }>, "many">>;
    aggregation: z.ZodOptional<z.ZodObject<{
        type: z.ZodDefault<z.ZodEnum<["none", "concat-npy-rows", "collect-json", "fedavg-json"]>>;
        outputFilename: z.ZodOptional<z.ZodString>;
        metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, "strip", z.ZodTypeAny, {
        type: "none" | "concat-npy-rows" | "collect-json" | "fedavg-json";
        outputFilename?: string | undefined;
        metadata?: Record<string, unknown> | undefined;
    }, {
        type?: "none" | "concat-npy-rows" | "collect-json" | "fedavg-json" | undefined;
        outputFilename?: string | undefined;
        metadata?: Record<string, unknown> | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    name: string;
    args: string[];
    priority: number;
    specVersion: 1;
    runtime: "python" | "wasm" | "container" | "gpu" | "pytorch" | "tensorflow" | "jax";
    execution: {
        strategy: "task-parallel" | "remote" | "data-parallel" | "model-parallel" | "pipeline-parallel";
        workers: number | "auto";
        partitions?: number | undefined;
    };
    resources: {
        gpu: "none" | "optional" | "required";
        cpu: number;
        memory: string | number;
        gpuBackend?: string | undefined;
        gpuMemoryBytes?: number | undefined;
    };
    timeoutSec: number;
    retry: {
        maxAttempts: number;
    };
    sharedArtifacts: {
        artifactId: string;
        filename: string;
        sha256: string;
        sizeBytes: number;
        shared?: boolean | undefined;
    }[];
    entrypoint?: string | undefined;
    scheduling?: {
        algorithm: "guided" | "fifo" | "priority" | "work-stealing";
        minChunkSize: number;
        factor: number;
        chunkSize?: number | undefined;
        maxChunkSize?: number | undefined;
        leaseTimeoutSec?: number | undefined;
    } | undefined;
    input?: string | undefined;
    output?: string | undefined;
    tasks?: {
        index: number;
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
        name?: string | undefined;
        taskId?: string | undefined;
        metadata?: Record<string, unknown> | undefined;
    }[] | undefined;
    aggregation?: {
        type: "none" | "concat-npy-rows" | "collect-json" | "fedavg-json";
        outputFilename?: string | undefined;
        metadata?: Record<string, unknown> | undefined;
    } | undefined;
}, {
    name: string;
    runtime: "python" | "wasm" | "container" | "gpu" | "pytorch" | "tensorflow" | "jax";
    execution: {
        strategy: "task-parallel" | "remote" | "data-parallel" | "model-parallel" | "pipeline-parallel";
        workers?: number | "auto" | undefined;
        partitions?: number | undefined;
    };
    entrypoint?: string | undefined;
    args?: string[] | undefined;
    priority?: number | undefined;
    specVersion?: 1 | undefined;
    scheduling?: {
        algorithm?: "guided" | "fifo" | "priority" | "work-stealing" | undefined;
        chunkSize?: number | undefined;
        minChunkSize?: number | undefined;
        maxChunkSize?: number | undefined;
        factor?: number | undefined;
        leaseTimeoutSec?: number | undefined;
    } | undefined;
    resources?: {
        gpu?: "none" | "optional" | "required" | undefined;
        cpu?: number | undefined;
        memory?: string | number | undefined;
        gpuBackend?: string | undefined;
        gpuMemoryBytes?: number | undefined;
    } | undefined;
    timeoutSec?: number | undefined;
    retry?: {
        maxAttempts?: number | undefined;
    } | undefined;
    input?: string | undefined;
    output?: string | undefined;
    sharedArtifacts?: {
        artifactId: string;
        filename: string;
        sha256: string;
        sizeBytes: number;
        shared?: boolean | undefined;
    }[] | undefined;
    tasks?: {
        index: number;
        entrypoint: string;
        name?: string | undefined;
        taskId?: string | undefined;
        args?: string[] | undefined;
        env?: Record<string, string> | undefined;
        inputs?: {
            artifactId: string;
            filename: string;
            sha256: string;
            sizeBytes: number;
            shared?: boolean | undefined;
        }[] | undefined;
        outputFilename?: string | undefined;
        metadata?: Record<string, unknown> | undefined;
    }[] | undefined;
    aggregation?: {
        type?: "none" | "concat-npy-rows" | "collect-json" | "fedavg-json" | undefined;
        outputFilename?: string | undefined;
        metadata?: Record<string, unknown> | undefined;
    } | undefined;
}>;
export declare const JobSubmitPayloadSchema: z.ZodObject<{
    roomId: z.ZodString;
    spec: z.ZodObject<{
        specVersion: z.ZodDefault<z.ZodLiteral<1>>;
        name: z.ZodString;
        runtime: z.ZodEnum<["python", "container", "wasm", "gpu", "pytorch", "tensorflow", "jax"]>;
        execution: z.ZodObject<{
            strategy: z.ZodEnum<["task-parallel", "remote", "data-parallel", "model-parallel", "pipeline-parallel"]>;
            workers: z.ZodDefault<z.ZodUnion<[z.ZodLiteral<"auto">, z.ZodNumber]>>;
            partitions: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            strategy: "task-parallel" | "remote" | "data-parallel" | "model-parallel" | "pipeline-parallel";
            workers: number | "auto";
            partitions?: number | undefined;
        }, {
            strategy: "task-parallel" | "remote" | "data-parallel" | "model-parallel" | "pipeline-parallel";
            workers?: number | "auto" | undefined;
            partitions?: number | undefined;
        }>;
        scheduling: z.ZodOptional<z.ZodObject<{
            algorithm: z.ZodDefault<z.ZodEnum<["guided", "fifo", "priority", "work-stealing"]>>;
            chunkSize: z.ZodOptional<z.ZodNumber>;
            minChunkSize: z.ZodDefault<z.ZodNumber>;
            maxChunkSize: z.ZodOptional<z.ZodNumber>;
            factor: z.ZodDefault<z.ZodNumber>;
            leaseTimeoutSec: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            algorithm: "guided" | "fifo" | "priority" | "work-stealing";
            minChunkSize: number;
            factor: number;
            chunkSize?: number | undefined;
            maxChunkSize?: number | undefined;
            leaseTimeoutSec?: number | undefined;
        }, {
            algorithm?: "guided" | "fifo" | "priority" | "work-stealing" | undefined;
            chunkSize?: number | undefined;
            minChunkSize?: number | undefined;
            maxChunkSize?: number | undefined;
            factor?: number | undefined;
            leaseTimeoutSec?: number | undefined;
        }>>;
        resources: z.ZodDefault<z.ZodObject<{
            cpu: z.ZodDefault<z.ZodNumber>;
            memory: z.ZodDefault<z.ZodUnion<[z.ZodNumber, z.ZodString]>>;
            gpu: z.ZodDefault<z.ZodEnum<["none", "optional", "required"]>>;
            gpuBackend: z.ZodOptional<z.ZodString>;
            gpuMemoryBytes: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            gpu: "none" | "optional" | "required";
            cpu: number;
            memory: string | number;
            gpuBackend?: string | undefined;
            gpuMemoryBytes?: number | undefined;
        }, {
            gpu?: "none" | "optional" | "required" | undefined;
            cpu?: number | undefined;
            memory?: string | number | undefined;
            gpuBackend?: string | undefined;
            gpuMemoryBytes?: number | undefined;
        }>>;
        timeoutSec: z.ZodDefault<z.ZodNumber>;
        retry: z.ZodDefault<z.ZodObject<{
            maxAttempts: z.ZodDefault<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            maxAttempts: number;
        }, {
            maxAttempts?: number | undefined;
        }>>;
        priority: z.ZodDefault<z.ZodNumber>;
        input: z.ZodOptional<z.ZodString>;
        output: z.ZodOptional<z.ZodString>;
        entrypoint: z.ZodOptional<z.ZodString>;
        args: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        sharedArtifacts: z.ZodDefault<z.ZodArray<z.ZodObject<{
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
        }>, "many">>;
        tasks: z.ZodOptional<z.ZodArray<z.ZodObject<{
            taskId: z.ZodOptional<z.ZodString>;
            index: z.ZodNumber;
            name: z.ZodOptional<z.ZodString>;
            entrypoint: z.ZodString;
            args: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
            env: z.ZodDefault<z.ZodRecord<z.ZodString, z.ZodString>>;
            inputs: z.ZodDefault<z.ZodArray<z.ZodObject<{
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
            }>, "many">>;
            outputFilename: z.ZodDefault<z.ZodString>;
            metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, "strip", z.ZodTypeAny, {
            index: number;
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
            name?: string | undefined;
            taskId?: string | undefined;
            metadata?: Record<string, unknown> | undefined;
        }, {
            index: number;
            entrypoint: string;
            name?: string | undefined;
            taskId?: string | undefined;
            args?: string[] | undefined;
            env?: Record<string, string> | undefined;
            inputs?: {
                artifactId: string;
                filename: string;
                sha256: string;
                sizeBytes: number;
                shared?: boolean | undefined;
            }[] | undefined;
            outputFilename?: string | undefined;
            metadata?: Record<string, unknown> | undefined;
        }>, "many">>;
        aggregation: z.ZodOptional<z.ZodObject<{
            type: z.ZodDefault<z.ZodEnum<["none", "concat-npy-rows", "collect-json", "fedavg-json"]>>;
            outputFilename: z.ZodOptional<z.ZodString>;
            metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, "strip", z.ZodTypeAny, {
            type: "none" | "concat-npy-rows" | "collect-json" | "fedavg-json";
            outputFilename?: string | undefined;
            metadata?: Record<string, unknown> | undefined;
        }, {
            type?: "none" | "concat-npy-rows" | "collect-json" | "fedavg-json" | undefined;
            outputFilename?: string | undefined;
            metadata?: Record<string, unknown> | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        args: string[];
        priority: number;
        specVersion: 1;
        runtime: "python" | "wasm" | "container" | "gpu" | "pytorch" | "tensorflow" | "jax";
        execution: {
            strategy: "task-parallel" | "remote" | "data-parallel" | "model-parallel" | "pipeline-parallel";
            workers: number | "auto";
            partitions?: number | undefined;
        };
        resources: {
            gpu: "none" | "optional" | "required";
            cpu: number;
            memory: string | number;
            gpuBackend?: string | undefined;
            gpuMemoryBytes?: number | undefined;
        };
        timeoutSec: number;
        retry: {
            maxAttempts: number;
        };
        sharedArtifacts: {
            artifactId: string;
            filename: string;
            sha256: string;
            sizeBytes: number;
            shared?: boolean | undefined;
        }[];
        entrypoint?: string | undefined;
        scheduling?: {
            algorithm: "guided" | "fifo" | "priority" | "work-stealing";
            minChunkSize: number;
            factor: number;
            chunkSize?: number | undefined;
            maxChunkSize?: number | undefined;
            leaseTimeoutSec?: number | undefined;
        } | undefined;
        input?: string | undefined;
        output?: string | undefined;
        tasks?: {
            index: number;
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
            name?: string | undefined;
            taskId?: string | undefined;
            metadata?: Record<string, unknown> | undefined;
        }[] | undefined;
        aggregation?: {
            type: "none" | "concat-npy-rows" | "collect-json" | "fedavg-json";
            outputFilename?: string | undefined;
            metadata?: Record<string, unknown> | undefined;
        } | undefined;
    }, {
        name: string;
        runtime: "python" | "wasm" | "container" | "gpu" | "pytorch" | "tensorflow" | "jax";
        execution: {
            strategy: "task-parallel" | "remote" | "data-parallel" | "model-parallel" | "pipeline-parallel";
            workers?: number | "auto" | undefined;
            partitions?: number | undefined;
        };
        entrypoint?: string | undefined;
        args?: string[] | undefined;
        priority?: number | undefined;
        specVersion?: 1 | undefined;
        scheduling?: {
            algorithm?: "guided" | "fifo" | "priority" | "work-stealing" | undefined;
            chunkSize?: number | undefined;
            minChunkSize?: number | undefined;
            maxChunkSize?: number | undefined;
            factor?: number | undefined;
            leaseTimeoutSec?: number | undefined;
        } | undefined;
        resources?: {
            gpu?: "none" | "optional" | "required" | undefined;
            cpu?: number | undefined;
            memory?: string | number | undefined;
            gpuBackend?: string | undefined;
            gpuMemoryBytes?: number | undefined;
        } | undefined;
        timeoutSec?: number | undefined;
        retry?: {
            maxAttempts?: number | undefined;
        } | undefined;
        input?: string | undefined;
        output?: string | undefined;
        sharedArtifacts?: {
            artifactId: string;
            filename: string;
            sha256: string;
            sizeBytes: number;
            shared?: boolean | undefined;
        }[] | undefined;
        tasks?: {
            index: number;
            entrypoint: string;
            name?: string | undefined;
            taskId?: string | undefined;
            args?: string[] | undefined;
            env?: Record<string, string> | undefined;
            inputs?: {
                artifactId: string;
                filename: string;
                sha256: string;
                sizeBytes: number;
                shared?: boolean | undefined;
            }[] | undefined;
            outputFilename?: string | undefined;
            metadata?: Record<string, unknown> | undefined;
        }[] | undefined;
        aggregation?: {
            type?: "none" | "concat-npy-rows" | "collect-json" | "fedavg-json" | undefined;
            outputFilename?: string | undefined;
            metadata?: Record<string, unknown> | undefined;
        } | undefined;
    }>;
}, "strip", z.ZodTypeAny, {
    roomId: string;
    spec: {
        name: string;
        args: string[];
        priority: number;
        specVersion: 1;
        runtime: "python" | "wasm" | "container" | "gpu" | "pytorch" | "tensorflow" | "jax";
        execution: {
            strategy: "task-parallel" | "remote" | "data-parallel" | "model-parallel" | "pipeline-parallel";
            workers: number | "auto";
            partitions?: number | undefined;
        };
        resources: {
            gpu: "none" | "optional" | "required";
            cpu: number;
            memory: string | number;
            gpuBackend?: string | undefined;
            gpuMemoryBytes?: number | undefined;
        };
        timeoutSec: number;
        retry: {
            maxAttempts: number;
        };
        sharedArtifacts: {
            artifactId: string;
            filename: string;
            sha256: string;
            sizeBytes: number;
            shared?: boolean | undefined;
        }[];
        entrypoint?: string | undefined;
        scheduling?: {
            algorithm: "guided" | "fifo" | "priority" | "work-stealing";
            minChunkSize: number;
            factor: number;
            chunkSize?: number | undefined;
            maxChunkSize?: number | undefined;
            leaseTimeoutSec?: number | undefined;
        } | undefined;
        input?: string | undefined;
        output?: string | undefined;
        tasks?: {
            index: number;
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
            name?: string | undefined;
            taskId?: string | undefined;
            metadata?: Record<string, unknown> | undefined;
        }[] | undefined;
        aggregation?: {
            type: "none" | "concat-npy-rows" | "collect-json" | "fedavg-json";
            outputFilename?: string | undefined;
            metadata?: Record<string, unknown> | undefined;
        } | undefined;
    };
}, {
    roomId: string;
    spec: {
        name: string;
        runtime: "python" | "wasm" | "container" | "gpu" | "pytorch" | "tensorflow" | "jax";
        execution: {
            strategy: "task-parallel" | "remote" | "data-parallel" | "model-parallel" | "pipeline-parallel";
            workers?: number | "auto" | undefined;
            partitions?: number | undefined;
        };
        entrypoint?: string | undefined;
        args?: string[] | undefined;
        priority?: number | undefined;
        specVersion?: 1 | undefined;
        scheduling?: {
            algorithm?: "guided" | "fifo" | "priority" | "work-stealing" | undefined;
            chunkSize?: number | undefined;
            minChunkSize?: number | undefined;
            maxChunkSize?: number | undefined;
            factor?: number | undefined;
            leaseTimeoutSec?: number | undefined;
        } | undefined;
        resources?: {
            gpu?: "none" | "optional" | "required" | undefined;
            cpu?: number | undefined;
            memory?: string | number | undefined;
            gpuBackend?: string | undefined;
            gpuMemoryBytes?: number | undefined;
        } | undefined;
        timeoutSec?: number | undefined;
        retry?: {
            maxAttempts?: number | undefined;
        } | undefined;
        input?: string | undefined;
        output?: string | undefined;
        sharedArtifacts?: {
            artifactId: string;
            filename: string;
            sha256: string;
            sizeBytes: number;
            shared?: boolean | undefined;
        }[] | undefined;
        tasks?: {
            index: number;
            entrypoint: string;
            name?: string | undefined;
            taskId?: string | undefined;
            args?: string[] | undefined;
            env?: Record<string, string> | undefined;
            inputs?: {
                artifactId: string;
                filename: string;
                sha256: string;
                sizeBytes: number;
                shared?: boolean | undefined;
            }[] | undefined;
            outputFilename?: string | undefined;
            metadata?: Record<string, unknown> | undefined;
        }[] | undefined;
        aggregation?: {
            type?: "none" | "concat-npy-rows" | "collect-json" | "fedavg-json" | undefined;
            outputFilename?: string | undefined;
            metadata?: Record<string, unknown> | undefined;
        } | undefined;
    };
}>;
export declare const JobAcceptedPayloadSchema: z.ZodObject<{
    jobId: z.ZodString;
    roomId: z.ZodString;
    taskCount: z.ZodNumber;
    status: z.ZodString;
}, "strip", z.ZodTypeAny, {
    status: string;
    roomId: string;
    jobId: string;
    taskCount: number;
}, {
    status: string;
    roomId: string;
    jobId: string;
    taskCount: number;
}>;
export declare const JobCancelPayloadSchema: z.ZodObject<{
    jobId: z.ZodString;
    reason: z.ZodOptional<z.ZodString>;
    taskId: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    jobId: string;
    reason?: string | undefined;
    taskId?: string | undefined;
}, {
    jobId: string;
    reason?: string | undefined;
    taskId?: string | undefined;
}>;
export declare const JobCompletedPayloadSchema: z.ZodObject<{
    jobId: z.ZodString;
    roomId: z.ZodString;
    durationMs: z.ZodNumber;
    resultArtifactId: z.ZodOptional<z.ZodString>;
    outputs: z.ZodDefault<z.ZodArray<z.ZodObject<{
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
    }>, "many">>;
    summary: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, "strip", z.ZodTypeAny, {
    roomId: string;
    jobId: string;
    durationMs: number;
    outputs: {
        artifactId: string;
        filename: string;
        sha256: string;
        sizeBytes: number;
        shared?: boolean | undefined;
    }[];
    resultArtifactId?: string | undefined;
    summary?: Record<string, unknown> | undefined;
}, {
    roomId: string;
    jobId: string;
    durationMs: number;
    resultArtifactId?: string | undefined;
    outputs?: {
        artifactId: string;
        filename: string;
        sha256: string;
        sizeBytes: number;
        shared?: boolean | undefined;
    }[] | undefined;
    summary?: Record<string, unknown> | undefined;
}>;
export declare const JobFailedPayloadSchema: z.ZodObject<{
    jobId: z.ZodString;
    roomId: z.ZodString;
    code: z.ZodEnum<["NOT_IMPLEMENTED", "UNSUPPORTED_PROTOCOL_VERSION", "FRAME_TOO_LARGE", "INVALID_MESSAGE", "AUTH_FAILED", "INVALID_SIGNATURE", "ROOM_NOT_FOUND", "WORKER_NOT_FOUND", "JOB_NOT_FOUND", "NO_ELIGIBLE_WORKER", "TIMEOUT", "CANCELLED", "ARTIFACT_CORRUPT", "EXECUTION_FAILED", "INTERNAL_ERROR"]>;
    message: z.ZodString;
}, "strip", z.ZodTypeAny, {
    code: "NOT_IMPLEMENTED" | "UNSUPPORTED_PROTOCOL_VERSION" | "FRAME_TOO_LARGE" | "INVALID_MESSAGE" | "AUTH_FAILED" | "INVALID_SIGNATURE" | "ROOM_NOT_FOUND" | "WORKER_NOT_FOUND" | "JOB_NOT_FOUND" | "NO_ELIGIBLE_WORKER" | "TIMEOUT" | "CANCELLED" | "ARTIFACT_CORRUPT" | "EXECUTION_FAILED" | "INTERNAL_ERROR";
    message: string;
    roomId: string;
    jobId: string;
}, {
    code: "NOT_IMPLEMENTED" | "UNSUPPORTED_PROTOCOL_VERSION" | "FRAME_TOO_LARGE" | "INVALID_MESSAGE" | "AUTH_FAILED" | "INVALID_SIGNATURE" | "ROOM_NOT_FOUND" | "WORKER_NOT_FOUND" | "JOB_NOT_FOUND" | "NO_ELIGIBLE_WORKER" | "TIMEOUT" | "CANCELLED" | "ARTIFACT_CORRUPT" | "EXECUTION_FAILED" | "INTERNAL_ERROR";
    message: string;
    roomId: string;
    jobId: string;
}>;
export declare const JobLogPayloadSchema: z.ZodObject<{
    jobId: z.ZodString;
    taskId: z.ZodString;
    workerId: z.ZodString;
    stream: z.ZodEnum<["stdout", "stderr", "system"]>;
    line: z.ZodString;
    ts: z.ZodNumber;
}, "strip", z.ZodTypeAny, {
    workerId: string;
    taskId: string;
    jobId: string;
    stream: "stdout" | "stderr" | "system";
    line: string;
    ts: number;
}, {
    workerId: string;
    taskId: string;
    jobId: string;
    stream: "stdout" | "stderr" | "system";
    line: string;
    ts: number;
}>;
//# sourceMappingURL=job.d.ts.map