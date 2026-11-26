import { z } from "zod";
export declare const PROTOCOL_VERSION: 1;
export declare const SUPPORTED_PROTOCOL_VERSIONS: readonly [1];
export declare const MAX_CONTROL_FRAME_BYTES: number;
export declare const SUPPORTED_RUNTIMES: readonly ["python", "wasm", "container"];
export declare const ALL_RUNTIMES: readonly ["python", "container", "wasm", "gpu", "pytorch", "tensorflow", "jax"];
export declare const SUPPORTED_STRATEGIES: readonly ["task-parallel", "remote"];
export declare const ALL_STRATEGIES: readonly ["task-parallel", "remote", "data-parallel", "model-parallel", "pipeline-parallel"];
export declare const RuntimeSchema: z.ZodEnum<["python", "container", "wasm", "gpu", "pytorch", "tensorflow", "jax"]>;
export declare const ExecutionStrategySchema: z.ZodEnum<["task-parallel", "remote", "data-parallel", "model-parallel", "pipeline-parallel"]>;
export declare const GpuRequirementSchema: z.ZodEnum<["none", "optional", "required"]>;
export declare const WorkerStatusEnumSchema: z.ZodEnum<["online", "busy", "offline"]>;
export declare const MemorySpecSchema: z.ZodUnion<[z.ZodNumber, z.ZodString]>;
export declare function parseMemoryBytes(spec: string | number): number;
export declare const GpuInfoSchema: z.ZodObject<{
    vendor: z.ZodString;
    model: z.ZodString;
    memoryTotal: z.ZodNumber;
    memoryAvailable: z.ZodNumber;
    utilization: z.ZodOptional<z.ZodNumber>;
    supportedBackends: z.ZodArray<z.ZodString, "many">;
}, "strip", z.ZodTypeAny, {
    vendor: string;
    model: string;
    memoryTotal: number;
    memoryAvailable: number;
    supportedBackends: string[];
    utilization?: number | undefined;
}, {
    vendor: string;
    model: string;
    memoryTotal: number;
    memoryAvailable: number;
    supportedBackends: string[];
    utilization?: number | undefined;
}>;
export declare const WorkerLimitsSchema: z.ZodObject<{
    cpuLimitPercent: z.ZodOptional<z.ZodNumber>;
    memoryLimitBytes: z.ZodOptional<z.ZodNumber>;
    gpuEnabled: z.ZodDefault<z.ZodBoolean>;
}, "strip", z.ZodTypeAny, {
    gpuEnabled: boolean;
    cpuLimitPercent?: number | undefined;
    memoryLimitBytes?: number | undefined;
}, {
    cpuLimitPercent?: number | undefined;
    memoryLimitBytes?: number | undefined;
    gpuEnabled?: boolean | undefined;
}>;
export declare const HostProcessInfoSchema: z.ZodObject<{
    pid: z.ZodNumber;
    name: z.ZodString;
    cpuPct: z.ZodOptional<z.ZodNumber>;
    memoryMb: z.ZodOptional<z.ZodNumber>;
    role: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    pid: number;
    name: string;
    cpuPct?: number | undefined;
    memoryMb?: number | undefined;
    role?: string | undefined;
}, {
    pid: number;
    name: string;
    cpuPct?: number | undefined;
    memoryMb?: number | undefined;
    role?: string | undefined;
}>;
export declare const HostServiceInfoSchema: z.ZodObject<{
    name: z.ZodString;
    status: z.ZodEnum<["running", "ready", "stopped"]>;
    detail: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    status: "running" | "ready" | "stopped";
    name: string;
    detail?: string | undefined;
}, {
    status: "running" | "ready" | "stopped";
    name: string;
    detail?: string | undefined;
}>;
export declare const GpuAdapterTelemetrySchema: z.ZodObject<{
    name: z.ZodString;
    kind: z.ZodEnum<["integrated", "dedicated", "virtual"]>;
    utilizationPct: z.ZodOptional<z.ZodNumber>;
    vramUsedMb: z.ZodOptional<z.ZodNumber>;
    vramTotalMb: z.ZodOptional<z.ZodNumber>;
    sharedUsedMb: z.ZodOptional<z.ZodNumber>;
    temperatureC: z.ZodOptional<z.ZodNumber>;
    driverVersion: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    name: string;
    kind: "integrated" | "dedicated" | "virtual";
    utilizationPct?: number | undefined;
    vramUsedMb?: number | undefined;
    vramTotalMb?: number | undefined;
    sharedUsedMb?: number | undefined;
    temperatureC?: number | undefined;
    driverVersion?: string | undefined;
}, {
    name: string;
    kind: "integrated" | "dedicated" | "virtual";
    utilizationPct?: number | undefined;
    vramUsedMb?: number | undefined;
    vramTotalMb?: number | undefined;
    sharedUsedMb?: number | undefined;
    temperatureC?: number | undefined;
    driverVersion?: string | undefined;
}>;
export declare const NetworkTelemetrySchema: z.ZodObject<{
    adapterName: z.ZodOptional<z.ZodString>;
    connectionType: z.ZodOptional<z.ZodEnum<["wifi", "ethernet", "other"]>>;
    ssid: z.ZodOptional<z.ZodString>;
    radioType: z.ZodOptional<z.ZodString>;
    signalPct: z.ZodOptional<z.ZodNumber>;
    linkSpeedMbps: z.ZodOptional<z.ZodNumber>;
    rxKbps: z.ZodOptional<z.ZodNumber>;
    txKbps: z.ZodOptional<z.ZodNumber>;
    totalRxBytes: z.ZodOptional<z.ZodNumber>;
    totalTxBytes: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    adapterName?: string | undefined;
    connectionType?: "wifi" | "ethernet" | "other" | undefined;
    ssid?: string | undefined;
    radioType?: string | undefined;
    signalPct?: number | undefined;
    linkSpeedMbps?: number | undefined;
    rxKbps?: number | undefined;
    txKbps?: number | undefined;
    totalRxBytes?: number | undefined;
    totalTxBytes?: number | undefined;
}, {
    adapterName?: string | undefined;
    connectionType?: "wifi" | "ethernet" | "other" | undefined;
    ssid?: string | undefined;
    radioType?: string | undefined;
    signalPct?: number | undefined;
    linkSpeedMbps?: number | undefined;
    rxKbps?: number | undefined;
    txKbps?: number | undefined;
    totalRxBytes?: number | undefined;
    totalTxBytes?: number | undefined;
}>;
export declare const DiskTelemetrySchema: z.ZodObject<{
    activePct: z.ZodOptional<z.ZodNumber>;
    readKbps: z.ZodOptional<z.ZodNumber>;
    writeKbps: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    activePct?: number | undefined;
    readKbps?: number | undefined;
    writeKbps?: number | undefined;
}, {
    activePct?: number | undefined;
    readKbps?: number | undefined;
    writeKbps?: number | undefined;
}>;
export declare const TaskManagerDetailsSchema: z.ZodObject<{
    cpuClockMhz: z.ZodOptional<z.ZodNumber>;
    cpuMaxClockMhz: z.ZodOptional<z.ZodNumber>;
    processCount: z.ZodOptional<z.ZodNumber>;
    threadCount: z.ZodOptional<z.ZodNumber>;
    handleCount: z.ZodOptional<z.ZodNumber>;
    committedBytes: z.ZodOptional<z.ZodNumber>;
    commitLimitBytes: z.ZodOptional<z.ZodNumber>;
}, "strip", z.ZodTypeAny, {
    cpuClockMhz?: number | undefined;
    cpuMaxClockMhz?: number | undefined;
    processCount?: number | undefined;
    threadCount?: number | undefined;
    handleCount?: number | undefined;
    committedBytes?: number | undefined;
    commitLimitBytes?: number | undefined;
}, {
    cpuClockMhz?: number | undefined;
    cpuMaxClockMhz?: number | undefined;
    processCount?: number | undefined;
    threadCount?: number | undefined;
    handleCount?: number | undefined;
    committedBytes?: number | undefined;
    commitLimitBytes?: number | undefined;
}>;
export declare const SystemTelemetrySchema: z.ZodObject<{
    uptimeSec: z.ZodOptional<z.ZodNumber>;
    loadAvg: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
    processes: z.ZodOptional<z.ZodArray<z.ZodObject<{
        pid: z.ZodNumber;
        name: z.ZodString;
        cpuPct: z.ZodOptional<z.ZodNumber>;
        memoryMb: z.ZodOptional<z.ZodNumber>;
        role: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        pid: number;
        name: string;
        cpuPct?: number | undefined;
        memoryMb?: number | undefined;
        role?: string | undefined;
    }, {
        pid: number;
        name: string;
        cpuPct?: number | undefined;
        memoryMb?: number | undefined;
        role?: string | undefined;
    }>, "many">>;
    services: z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        status: z.ZodEnum<["running", "ready", "stopped"]>;
        detail: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        status: "running" | "ready" | "stopped";
        name: string;
        detail?: string | undefined;
    }, {
        status: "running" | "ready" | "stopped";
        name: string;
        detail?: string | undefined;
    }>, "many">>;
    gpuAdapters: z.ZodOptional<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        kind: z.ZodEnum<["integrated", "dedicated", "virtual"]>;
        utilizationPct: z.ZodOptional<z.ZodNumber>;
        vramUsedMb: z.ZodOptional<z.ZodNumber>;
        vramTotalMb: z.ZodOptional<z.ZodNumber>;
        sharedUsedMb: z.ZodOptional<z.ZodNumber>;
        temperatureC: z.ZodOptional<z.ZodNumber>;
        driverVersion: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        name: string;
        kind: "integrated" | "dedicated" | "virtual";
        utilizationPct?: number | undefined;
        vramUsedMb?: number | undefined;
        vramTotalMb?: number | undefined;
        sharedUsedMb?: number | undefined;
        temperatureC?: number | undefined;
        driverVersion?: string | undefined;
    }, {
        name: string;
        kind: "integrated" | "dedicated" | "virtual";
        utilizationPct?: number | undefined;
        vramUsedMb?: number | undefined;
        vramTotalMb?: number | undefined;
        sharedUsedMb?: number | undefined;
        temperatureC?: number | undefined;
        driverVersion?: string | undefined;
    }>, "many">>;
    network: z.ZodOptional<z.ZodObject<{
        adapterName: z.ZodOptional<z.ZodString>;
        connectionType: z.ZodOptional<z.ZodEnum<["wifi", "ethernet", "other"]>>;
        ssid: z.ZodOptional<z.ZodString>;
        radioType: z.ZodOptional<z.ZodString>;
        signalPct: z.ZodOptional<z.ZodNumber>;
        linkSpeedMbps: z.ZodOptional<z.ZodNumber>;
        rxKbps: z.ZodOptional<z.ZodNumber>;
        txKbps: z.ZodOptional<z.ZodNumber>;
        totalRxBytes: z.ZodOptional<z.ZodNumber>;
        totalTxBytes: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        adapterName?: string | undefined;
        connectionType?: "wifi" | "ethernet" | "other" | undefined;
        ssid?: string | undefined;
        radioType?: string | undefined;
        signalPct?: number | undefined;
        linkSpeedMbps?: number | undefined;
        rxKbps?: number | undefined;
        txKbps?: number | undefined;
        totalRxBytes?: number | undefined;
        totalTxBytes?: number | undefined;
    }, {
        adapterName?: string | undefined;
        connectionType?: "wifi" | "ethernet" | "other" | undefined;
        ssid?: string | undefined;
        radioType?: string | undefined;
        signalPct?: number | undefined;
        linkSpeedMbps?: number | undefined;
        rxKbps?: number | undefined;
        txKbps?: number | undefined;
        totalRxBytes?: number | undefined;
        totalTxBytes?: number | undefined;
    }>>;
    disk: z.ZodOptional<z.ZodObject<{
        activePct: z.ZodOptional<z.ZodNumber>;
        readKbps: z.ZodOptional<z.ZodNumber>;
        writeKbps: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        activePct?: number | undefined;
        readKbps?: number | undefined;
        writeKbps?: number | undefined;
    }, {
        activePct?: number | undefined;
        readKbps?: number | undefined;
        writeKbps?: number | undefined;
    }>>;
    taskManager: z.ZodOptional<z.ZodObject<{
        cpuClockMhz: z.ZodOptional<z.ZodNumber>;
        cpuMaxClockMhz: z.ZodOptional<z.ZodNumber>;
        processCount: z.ZodOptional<z.ZodNumber>;
        threadCount: z.ZodOptional<z.ZodNumber>;
        handleCount: z.ZodOptional<z.ZodNumber>;
        committedBytes: z.ZodOptional<z.ZodNumber>;
        commitLimitBytes: z.ZodOptional<z.ZodNumber>;
    }, "strip", z.ZodTypeAny, {
        cpuClockMhz?: number | undefined;
        cpuMaxClockMhz?: number | undefined;
        processCount?: number | undefined;
        threadCount?: number | undefined;
        handleCount?: number | undefined;
        committedBytes?: number | undefined;
        commitLimitBytes?: number | undefined;
    }, {
        cpuClockMhz?: number | undefined;
        cpuMaxClockMhz?: number | undefined;
        processCount?: number | undefined;
        threadCount?: number | undefined;
        handleCount?: number | undefined;
        committedBytes?: number | undefined;
        commitLimitBytes?: number | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    uptimeSec?: number | undefined;
    loadAvg?: number[] | undefined;
    processes?: {
        pid: number;
        name: string;
        cpuPct?: number | undefined;
        memoryMb?: number | undefined;
        role?: string | undefined;
    }[] | undefined;
    services?: {
        status: "running" | "ready" | "stopped";
        name: string;
        detail?: string | undefined;
    }[] | undefined;
    gpuAdapters?: {
        name: string;
        kind: "integrated" | "dedicated" | "virtual";
        utilizationPct?: number | undefined;
        vramUsedMb?: number | undefined;
        vramTotalMb?: number | undefined;
        sharedUsedMb?: number | undefined;
        temperatureC?: number | undefined;
        driverVersion?: string | undefined;
    }[] | undefined;
    network?: {
        adapterName?: string | undefined;
        connectionType?: "wifi" | "ethernet" | "other" | undefined;
        ssid?: string | undefined;
        radioType?: string | undefined;
        signalPct?: number | undefined;
        linkSpeedMbps?: number | undefined;
        rxKbps?: number | undefined;
        txKbps?: number | undefined;
        totalRxBytes?: number | undefined;
        totalTxBytes?: number | undefined;
    } | undefined;
    disk?: {
        activePct?: number | undefined;
        readKbps?: number | undefined;
        writeKbps?: number | undefined;
    } | undefined;
    taskManager?: {
        cpuClockMhz?: number | undefined;
        cpuMaxClockMhz?: number | undefined;
        processCount?: number | undefined;
        threadCount?: number | undefined;
        handleCount?: number | undefined;
        committedBytes?: number | undefined;
        commitLimitBytes?: number | undefined;
    } | undefined;
}, {
    uptimeSec?: number | undefined;
    loadAvg?: number[] | undefined;
    processes?: {
        pid: number;
        name: string;
        cpuPct?: number | undefined;
        memoryMb?: number | undefined;
        role?: string | undefined;
    }[] | undefined;
    services?: {
        status: "running" | "ready" | "stopped";
        name: string;
        detail?: string | undefined;
    }[] | undefined;
    gpuAdapters?: {
        name: string;
        kind: "integrated" | "dedicated" | "virtual";
        utilizationPct?: number | undefined;
        vramUsedMb?: number | undefined;
        vramTotalMb?: number | undefined;
        sharedUsedMb?: number | undefined;
        temperatureC?: number | undefined;
        driverVersion?: string | undefined;
    }[] | undefined;
    network?: {
        adapterName?: string | undefined;
        connectionType?: "wifi" | "ethernet" | "other" | undefined;
        ssid?: string | undefined;
        radioType?: string | undefined;
        signalPct?: number | undefined;
        linkSpeedMbps?: number | undefined;
        rxKbps?: number | undefined;
        txKbps?: number | undefined;
        totalRxBytes?: number | undefined;
        totalTxBytes?: number | undefined;
    } | undefined;
    disk?: {
        activePct?: number | undefined;
        readKbps?: number | undefined;
        writeKbps?: number | undefined;
    } | undefined;
    taskManager?: {
        cpuClockMhz?: number | undefined;
        cpuMaxClockMhz?: number | undefined;
        processCount?: number | undefined;
        threadCount?: number | undefined;
        handleCount?: number | undefined;
        committedBytes?: number | undefined;
        commitLimitBytes?: number | undefined;
    } | undefined;
}>;
export declare const WorkerCapabilitiesSchema: z.ZodObject<{
    workerId: z.ZodString;
    hostname: z.ZodString;
    operatingSystem: z.ZodString;
    architecture: z.ZodString;
    cpu: z.ZodObject<{
        model: z.ZodString;
        cores: z.ZodNumber;
        utilization: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        model: string;
        utilization: number;
        cores: number;
    }, {
        model: string;
        utilization: number;
        cores: number;
    }>;
    memory: z.ZodObject<{
        total: z.ZodNumber;
        available: z.ZodNumber;
        utilization: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        utilization: number;
        total: number;
        available: number;
    }, {
        utilization: number;
        total: number;
        available: number;
    }>;
    gpus: z.ZodArray<z.ZodObject<{
        vendor: z.ZodString;
        model: z.ZodString;
        memoryTotal: z.ZodNumber;
        memoryAvailable: z.ZodNumber;
        utilization: z.ZodOptional<z.ZodNumber>;
        supportedBackends: z.ZodArray<z.ZodString, "many">;
    }, "strip", z.ZodTypeAny, {
        vendor: string;
        model: string;
        memoryTotal: number;
        memoryAvailable: number;
        supportedBackends: string[];
        utilization?: number | undefined;
    }, {
        vendor: string;
        model: string;
        memoryTotal: number;
        memoryAvailable: number;
        supportedBackends: string[];
        utilization?: number | undefined;
    }>, "many">;
    supportedRuntimes: z.ZodArray<z.ZodString, "many">;
    status: z.ZodEnum<["online", "busy", "offline"]>;
    limits: z.ZodOptional<z.ZodObject<{
        cpuLimitPercent: z.ZodOptional<z.ZodNumber>;
        memoryLimitBytes: z.ZodOptional<z.ZodNumber>;
        gpuEnabled: z.ZodDefault<z.ZodBoolean>;
    }, "strip", z.ZodTypeAny, {
        gpuEnabled: boolean;
        cpuLimitPercent?: number | undefined;
        memoryLimitBytes?: number | undefined;
    }, {
        cpuLimitPercent?: number | undefined;
        memoryLimitBytes?: number | undefined;
        gpuEnabled?: boolean | undefined;
    }>>;
    systemTelemetry: z.ZodOptional<z.ZodObject<{
        uptimeSec: z.ZodOptional<z.ZodNumber>;
        loadAvg: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        processes: z.ZodOptional<z.ZodArray<z.ZodObject<{
            pid: z.ZodNumber;
            name: z.ZodString;
            cpuPct: z.ZodOptional<z.ZodNumber>;
            memoryMb: z.ZodOptional<z.ZodNumber>;
            role: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            pid: number;
            name: string;
            cpuPct?: number | undefined;
            memoryMb?: number | undefined;
            role?: string | undefined;
        }, {
            pid: number;
            name: string;
            cpuPct?: number | undefined;
            memoryMb?: number | undefined;
            role?: string | undefined;
        }>, "many">>;
        services: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            status: z.ZodEnum<["running", "ready", "stopped"]>;
            detail: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            status: "running" | "ready" | "stopped";
            name: string;
            detail?: string | undefined;
        }, {
            status: "running" | "ready" | "stopped";
            name: string;
            detail?: string | undefined;
        }>, "many">>;
        gpuAdapters: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            kind: z.ZodEnum<["integrated", "dedicated", "virtual"]>;
            utilizationPct: z.ZodOptional<z.ZodNumber>;
            vramUsedMb: z.ZodOptional<z.ZodNumber>;
            vramTotalMb: z.ZodOptional<z.ZodNumber>;
            sharedUsedMb: z.ZodOptional<z.ZodNumber>;
            temperatureC: z.ZodOptional<z.ZodNumber>;
            driverVersion: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            kind: "integrated" | "dedicated" | "virtual";
            utilizationPct?: number | undefined;
            vramUsedMb?: number | undefined;
            vramTotalMb?: number | undefined;
            sharedUsedMb?: number | undefined;
            temperatureC?: number | undefined;
            driverVersion?: string | undefined;
        }, {
            name: string;
            kind: "integrated" | "dedicated" | "virtual";
            utilizationPct?: number | undefined;
            vramUsedMb?: number | undefined;
            vramTotalMb?: number | undefined;
            sharedUsedMb?: number | undefined;
            temperatureC?: number | undefined;
            driverVersion?: string | undefined;
        }>, "many">>;
        network: z.ZodOptional<z.ZodObject<{
            adapterName: z.ZodOptional<z.ZodString>;
            connectionType: z.ZodOptional<z.ZodEnum<["wifi", "ethernet", "other"]>>;
            ssid: z.ZodOptional<z.ZodString>;
            radioType: z.ZodOptional<z.ZodString>;
            signalPct: z.ZodOptional<z.ZodNumber>;
            linkSpeedMbps: z.ZodOptional<z.ZodNumber>;
            rxKbps: z.ZodOptional<z.ZodNumber>;
            txKbps: z.ZodOptional<z.ZodNumber>;
            totalRxBytes: z.ZodOptional<z.ZodNumber>;
            totalTxBytes: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            adapterName?: string | undefined;
            connectionType?: "wifi" | "ethernet" | "other" | undefined;
            ssid?: string | undefined;
            radioType?: string | undefined;
            signalPct?: number | undefined;
            linkSpeedMbps?: number | undefined;
            rxKbps?: number | undefined;
            txKbps?: number | undefined;
            totalRxBytes?: number | undefined;
            totalTxBytes?: number | undefined;
        }, {
            adapterName?: string | undefined;
            connectionType?: "wifi" | "ethernet" | "other" | undefined;
            ssid?: string | undefined;
            radioType?: string | undefined;
            signalPct?: number | undefined;
            linkSpeedMbps?: number | undefined;
            rxKbps?: number | undefined;
            txKbps?: number | undefined;
            totalRxBytes?: number | undefined;
            totalTxBytes?: number | undefined;
        }>>;
        disk: z.ZodOptional<z.ZodObject<{
            activePct: z.ZodOptional<z.ZodNumber>;
            readKbps: z.ZodOptional<z.ZodNumber>;
            writeKbps: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            activePct?: number | undefined;
            readKbps?: number | undefined;
            writeKbps?: number | undefined;
        }, {
            activePct?: number | undefined;
            readKbps?: number | undefined;
            writeKbps?: number | undefined;
        }>>;
        taskManager: z.ZodOptional<z.ZodObject<{
            cpuClockMhz: z.ZodOptional<z.ZodNumber>;
            cpuMaxClockMhz: z.ZodOptional<z.ZodNumber>;
            processCount: z.ZodOptional<z.ZodNumber>;
            threadCount: z.ZodOptional<z.ZodNumber>;
            handleCount: z.ZodOptional<z.ZodNumber>;
            committedBytes: z.ZodOptional<z.ZodNumber>;
            commitLimitBytes: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            cpuClockMhz?: number | undefined;
            cpuMaxClockMhz?: number | undefined;
            processCount?: number | undefined;
            threadCount?: number | undefined;
            handleCount?: number | undefined;
            committedBytes?: number | undefined;
            commitLimitBytes?: number | undefined;
        }, {
            cpuClockMhz?: number | undefined;
            cpuMaxClockMhz?: number | undefined;
            processCount?: number | undefined;
            threadCount?: number | undefined;
            handleCount?: number | undefined;
            committedBytes?: number | undefined;
            commitLimitBytes?: number | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        uptimeSec?: number | undefined;
        loadAvg?: number[] | undefined;
        processes?: {
            pid: number;
            name: string;
            cpuPct?: number | undefined;
            memoryMb?: number | undefined;
            role?: string | undefined;
        }[] | undefined;
        services?: {
            status: "running" | "ready" | "stopped";
            name: string;
            detail?: string | undefined;
        }[] | undefined;
        gpuAdapters?: {
            name: string;
            kind: "integrated" | "dedicated" | "virtual";
            utilizationPct?: number | undefined;
            vramUsedMb?: number | undefined;
            vramTotalMb?: number | undefined;
            sharedUsedMb?: number | undefined;
            temperatureC?: number | undefined;
            driverVersion?: string | undefined;
        }[] | undefined;
        network?: {
            adapterName?: string | undefined;
            connectionType?: "wifi" | "ethernet" | "other" | undefined;
            ssid?: string | undefined;
            radioType?: string | undefined;
            signalPct?: number | undefined;
            linkSpeedMbps?: number | undefined;
            rxKbps?: number | undefined;
            txKbps?: number | undefined;
            totalRxBytes?: number | undefined;
            totalTxBytes?: number | undefined;
        } | undefined;
        disk?: {
            activePct?: number | undefined;
            readKbps?: number | undefined;
            writeKbps?: number | undefined;
        } | undefined;
        taskManager?: {
            cpuClockMhz?: number | undefined;
            cpuMaxClockMhz?: number | undefined;
            processCount?: number | undefined;
            threadCount?: number | undefined;
            handleCount?: number | undefined;
            committedBytes?: number | undefined;
            commitLimitBytes?: number | undefined;
        } | undefined;
    }, {
        uptimeSec?: number | undefined;
        loadAvg?: number[] | undefined;
        processes?: {
            pid: number;
            name: string;
            cpuPct?: number | undefined;
            memoryMb?: number | undefined;
            role?: string | undefined;
        }[] | undefined;
        services?: {
            status: "running" | "ready" | "stopped";
            name: string;
            detail?: string | undefined;
        }[] | undefined;
        gpuAdapters?: {
            name: string;
            kind: "integrated" | "dedicated" | "virtual";
            utilizationPct?: number | undefined;
            vramUsedMb?: number | undefined;
            vramTotalMb?: number | undefined;
            sharedUsedMb?: number | undefined;
            temperatureC?: number | undefined;
            driverVersion?: string | undefined;
        }[] | undefined;
        network?: {
            adapterName?: string | undefined;
            connectionType?: "wifi" | "ethernet" | "other" | undefined;
            ssid?: string | undefined;
            radioType?: string | undefined;
            signalPct?: number | undefined;
            linkSpeedMbps?: number | undefined;
            rxKbps?: number | undefined;
            txKbps?: number | undefined;
            totalRxBytes?: number | undefined;
            totalTxBytes?: number | undefined;
        } | undefined;
        disk?: {
            activePct?: number | undefined;
            readKbps?: number | undefined;
            writeKbps?: number | undefined;
        } | undefined;
        taskManager?: {
            cpuClockMhz?: number | undefined;
            cpuMaxClockMhz?: number | undefined;
            processCount?: number | undefined;
            threadCount?: number | undefined;
            handleCount?: number | undefined;
            committedBytes?: number | undefined;
            commitLimitBytes?: number | undefined;
        } | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    status: "online" | "busy" | "offline";
    workerId: string;
    hostname: string;
    operatingSystem: string;
    architecture: string;
    cpu: {
        model: string;
        utilization: number;
        cores: number;
    };
    memory: {
        utilization: number;
        total: number;
        available: number;
    };
    gpus: {
        vendor: string;
        model: string;
        memoryTotal: number;
        memoryAvailable: number;
        supportedBackends: string[];
        utilization?: number | undefined;
    }[];
    supportedRuntimes: string[];
    limits?: {
        gpuEnabled: boolean;
        cpuLimitPercent?: number | undefined;
        memoryLimitBytes?: number | undefined;
    } | undefined;
    systemTelemetry?: {
        uptimeSec?: number | undefined;
        loadAvg?: number[] | undefined;
        processes?: {
            pid: number;
            name: string;
            cpuPct?: number | undefined;
            memoryMb?: number | undefined;
            role?: string | undefined;
        }[] | undefined;
        services?: {
            status: "running" | "ready" | "stopped";
            name: string;
            detail?: string | undefined;
        }[] | undefined;
        gpuAdapters?: {
            name: string;
            kind: "integrated" | "dedicated" | "virtual";
            utilizationPct?: number | undefined;
            vramUsedMb?: number | undefined;
            vramTotalMb?: number | undefined;
            sharedUsedMb?: number | undefined;
            temperatureC?: number | undefined;
            driverVersion?: string | undefined;
        }[] | undefined;
        network?: {
            adapterName?: string | undefined;
            connectionType?: "wifi" | "ethernet" | "other" | undefined;
            ssid?: string | undefined;
            radioType?: string | undefined;
            signalPct?: number | undefined;
            linkSpeedMbps?: number | undefined;
            rxKbps?: number | undefined;
            txKbps?: number | undefined;
            totalRxBytes?: number | undefined;
            totalTxBytes?: number | undefined;
        } | undefined;
        disk?: {
            activePct?: number | undefined;
            readKbps?: number | undefined;
            writeKbps?: number | undefined;
        } | undefined;
        taskManager?: {
            cpuClockMhz?: number | undefined;
            cpuMaxClockMhz?: number | undefined;
            processCount?: number | undefined;
            threadCount?: number | undefined;
            handleCount?: number | undefined;
            committedBytes?: number | undefined;
            commitLimitBytes?: number | undefined;
        } | undefined;
    } | undefined;
}, {
    status: "online" | "busy" | "offline";
    workerId: string;
    hostname: string;
    operatingSystem: string;
    architecture: string;
    cpu: {
        model: string;
        utilization: number;
        cores: number;
    };
    memory: {
        utilization: number;
        total: number;
        available: number;
    };
    gpus: {
        vendor: string;
        model: string;
        memoryTotal: number;
        memoryAvailable: number;
        supportedBackends: string[];
        utilization?: number | undefined;
    }[];
    supportedRuntimes: string[];
    limits?: {
        cpuLimitPercent?: number | undefined;
        memoryLimitBytes?: number | undefined;
        gpuEnabled?: boolean | undefined;
    } | undefined;
    systemTelemetry?: {
        uptimeSec?: number | undefined;
        loadAvg?: number[] | undefined;
        processes?: {
            pid: number;
            name: string;
            cpuPct?: number | undefined;
            memoryMb?: number | undefined;
            role?: string | undefined;
        }[] | undefined;
        services?: {
            status: "running" | "ready" | "stopped";
            name: string;
            detail?: string | undefined;
        }[] | undefined;
        gpuAdapters?: {
            name: string;
            kind: "integrated" | "dedicated" | "virtual";
            utilizationPct?: number | undefined;
            vramUsedMb?: number | undefined;
            vramTotalMb?: number | undefined;
            sharedUsedMb?: number | undefined;
            temperatureC?: number | undefined;
            driverVersion?: string | undefined;
        }[] | undefined;
        network?: {
            adapterName?: string | undefined;
            connectionType?: "wifi" | "ethernet" | "other" | undefined;
            ssid?: string | undefined;
            radioType?: string | undefined;
            signalPct?: number | undefined;
            linkSpeedMbps?: number | undefined;
            rxKbps?: number | undefined;
            txKbps?: number | undefined;
            totalRxBytes?: number | undefined;
            totalTxBytes?: number | undefined;
        } | undefined;
        disk?: {
            activePct?: number | undefined;
            readKbps?: number | undefined;
            writeKbps?: number | undefined;
        } | undefined;
        taskManager?: {
            cpuClockMhz?: number | undefined;
            cpuMaxClockMhz?: number | undefined;
            processCount?: number | undefined;
            threadCount?: number | undefined;
            handleCount?: number | undefined;
            committedBytes?: number | undefined;
            commitLimitBytes?: number | undefined;
        } | undefined;
    } | undefined;
}>;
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
    type: z.ZodDefault<z.ZodEnum<["none", "concat-npy-rows", "collect-json"]>>;
    outputFilename: z.ZodOptional<z.ZodString>;
    metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, "strip", z.ZodTypeAny, {
    type: "none" | "concat-npy-rows" | "collect-json";
    outputFilename?: string | undefined;
    metadata?: Record<string, unknown> | undefined;
}, {
    type?: "none" | "concat-npy-rows" | "collect-json" | undefined;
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
        type: z.ZodDefault<z.ZodEnum<["none", "concat-npy-rows", "collect-json"]>>;
        outputFilename: z.ZodOptional<z.ZodString>;
        metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, "strip", z.ZodTypeAny, {
        type: "none" | "concat-npy-rows" | "collect-json";
        outputFilename?: string | undefined;
        metadata?: Record<string, unknown> | undefined;
    }, {
        type?: "none" | "concat-npy-rows" | "collect-json" | undefined;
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
        type: "none" | "concat-npy-rows" | "collect-json";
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
        type?: "none" | "concat-npy-rows" | "collect-json" | undefined;
        outputFilename?: string | undefined;
        metadata?: Record<string, unknown> | undefined;
    } | undefined;
}>;
export declare const ErrorCodeSchema: z.ZodEnum<["NOT_IMPLEMENTED", "UNSUPPORTED_PROTOCOL_VERSION", "FRAME_TOO_LARGE", "INVALID_MESSAGE", "AUTH_FAILED", "INVALID_SIGNATURE", "ROOM_NOT_FOUND", "WORKER_NOT_FOUND", "JOB_NOT_FOUND", "NO_ELIGIBLE_WORKER", "TIMEOUT", "CANCELLED", "ARTIFACT_CORRUPT", "EXECUTION_FAILED", "INTERNAL_ERROR"]>;
export declare const MessageTypeSchema: z.ZodEnum<["worker.register", "worker.heartbeat", "worker.status", "job.submit", "job.accepted", "job.cancel", "job.completed", "job.failed", "job.log", "task.assign", "task.started", "task.progress", "task.completed", "task.failed", "task.cancel", "task.pull", "task.yield", "artifact.request", "artifact.response", "error", "ack"]>;
export declare const MessageEnvelopeSchema: z.ZodObject<{
    v: z.ZodNumber;
    id: z.ZodString;
    ts: z.ZodNumber;
    from: z.ZodString;
    type: z.ZodEnum<["worker.register", "worker.heartbeat", "worker.status", "job.submit", "job.accepted", "job.cancel", "job.completed", "job.failed", "job.log", "task.assign", "task.started", "task.progress", "task.completed", "task.failed", "task.cancel", "task.pull", "task.yield", "artifact.request", "artifact.response", "error", "ack"]>;
    payload: z.ZodRecord<z.ZodString, z.ZodUnknown>;
}, "strip", z.ZodTypeAny, {
    type: "worker.register" | "worker.heartbeat" | "worker.status" | "job.submit" | "job.accepted" | "job.cancel" | "job.completed" | "job.failed" | "job.log" | "task.assign" | "task.started" | "task.progress" | "task.completed" | "task.failed" | "task.cancel" | "task.pull" | "task.yield" | "artifact.request" | "artifact.response" | "error" | "ack";
    v: number;
    id: string;
    ts: number;
    from: string;
    payload: Record<string, unknown>;
}, {
    type: "worker.register" | "worker.heartbeat" | "worker.status" | "job.submit" | "job.accepted" | "job.cancel" | "job.completed" | "job.failed" | "job.log" | "task.assign" | "task.started" | "task.progress" | "task.completed" | "task.failed" | "task.cancel" | "task.pull" | "task.yield" | "artifact.request" | "artifact.response" | "error" | "ack";
    v: number;
    id: string;
    ts: number;
    from: string;
    payload: Record<string, unknown>;
}>;
export declare const WorkerRegisterPayloadSchema: z.ZodObject<{
    roomId: z.ZodString;
    capabilities: z.ZodObject<{
        workerId: z.ZodString;
        hostname: z.ZodString;
        operatingSystem: z.ZodString;
        architecture: z.ZodString;
        cpu: z.ZodObject<{
            model: z.ZodString;
            cores: z.ZodNumber;
            utilization: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            model: string;
            utilization: number;
            cores: number;
        }, {
            model: string;
            utilization: number;
            cores: number;
        }>;
        memory: z.ZodObject<{
            total: z.ZodNumber;
            available: z.ZodNumber;
            utilization: z.ZodNumber;
        }, "strip", z.ZodTypeAny, {
            utilization: number;
            total: number;
            available: number;
        }, {
            utilization: number;
            total: number;
            available: number;
        }>;
        gpus: z.ZodArray<z.ZodObject<{
            vendor: z.ZodString;
            model: z.ZodString;
            memoryTotal: z.ZodNumber;
            memoryAvailable: z.ZodNumber;
            utilization: z.ZodOptional<z.ZodNumber>;
            supportedBackends: z.ZodArray<z.ZodString, "many">;
        }, "strip", z.ZodTypeAny, {
            vendor: string;
            model: string;
            memoryTotal: number;
            memoryAvailable: number;
            supportedBackends: string[];
            utilization?: number | undefined;
        }, {
            vendor: string;
            model: string;
            memoryTotal: number;
            memoryAvailable: number;
            supportedBackends: string[];
            utilization?: number | undefined;
        }>, "many">;
        supportedRuntimes: z.ZodArray<z.ZodString, "many">;
        status: z.ZodEnum<["online", "busy", "offline"]>;
        limits: z.ZodOptional<z.ZodObject<{
            cpuLimitPercent: z.ZodOptional<z.ZodNumber>;
            memoryLimitBytes: z.ZodOptional<z.ZodNumber>;
            gpuEnabled: z.ZodDefault<z.ZodBoolean>;
        }, "strip", z.ZodTypeAny, {
            gpuEnabled: boolean;
            cpuLimitPercent?: number | undefined;
            memoryLimitBytes?: number | undefined;
        }, {
            cpuLimitPercent?: number | undefined;
            memoryLimitBytes?: number | undefined;
            gpuEnabled?: boolean | undefined;
        }>>;
        systemTelemetry: z.ZodOptional<z.ZodObject<{
            uptimeSec: z.ZodOptional<z.ZodNumber>;
            loadAvg: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            processes: z.ZodOptional<z.ZodArray<z.ZodObject<{
                pid: z.ZodNumber;
                name: z.ZodString;
                cpuPct: z.ZodOptional<z.ZodNumber>;
                memoryMb: z.ZodOptional<z.ZodNumber>;
                role: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                pid: number;
                name: string;
                cpuPct?: number | undefined;
                memoryMb?: number | undefined;
                role?: string | undefined;
            }, {
                pid: number;
                name: string;
                cpuPct?: number | undefined;
                memoryMb?: number | undefined;
                role?: string | undefined;
            }>, "many">>;
            services: z.ZodOptional<z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                status: z.ZodEnum<["running", "ready", "stopped"]>;
                detail: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                status: "running" | "ready" | "stopped";
                name: string;
                detail?: string | undefined;
            }, {
                status: "running" | "ready" | "stopped";
                name: string;
                detail?: string | undefined;
            }>, "many">>;
            gpuAdapters: z.ZodOptional<z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                kind: z.ZodEnum<["integrated", "dedicated", "virtual"]>;
                utilizationPct: z.ZodOptional<z.ZodNumber>;
                vramUsedMb: z.ZodOptional<z.ZodNumber>;
                vramTotalMb: z.ZodOptional<z.ZodNumber>;
                sharedUsedMb: z.ZodOptional<z.ZodNumber>;
                temperatureC: z.ZodOptional<z.ZodNumber>;
                driverVersion: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                name: string;
                kind: "integrated" | "dedicated" | "virtual";
                utilizationPct?: number | undefined;
                vramUsedMb?: number | undefined;
                vramTotalMb?: number | undefined;
                sharedUsedMb?: number | undefined;
                temperatureC?: number | undefined;
                driverVersion?: string | undefined;
            }, {
                name: string;
                kind: "integrated" | "dedicated" | "virtual";
                utilizationPct?: number | undefined;
                vramUsedMb?: number | undefined;
                vramTotalMb?: number | undefined;
                sharedUsedMb?: number | undefined;
                temperatureC?: number | undefined;
                driverVersion?: string | undefined;
            }>, "many">>;
            network: z.ZodOptional<z.ZodObject<{
                adapterName: z.ZodOptional<z.ZodString>;
                connectionType: z.ZodOptional<z.ZodEnum<["wifi", "ethernet", "other"]>>;
                ssid: z.ZodOptional<z.ZodString>;
                radioType: z.ZodOptional<z.ZodString>;
                signalPct: z.ZodOptional<z.ZodNumber>;
                linkSpeedMbps: z.ZodOptional<z.ZodNumber>;
                rxKbps: z.ZodOptional<z.ZodNumber>;
                txKbps: z.ZodOptional<z.ZodNumber>;
                totalRxBytes: z.ZodOptional<z.ZodNumber>;
                totalTxBytes: z.ZodOptional<z.ZodNumber>;
            }, "strip", z.ZodTypeAny, {
                adapterName?: string | undefined;
                connectionType?: "wifi" | "ethernet" | "other" | undefined;
                ssid?: string | undefined;
                radioType?: string | undefined;
                signalPct?: number | undefined;
                linkSpeedMbps?: number | undefined;
                rxKbps?: number | undefined;
                txKbps?: number | undefined;
                totalRxBytes?: number | undefined;
                totalTxBytes?: number | undefined;
            }, {
                adapterName?: string | undefined;
                connectionType?: "wifi" | "ethernet" | "other" | undefined;
                ssid?: string | undefined;
                radioType?: string | undefined;
                signalPct?: number | undefined;
                linkSpeedMbps?: number | undefined;
                rxKbps?: number | undefined;
                txKbps?: number | undefined;
                totalRxBytes?: number | undefined;
                totalTxBytes?: number | undefined;
            }>>;
            disk: z.ZodOptional<z.ZodObject<{
                activePct: z.ZodOptional<z.ZodNumber>;
                readKbps: z.ZodOptional<z.ZodNumber>;
                writeKbps: z.ZodOptional<z.ZodNumber>;
            }, "strip", z.ZodTypeAny, {
                activePct?: number | undefined;
                readKbps?: number | undefined;
                writeKbps?: number | undefined;
            }, {
                activePct?: number | undefined;
                readKbps?: number | undefined;
                writeKbps?: number | undefined;
            }>>;
            taskManager: z.ZodOptional<z.ZodObject<{
                cpuClockMhz: z.ZodOptional<z.ZodNumber>;
                cpuMaxClockMhz: z.ZodOptional<z.ZodNumber>;
                processCount: z.ZodOptional<z.ZodNumber>;
                threadCount: z.ZodOptional<z.ZodNumber>;
                handleCount: z.ZodOptional<z.ZodNumber>;
                committedBytes: z.ZodOptional<z.ZodNumber>;
                commitLimitBytes: z.ZodOptional<z.ZodNumber>;
            }, "strip", z.ZodTypeAny, {
                cpuClockMhz?: number | undefined;
                cpuMaxClockMhz?: number | undefined;
                processCount?: number | undefined;
                threadCount?: number | undefined;
                handleCount?: number | undefined;
                committedBytes?: number | undefined;
                commitLimitBytes?: number | undefined;
            }, {
                cpuClockMhz?: number | undefined;
                cpuMaxClockMhz?: number | undefined;
                processCount?: number | undefined;
                threadCount?: number | undefined;
                handleCount?: number | undefined;
                committedBytes?: number | undefined;
                commitLimitBytes?: number | undefined;
            }>>;
        }, "strip", z.ZodTypeAny, {
            uptimeSec?: number | undefined;
            loadAvg?: number[] | undefined;
            processes?: {
                pid: number;
                name: string;
                cpuPct?: number | undefined;
                memoryMb?: number | undefined;
                role?: string | undefined;
            }[] | undefined;
            services?: {
                status: "running" | "ready" | "stopped";
                name: string;
                detail?: string | undefined;
            }[] | undefined;
            gpuAdapters?: {
                name: string;
                kind: "integrated" | "dedicated" | "virtual";
                utilizationPct?: number | undefined;
                vramUsedMb?: number | undefined;
                vramTotalMb?: number | undefined;
                sharedUsedMb?: number | undefined;
                temperatureC?: number | undefined;
                driverVersion?: string | undefined;
            }[] | undefined;
            network?: {
                adapterName?: string | undefined;
                connectionType?: "wifi" | "ethernet" | "other" | undefined;
                ssid?: string | undefined;
                radioType?: string | undefined;
                signalPct?: number | undefined;
                linkSpeedMbps?: number | undefined;
                rxKbps?: number | undefined;
                txKbps?: number | undefined;
                totalRxBytes?: number | undefined;
                totalTxBytes?: number | undefined;
            } | undefined;
            disk?: {
                activePct?: number | undefined;
                readKbps?: number | undefined;
                writeKbps?: number | undefined;
            } | undefined;
            taskManager?: {
                cpuClockMhz?: number | undefined;
                cpuMaxClockMhz?: number | undefined;
                processCount?: number | undefined;
                threadCount?: number | undefined;
                handleCount?: number | undefined;
                committedBytes?: number | undefined;
                commitLimitBytes?: number | undefined;
            } | undefined;
        }, {
            uptimeSec?: number | undefined;
            loadAvg?: number[] | undefined;
            processes?: {
                pid: number;
                name: string;
                cpuPct?: number | undefined;
                memoryMb?: number | undefined;
                role?: string | undefined;
            }[] | undefined;
            services?: {
                status: "running" | "ready" | "stopped";
                name: string;
                detail?: string | undefined;
            }[] | undefined;
            gpuAdapters?: {
                name: string;
                kind: "integrated" | "dedicated" | "virtual";
                utilizationPct?: number | undefined;
                vramUsedMb?: number | undefined;
                vramTotalMb?: number | undefined;
                sharedUsedMb?: number | undefined;
                temperatureC?: number | undefined;
                driverVersion?: string | undefined;
            }[] | undefined;
            network?: {
                adapterName?: string | undefined;
                connectionType?: "wifi" | "ethernet" | "other" | undefined;
                ssid?: string | undefined;
                radioType?: string | undefined;
                signalPct?: number | undefined;
                linkSpeedMbps?: number | undefined;
                rxKbps?: number | undefined;
                txKbps?: number | undefined;
                totalRxBytes?: number | undefined;
                totalTxBytes?: number | undefined;
            } | undefined;
            disk?: {
                activePct?: number | undefined;
                readKbps?: number | undefined;
                writeKbps?: number | undefined;
            } | undefined;
            taskManager?: {
                cpuClockMhz?: number | undefined;
                cpuMaxClockMhz?: number | undefined;
                processCount?: number | undefined;
                threadCount?: number | undefined;
                handleCount?: number | undefined;
                committedBytes?: number | undefined;
                commitLimitBytes?: number | undefined;
            } | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        status: "online" | "busy" | "offline";
        workerId: string;
        hostname: string;
        operatingSystem: string;
        architecture: string;
        cpu: {
            model: string;
            utilization: number;
            cores: number;
        };
        memory: {
            utilization: number;
            total: number;
            available: number;
        };
        gpus: {
            vendor: string;
            model: string;
            memoryTotal: number;
            memoryAvailable: number;
            supportedBackends: string[];
            utilization?: number | undefined;
        }[];
        supportedRuntimes: string[];
        limits?: {
            gpuEnabled: boolean;
            cpuLimitPercent?: number | undefined;
            memoryLimitBytes?: number | undefined;
        } | undefined;
        systemTelemetry?: {
            uptimeSec?: number | undefined;
            loadAvg?: number[] | undefined;
            processes?: {
                pid: number;
                name: string;
                cpuPct?: number | undefined;
                memoryMb?: number | undefined;
                role?: string | undefined;
            }[] | undefined;
            services?: {
                status: "running" | "ready" | "stopped";
                name: string;
                detail?: string | undefined;
            }[] | undefined;
            gpuAdapters?: {
                name: string;
                kind: "integrated" | "dedicated" | "virtual";
                utilizationPct?: number | undefined;
                vramUsedMb?: number | undefined;
                vramTotalMb?: number | undefined;
                sharedUsedMb?: number | undefined;
                temperatureC?: number | undefined;
                driverVersion?: string | undefined;
            }[] | undefined;
            network?: {
                adapterName?: string | undefined;
                connectionType?: "wifi" | "ethernet" | "other" | undefined;
                ssid?: string | undefined;
                radioType?: string | undefined;
                signalPct?: number | undefined;
                linkSpeedMbps?: number | undefined;
                rxKbps?: number | undefined;
                txKbps?: number | undefined;
                totalRxBytes?: number | undefined;
                totalTxBytes?: number | undefined;
            } | undefined;
            disk?: {
                activePct?: number | undefined;
                readKbps?: number | undefined;
                writeKbps?: number | undefined;
            } | undefined;
            taskManager?: {
                cpuClockMhz?: number | undefined;
                cpuMaxClockMhz?: number | undefined;
                processCount?: number | undefined;
                threadCount?: number | undefined;
                handleCount?: number | undefined;
                committedBytes?: number | undefined;
                commitLimitBytes?: number | undefined;
            } | undefined;
        } | undefined;
    }, {
        status: "online" | "busy" | "offline";
        workerId: string;
        hostname: string;
        operatingSystem: string;
        architecture: string;
        cpu: {
            model: string;
            utilization: number;
            cores: number;
        };
        memory: {
            utilization: number;
            total: number;
            available: number;
        };
        gpus: {
            vendor: string;
            model: string;
            memoryTotal: number;
            memoryAvailable: number;
            supportedBackends: string[];
            utilization?: number | undefined;
        }[];
        supportedRuntimes: string[];
        limits?: {
            cpuLimitPercent?: number | undefined;
            memoryLimitBytes?: number | undefined;
            gpuEnabled?: boolean | undefined;
        } | undefined;
        systemTelemetry?: {
            uptimeSec?: number | undefined;
            loadAvg?: number[] | undefined;
            processes?: {
                pid: number;
                name: string;
                cpuPct?: number | undefined;
                memoryMb?: number | undefined;
                role?: string | undefined;
            }[] | undefined;
            services?: {
                status: "running" | "ready" | "stopped";
                name: string;
                detail?: string | undefined;
            }[] | undefined;
            gpuAdapters?: {
                name: string;
                kind: "integrated" | "dedicated" | "virtual";
                utilizationPct?: number | undefined;
                vramUsedMb?: number | undefined;
                vramTotalMb?: number | undefined;
                sharedUsedMb?: number | undefined;
                temperatureC?: number | undefined;
                driverVersion?: string | undefined;
            }[] | undefined;
            network?: {
                adapterName?: string | undefined;
                connectionType?: "wifi" | "ethernet" | "other" | undefined;
                ssid?: string | undefined;
                radioType?: string | undefined;
                signalPct?: number | undefined;
                linkSpeedMbps?: number | undefined;
                rxKbps?: number | undefined;
                txKbps?: number | undefined;
                totalRxBytes?: number | undefined;
                totalTxBytes?: number | undefined;
            } | undefined;
            disk?: {
                activePct?: number | undefined;
                readKbps?: number | undefined;
                writeKbps?: number | undefined;
            } | undefined;
            taskManager?: {
                cpuClockMhz?: number | undefined;
                cpuMaxClockMhz?: number | undefined;
                processCount?: number | undefined;
                threadCount?: number | undefined;
                handleCount?: number | undefined;
                committedBytes?: number | undefined;
                commitLimitBytes?: number | undefined;
            } | undefined;
        } | undefined;
    }>;
    daemonVersion: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    roomId: string;
    capabilities: {
        status: "online" | "busy" | "offline";
        workerId: string;
        hostname: string;
        operatingSystem: string;
        architecture: string;
        cpu: {
            model: string;
            utilization: number;
            cores: number;
        };
        memory: {
            utilization: number;
            total: number;
            available: number;
        };
        gpus: {
            vendor: string;
            model: string;
            memoryTotal: number;
            memoryAvailable: number;
            supportedBackends: string[];
            utilization?: number | undefined;
        }[];
        supportedRuntimes: string[];
        limits?: {
            gpuEnabled: boolean;
            cpuLimitPercent?: number | undefined;
            memoryLimitBytes?: number | undefined;
        } | undefined;
        systemTelemetry?: {
            uptimeSec?: number | undefined;
            loadAvg?: number[] | undefined;
            processes?: {
                pid: number;
                name: string;
                cpuPct?: number | undefined;
                memoryMb?: number | undefined;
                role?: string | undefined;
            }[] | undefined;
            services?: {
                status: "running" | "ready" | "stopped";
                name: string;
                detail?: string | undefined;
            }[] | undefined;
            gpuAdapters?: {
                name: string;
                kind: "integrated" | "dedicated" | "virtual";
                utilizationPct?: number | undefined;
                vramUsedMb?: number | undefined;
                vramTotalMb?: number | undefined;
                sharedUsedMb?: number | undefined;
                temperatureC?: number | undefined;
                driverVersion?: string | undefined;
            }[] | undefined;
            network?: {
                adapterName?: string | undefined;
                connectionType?: "wifi" | "ethernet" | "other" | undefined;
                ssid?: string | undefined;
                radioType?: string | undefined;
                signalPct?: number | undefined;
                linkSpeedMbps?: number | undefined;
                rxKbps?: number | undefined;
                txKbps?: number | undefined;
                totalRxBytes?: number | undefined;
                totalTxBytes?: number | undefined;
            } | undefined;
            disk?: {
                activePct?: number | undefined;
                readKbps?: number | undefined;
                writeKbps?: number | undefined;
            } | undefined;
            taskManager?: {
                cpuClockMhz?: number | undefined;
                cpuMaxClockMhz?: number | undefined;
                processCount?: number | undefined;
                threadCount?: number | undefined;
                handleCount?: number | undefined;
                committedBytes?: number | undefined;
                commitLimitBytes?: number | undefined;
            } | undefined;
        } | undefined;
    };
    daemonVersion: string;
}, {
    roomId: string;
    capabilities: {
        status: "online" | "busy" | "offline";
        workerId: string;
        hostname: string;
        operatingSystem: string;
        architecture: string;
        cpu: {
            model: string;
            utilization: number;
            cores: number;
        };
        memory: {
            utilization: number;
            total: number;
            available: number;
        };
        gpus: {
            vendor: string;
            model: string;
            memoryTotal: number;
            memoryAvailable: number;
            supportedBackends: string[];
            utilization?: number | undefined;
        }[];
        supportedRuntimes: string[];
        limits?: {
            cpuLimitPercent?: number | undefined;
            memoryLimitBytes?: number | undefined;
            gpuEnabled?: boolean | undefined;
        } | undefined;
        systemTelemetry?: {
            uptimeSec?: number | undefined;
            loadAvg?: number[] | undefined;
            processes?: {
                pid: number;
                name: string;
                cpuPct?: number | undefined;
                memoryMb?: number | undefined;
                role?: string | undefined;
            }[] | undefined;
            services?: {
                status: "running" | "ready" | "stopped";
                name: string;
                detail?: string | undefined;
            }[] | undefined;
            gpuAdapters?: {
                name: string;
                kind: "integrated" | "dedicated" | "virtual";
                utilizationPct?: number | undefined;
                vramUsedMb?: number | undefined;
                vramTotalMb?: number | undefined;
                sharedUsedMb?: number | undefined;
                temperatureC?: number | undefined;
                driverVersion?: string | undefined;
            }[] | undefined;
            network?: {
                adapterName?: string | undefined;
                connectionType?: "wifi" | "ethernet" | "other" | undefined;
                ssid?: string | undefined;
                radioType?: string | undefined;
                signalPct?: number | undefined;
                linkSpeedMbps?: number | undefined;
                rxKbps?: number | undefined;
                txKbps?: number | undefined;
                totalRxBytes?: number | undefined;
                totalTxBytes?: number | undefined;
            } | undefined;
            disk?: {
                activePct?: number | undefined;
                readKbps?: number | undefined;
                writeKbps?: number | undefined;
            } | undefined;
            taskManager?: {
                cpuClockMhz?: number | undefined;
                cpuMaxClockMhz?: number | undefined;
                processCount?: number | undefined;
                threadCount?: number | undefined;
                handleCount?: number | undefined;
                committedBytes?: number | undefined;
                commitLimitBytes?: number | undefined;
            } | undefined;
        } | undefined;
    };
    daemonVersion?: string | undefined;
}>;
export declare const WorkerHeartbeatPayloadSchema: z.ZodObject<{
    workerId: z.ZodString;
    roomId: z.ZodString;
    status: z.ZodEnum<["online", "busy", "offline"]>;
    cpuUtilization: z.ZodNumber;
    memoryAvailable: z.ZodNumber;
    memoryUtilization: z.ZodNumber;
    gpuUtilizations: z.ZodDefault<z.ZodArray<z.ZodNumber, "many">>;
    activeTaskIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    systemTelemetry: z.ZodOptional<z.ZodObject<{
        uptimeSec: z.ZodOptional<z.ZodNumber>;
        loadAvg: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
        processes: z.ZodOptional<z.ZodArray<z.ZodObject<{
            pid: z.ZodNumber;
            name: z.ZodString;
            cpuPct: z.ZodOptional<z.ZodNumber>;
            memoryMb: z.ZodOptional<z.ZodNumber>;
            role: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            pid: number;
            name: string;
            cpuPct?: number | undefined;
            memoryMb?: number | undefined;
            role?: string | undefined;
        }, {
            pid: number;
            name: string;
            cpuPct?: number | undefined;
            memoryMb?: number | undefined;
            role?: string | undefined;
        }>, "many">>;
        services: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            status: z.ZodEnum<["running", "ready", "stopped"]>;
            detail: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            status: "running" | "ready" | "stopped";
            name: string;
            detail?: string | undefined;
        }, {
            status: "running" | "ready" | "stopped";
            name: string;
            detail?: string | undefined;
        }>, "many">>;
        gpuAdapters: z.ZodOptional<z.ZodArray<z.ZodObject<{
            name: z.ZodString;
            kind: z.ZodEnum<["integrated", "dedicated", "virtual"]>;
            utilizationPct: z.ZodOptional<z.ZodNumber>;
            vramUsedMb: z.ZodOptional<z.ZodNumber>;
            vramTotalMb: z.ZodOptional<z.ZodNumber>;
            sharedUsedMb: z.ZodOptional<z.ZodNumber>;
            temperatureC: z.ZodOptional<z.ZodNumber>;
            driverVersion: z.ZodOptional<z.ZodString>;
        }, "strip", z.ZodTypeAny, {
            name: string;
            kind: "integrated" | "dedicated" | "virtual";
            utilizationPct?: number | undefined;
            vramUsedMb?: number | undefined;
            vramTotalMb?: number | undefined;
            sharedUsedMb?: number | undefined;
            temperatureC?: number | undefined;
            driverVersion?: string | undefined;
        }, {
            name: string;
            kind: "integrated" | "dedicated" | "virtual";
            utilizationPct?: number | undefined;
            vramUsedMb?: number | undefined;
            vramTotalMb?: number | undefined;
            sharedUsedMb?: number | undefined;
            temperatureC?: number | undefined;
            driverVersion?: string | undefined;
        }>, "many">>;
        network: z.ZodOptional<z.ZodObject<{
            adapterName: z.ZodOptional<z.ZodString>;
            connectionType: z.ZodOptional<z.ZodEnum<["wifi", "ethernet", "other"]>>;
            ssid: z.ZodOptional<z.ZodString>;
            radioType: z.ZodOptional<z.ZodString>;
            signalPct: z.ZodOptional<z.ZodNumber>;
            linkSpeedMbps: z.ZodOptional<z.ZodNumber>;
            rxKbps: z.ZodOptional<z.ZodNumber>;
            txKbps: z.ZodOptional<z.ZodNumber>;
            totalRxBytes: z.ZodOptional<z.ZodNumber>;
            totalTxBytes: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            adapterName?: string | undefined;
            connectionType?: "wifi" | "ethernet" | "other" | undefined;
            ssid?: string | undefined;
            radioType?: string | undefined;
            signalPct?: number | undefined;
            linkSpeedMbps?: number | undefined;
            rxKbps?: number | undefined;
            txKbps?: number | undefined;
            totalRxBytes?: number | undefined;
            totalTxBytes?: number | undefined;
        }, {
            adapterName?: string | undefined;
            connectionType?: "wifi" | "ethernet" | "other" | undefined;
            ssid?: string | undefined;
            radioType?: string | undefined;
            signalPct?: number | undefined;
            linkSpeedMbps?: number | undefined;
            rxKbps?: number | undefined;
            txKbps?: number | undefined;
            totalRxBytes?: number | undefined;
            totalTxBytes?: number | undefined;
        }>>;
        disk: z.ZodOptional<z.ZodObject<{
            activePct: z.ZodOptional<z.ZodNumber>;
            readKbps: z.ZodOptional<z.ZodNumber>;
            writeKbps: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            activePct?: number | undefined;
            readKbps?: number | undefined;
            writeKbps?: number | undefined;
        }, {
            activePct?: number | undefined;
            readKbps?: number | undefined;
            writeKbps?: number | undefined;
        }>>;
        taskManager: z.ZodOptional<z.ZodObject<{
            cpuClockMhz: z.ZodOptional<z.ZodNumber>;
            cpuMaxClockMhz: z.ZodOptional<z.ZodNumber>;
            processCount: z.ZodOptional<z.ZodNumber>;
            threadCount: z.ZodOptional<z.ZodNumber>;
            handleCount: z.ZodOptional<z.ZodNumber>;
            committedBytes: z.ZodOptional<z.ZodNumber>;
            commitLimitBytes: z.ZodOptional<z.ZodNumber>;
        }, "strip", z.ZodTypeAny, {
            cpuClockMhz?: number | undefined;
            cpuMaxClockMhz?: number | undefined;
            processCount?: number | undefined;
            threadCount?: number | undefined;
            handleCount?: number | undefined;
            committedBytes?: number | undefined;
            commitLimitBytes?: number | undefined;
        }, {
            cpuClockMhz?: number | undefined;
            cpuMaxClockMhz?: number | undefined;
            processCount?: number | undefined;
            threadCount?: number | undefined;
            handleCount?: number | undefined;
            committedBytes?: number | undefined;
            commitLimitBytes?: number | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        uptimeSec?: number | undefined;
        loadAvg?: number[] | undefined;
        processes?: {
            pid: number;
            name: string;
            cpuPct?: number | undefined;
            memoryMb?: number | undefined;
            role?: string | undefined;
        }[] | undefined;
        services?: {
            status: "running" | "ready" | "stopped";
            name: string;
            detail?: string | undefined;
        }[] | undefined;
        gpuAdapters?: {
            name: string;
            kind: "integrated" | "dedicated" | "virtual";
            utilizationPct?: number | undefined;
            vramUsedMb?: number | undefined;
            vramTotalMb?: number | undefined;
            sharedUsedMb?: number | undefined;
            temperatureC?: number | undefined;
            driverVersion?: string | undefined;
        }[] | undefined;
        network?: {
            adapterName?: string | undefined;
            connectionType?: "wifi" | "ethernet" | "other" | undefined;
            ssid?: string | undefined;
            radioType?: string | undefined;
            signalPct?: number | undefined;
            linkSpeedMbps?: number | undefined;
            rxKbps?: number | undefined;
            txKbps?: number | undefined;
            totalRxBytes?: number | undefined;
            totalTxBytes?: number | undefined;
        } | undefined;
        disk?: {
            activePct?: number | undefined;
            readKbps?: number | undefined;
            writeKbps?: number | undefined;
        } | undefined;
        taskManager?: {
            cpuClockMhz?: number | undefined;
            cpuMaxClockMhz?: number | undefined;
            processCount?: number | undefined;
            threadCount?: number | undefined;
            handleCount?: number | undefined;
            committedBytes?: number | undefined;
            commitLimitBytes?: number | undefined;
        } | undefined;
    }, {
        uptimeSec?: number | undefined;
        loadAvg?: number[] | undefined;
        processes?: {
            pid: number;
            name: string;
            cpuPct?: number | undefined;
            memoryMb?: number | undefined;
            role?: string | undefined;
        }[] | undefined;
        services?: {
            status: "running" | "ready" | "stopped";
            name: string;
            detail?: string | undefined;
        }[] | undefined;
        gpuAdapters?: {
            name: string;
            kind: "integrated" | "dedicated" | "virtual";
            utilizationPct?: number | undefined;
            vramUsedMb?: number | undefined;
            vramTotalMb?: number | undefined;
            sharedUsedMb?: number | undefined;
            temperatureC?: number | undefined;
            driverVersion?: string | undefined;
        }[] | undefined;
        network?: {
            adapterName?: string | undefined;
            connectionType?: "wifi" | "ethernet" | "other" | undefined;
            ssid?: string | undefined;
            radioType?: string | undefined;
            signalPct?: number | undefined;
            linkSpeedMbps?: number | undefined;
            rxKbps?: number | undefined;
            txKbps?: number | undefined;
            totalRxBytes?: number | undefined;
            totalTxBytes?: number | undefined;
        } | undefined;
        disk?: {
            activePct?: number | undefined;
            readKbps?: number | undefined;
            writeKbps?: number | undefined;
        } | undefined;
        taskManager?: {
            cpuClockMhz?: number | undefined;
            cpuMaxClockMhz?: number | undefined;
            processCount?: number | undefined;
            threadCount?: number | undefined;
            handleCount?: number | undefined;
            committedBytes?: number | undefined;
            commitLimitBytes?: number | undefined;
        } | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    status: "online" | "busy" | "offline";
    memoryAvailable: number;
    workerId: string;
    roomId: string;
    cpuUtilization: number;
    memoryUtilization: number;
    gpuUtilizations: number[];
    activeTaskIds: string[];
    systemTelemetry?: {
        uptimeSec?: number | undefined;
        loadAvg?: number[] | undefined;
        processes?: {
            pid: number;
            name: string;
            cpuPct?: number | undefined;
            memoryMb?: number | undefined;
            role?: string | undefined;
        }[] | undefined;
        services?: {
            status: "running" | "ready" | "stopped";
            name: string;
            detail?: string | undefined;
        }[] | undefined;
        gpuAdapters?: {
            name: string;
            kind: "integrated" | "dedicated" | "virtual";
            utilizationPct?: number | undefined;
            vramUsedMb?: number | undefined;
            vramTotalMb?: number | undefined;
            sharedUsedMb?: number | undefined;
            temperatureC?: number | undefined;
            driverVersion?: string | undefined;
        }[] | undefined;
        network?: {
            adapterName?: string | undefined;
            connectionType?: "wifi" | "ethernet" | "other" | undefined;
            ssid?: string | undefined;
            radioType?: string | undefined;
            signalPct?: number | undefined;
            linkSpeedMbps?: number | undefined;
            rxKbps?: number | undefined;
            txKbps?: number | undefined;
            totalRxBytes?: number | undefined;
            totalTxBytes?: number | undefined;
        } | undefined;
        disk?: {
            activePct?: number | undefined;
            readKbps?: number | undefined;
            writeKbps?: number | undefined;
        } | undefined;
        taskManager?: {
            cpuClockMhz?: number | undefined;
            cpuMaxClockMhz?: number | undefined;
            processCount?: number | undefined;
            threadCount?: number | undefined;
            handleCount?: number | undefined;
            committedBytes?: number | undefined;
            commitLimitBytes?: number | undefined;
        } | undefined;
    } | undefined;
}, {
    status: "online" | "busy" | "offline";
    memoryAvailable: number;
    workerId: string;
    roomId: string;
    cpuUtilization: number;
    memoryUtilization: number;
    systemTelemetry?: {
        uptimeSec?: number | undefined;
        loadAvg?: number[] | undefined;
        processes?: {
            pid: number;
            name: string;
            cpuPct?: number | undefined;
            memoryMb?: number | undefined;
            role?: string | undefined;
        }[] | undefined;
        services?: {
            status: "running" | "ready" | "stopped";
            name: string;
            detail?: string | undefined;
        }[] | undefined;
        gpuAdapters?: {
            name: string;
            kind: "integrated" | "dedicated" | "virtual";
            utilizationPct?: number | undefined;
            vramUsedMb?: number | undefined;
            vramTotalMb?: number | undefined;
            sharedUsedMb?: number | undefined;
            temperatureC?: number | undefined;
            driverVersion?: string | undefined;
        }[] | undefined;
        network?: {
            adapterName?: string | undefined;
            connectionType?: "wifi" | "ethernet" | "other" | undefined;
            ssid?: string | undefined;
            radioType?: string | undefined;
            signalPct?: number | undefined;
            linkSpeedMbps?: number | undefined;
            rxKbps?: number | undefined;
            txKbps?: number | undefined;
            totalRxBytes?: number | undefined;
            totalTxBytes?: number | undefined;
        } | undefined;
        disk?: {
            activePct?: number | undefined;
            readKbps?: number | undefined;
            writeKbps?: number | undefined;
        } | undefined;
        taskManager?: {
            cpuClockMhz?: number | undefined;
            cpuMaxClockMhz?: number | undefined;
            processCount?: number | undefined;
            threadCount?: number | undefined;
            handleCount?: number | undefined;
            committedBytes?: number | undefined;
            commitLimitBytes?: number | undefined;
        } | undefined;
    } | undefined;
    gpuUtilizations?: number[] | undefined;
    activeTaskIds?: string[] | undefined;
}>;
export declare const WorkerStatusPayloadSchema: z.ZodObject<{
    workerId: z.ZodString;
    roomId: z.ZodString;
    status: z.ZodEnum<["online", "busy", "offline"]>;
    reason: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    status: "online" | "busy" | "offline";
    workerId: string;
    roomId: string;
    reason?: string | undefined;
}, {
    status: "online" | "busy" | "offline";
    workerId: string;
    roomId: string;
    reason?: string | undefined;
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
            type: z.ZodDefault<z.ZodEnum<["none", "concat-npy-rows", "collect-json"]>>;
            outputFilename: z.ZodOptional<z.ZodString>;
            metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
        }, "strip", z.ZodTypeAny, {
            type: "none" | "concat-npy-rows" | "collect-json";
            outputFilename?: string | undefined;
            metadata?: Record<string, unknown> | undefined;
        }, {
            type?: "none" | "concat-npy-rows" | "collect-json" | undefined;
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
            type: "none" | "concat-npy-rows" | "collect-json";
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
            type?: "none" | "concat-npy-rows" | "collect-json" | undefined;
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
            type: "none" | "concat-npy-rows" | "collect-json";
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
            type?: "none" | "concat-npy-rows" | "collect-json" | undefined;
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
    taskId?: string | undefined;
    reason?: string | undefined;
}, {
    jobId: string;
    taskId?: string | undefined;
    reason?: string | undefined;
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
    ts: number;
    jobId: string;
    stream: "stdout" | "stderr" | "system";
    line: string;
}, {
    workerId: string;
    taskId: string;
    ts: number;
    jobId: string;
    stream: "stdout" | "stderr" | "system";
    line: string;
}>;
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
    roomId: string;
    jobId: string;
    attempt: number;
    metadata?: Record<string, unknown> | undefined;
}, {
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
    roomId: string;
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
        roomId: string;
        jobId: string;
        attempt: number;
        metadata?: Record<string, unknown> | undefined;
    }, {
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
        roomId: string;
        jobId: string;
        attempt: number;
        metadata?: Record<string, unknown> | undefined;
    }>;
    signature: z.ZodString;
}, "strip", z.ZodTypeAny, {
    manifest: {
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
        roomId: string;
        jobId: string;
        attempt: number;
        metadata?: Record<string, unknown> | undefined;
    };
    signature: string;
}, {
    manifest: {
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
        roomId: string;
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
    taskId: string;
    roomId: string;
    reason?: string | undefined;
}, {
    workerId: string;
    taskId: string;
    roomId: string;
    reason?: string | undefined;
}>;
export declare const ArtifactRequestPayloadSchema: z.ZodObject<{
    artifactId: z.ZodString;
    roomId: z.ZodString;
}, "strip", z.ZodTypeAny, {
    artifactId: string;
    roomId: string;
}, {
    artifactId: string;
    roomId: string;
}>;
export declare const ArtifactResponsePayloadSchema: z.ZodObject<{
    artifactId: z.ZodString;
    exists: z.ZodBoolean;
    sha256: z.ZodOptional<z.ZodString>;
    sizeBytes: z.ZodOptional<z.ZodNumber>;
    downloadPath: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    artifactId: string;
    exists: boolean;
    sha256?: string | undefined;
    sizeBytes?: number | undefined;
    downloadPath?: string | undefined;
}, {
    artifactId: string;
    exists: boolean;
    sha256?: string | undefined;
    sizeBytes?: number | undefined;
    downloadPath?: string | undefined;
}>;
export declare const ErrorPayloadSchema: z.ZodObject<{
    code: z.ZodEnum<["NOT_IMPLEMENTED", "UNSUPPORTED_PROTOCOL_VERSION", "FRAME_TOO_LARGE", "INVALID_MESSAGE", "AUTH_FAILED", "INVALID_SIGNATURE", "ROOM_NOT_FOUND", "WORKER_NOT_FOUND", "JOB_NOT_FOUND", "NO_ELIGIBLE_WORKER", "TIMEOUT", "CANCELLED", "ARTIFACT_CORRUPT", "EXECUTION_FAILED", "INTERNAL_ERROR"]>;
    message: z.ZodString;
    refId: z.ZodOptional<z.ZodString>;
    details: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
}, "strip", z.ZodTypeAny, {
    code: "NOT_IMPLEMENTED" | "UNSUPPORTED_PROTOCOL_VERSION" | "FRAME_TOO_LARGE" | "INVALID_MESSAGE" | "AUTH_FAILED" | "INVALID_SIGNATURE" | "ROOM_NOT_FOUND" | "WORKER_NOT_FOUND" | "JOB_NOT_FOUND" | "NO_ELIGIBLE_WORKER" | "TIMEOUT" | "CANCELLED" | "ARTIFACT_CORRUPT" | "EXECUTION_FAILED" | "INTERNAL_ERROR";
    message: string;
    refId?: string | undefined;
    details?: Record<string, unknown> | undefined;
}, {
    code: "NOT_IMPLEMENTED" | "UNSUPPORTED_PROTOCOL_VERSION" | "FRAME_TOO_LARGE" | "INVALID_MESSAGE" | "AUTH_FAILED" | "INVALID_SIGNATURE" | "ROOM_NOT_FOUND" | "WORKER_NOT_FOUND" | "JOB_NOT_FOUND" | "NO_ELIGIBLE_WORKER" | "TIMEOUT" | "CANCELLED" | "ARTIFACT_CORRUPT" | "EXECUTION_FAILED" | "INTERNAL_ERROR";
    message: string;
    refId?: string | undefined;
    details?: Record<string, unknown> | undefined;
}>;
export declare const AckPayloadSchema: z.ZodObject<{
    refId: z.ZodString;
    ok: z.ZodBoolean;
    message: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    refId: string;
    ok: boolean;
    message?: string | undefined;
}, {
    refId: string;
    ok: boolean;
    message?: string | undefined;
}>;
export declare const PAYLOAD_SCHEMAS: {
    readonly "worker.register": z.ZodObject<{
        roomId: z.ZodString;
        capabilities: z.ZodObject<{
            workerId: z.ZodString;
            hostname: z.ZodString;
            operatingSystem: z.ZodString;
            architecture: z.ZodString;
            cpu: z.ZodObject<{
                model: z.ZodString;
                cores: z.ZodNumber;
                utilization: z.ZodNumber;
            }, "strip", z.ZodTypeAny, {
                model: string;
                utilization: number;
                cores: number;
            }, {
                model: string;
                utilization: number;
                cores: number;
            }>;
            memory: z.ZodObject<{
                total: z.ZodNumber;
                available: z.ZodNumber;
                utilization: z.ZodNumber;
            }, "strip", z.ZodTypeAny, {
                utilization: number;
                total: number;
                available: number;
            }, {
                utilization: number;
                total: number;
                available: number;
            }>;
            gpus: z.ZodArray<z.ZodObject<{
                vendor: z.ZodString;
                model: z.ZodString;
                memoryTotal: z.ZodNumber;
                memoryAvailable: z.ZodNumber;
                utilization: z.ZodOptional<z.ZodNumber>;
                supportedBackends: z.ZodArray<z.ZodString, "many">;
            }, "strip", z.ZodTypeAny, {
                vendor: string;
                model: string;
                memoryTotal: number;
                memoryAvailable: number;
                supportedBackends: string[];
                utilization?: number | undefined;
            }, {
                vendor: string;
                model: string;
                memoryTotal: number;
                memoryAvailable: number;
                supportedBackends: string[];
                utilization?: number | undefined;
            }>, "many">;
            supportedRuntimes: z.ZodArray<z.ZodString, "many">;
            status: z.ZodEnum<["online", "busy", "offline"]>;
            limits: z.ZodOptional<z.ZodObject<{
                cpuLimitPercent: z.ZodOptional<z.ZodNumber>;
                memoryLimitBytes: z.ZodOptional<z.ZodNumber>;
                gpuEnabled: z.ZodDefault<z.ZodBoolean>;
            }, "strip", z.ZodTypeAny, {
                gpuEnabled: boolean;
                cpuLimitPercent?: number | undefined;
                memoryLimitBytes?: number | undefined;
            }, {
                cpuLimitPercent?: number | undefined;
                memoryLimitBytes?: number | undefined;
                gpuEnabled?: boolean | undefined;
            }>>;
            systemTelemetry: z.ZodOptional<z.ZodObject<{
                uptimeSec: z.ZodOptional<z.ZodNumber>;
                loadAvg: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
                processes: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    pid: z.ZodNumber;
                    name: z.ZodString;
                    cpuPct: z.ZodOptional<z.ZodNumber>;
                    memoryMb: z.ZodOptional<z.ZodNumber>;
                    role: z.ZodOptional<z.ZodString>;
                }, "strip", z.ZodTypeAny, {
                    pid: number;
                    name: string;
                    cpuPct?: number | undefined;
                    memoryMb?: number | undefined;
                    role?: string | undefined;
                }, {
                    pid: number;
                    name: string;
                    cpuPct?: number | undefined;
                    memoryMb?: number | undefined;
                    role?: string | undefined;
                }>, "many">>;
                services: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    status: z.ZodEnum<["running", "ready", "stopped"]>;
                    detail: z.ZodOptional<z.ZodString>;
                }, "strip", z.ZodTypeAny, {
                    status: "running" | "ready" | "stopped";
                    name: string;
                    detail?: string | undefined;
                }, {
                    status: "running" | "ready" | "stopped";
                    name: string;
                    detail?: string | undefined;
                }>, "many">>;
                gpuAdapters: z.ZodOptional<z.ZodArray<z.ZodObject<{
                    name: z.ZodString;
                    kind: z.ZodEnum<["integrated", "dedicated", "virtual"]>;
                    utilizationPct: z.ZodOptional<z.ZodNumber>;
                    vramUsedMb: z.ZodOptional<z.ZodNumber>;
                    vramTotalMb: z.ZodOptional<z.ZodNumber>;
                    sharedUsedMb: z.ZodOptional<z.ZodNumber>;
                    temperatureC: z.ZodOptional<z.ZodNumber>;
                    driverVersion: z.ZodOptional<z.ZodString>;
                }, "strip", z.ZodTypeAny, {
                    name: string;
                    kind: "integrated" | "dedicated" | "virtual";
                    utilizationPct?: number | undefined;
                    vramUsedMb?: number | undefined;
                    vramTotalMb?: number | undefined;
                    sharedUsedMb?: number | undefined;
                    temperatureC?: number | undefined;
                    driverVersion?: string | undefined;
                }, {
                    name: string;
                    kind: "integrated" | "dedicated" | "virtual";
                    utilizationPct?: number | undefined;
                    vramUsedMb?: number | undefined;
                    vramTotalMb?: number | undefined;
                    sharedUsedMb?: number | undefined;
                    temperatureC?: number | undefined;
                    driverVersion?: string | undefined;
                }>, "many">>;
                network: z.ZodOptional<z.ZodObject<{
                    adapterName: z.ZodOptional<z.ZodString>;
                    connectionType: z.ZodOptional<z.ZodEnum<["wifi", "ethernet", "other"]>>;
                    ssid: z.ZodOptional<z.ZodString>;
                    radioType: z.ZodOptional<z.ZodString>;
                    signalPct: z.ZodOptional<z.ZodNumber>;
                    linkSpeedMbps: z.ZodOptional<z.ZodNumber>;
                    rxKbps: z.ZodOptional<z.ZodNumber>;
                    txKbps: z.ZodOptional<z.ZodNumber>;
                    totalRxBytes: z.ZodOptional<z.ZodNumber>;
                    totalTxBytes: z.ZodOptional<z.ZodNumber>;
                }, "strip", z.ZodTypeAny, {
                    adapterName?: string | undefined;
                    connectionType?: "wifi" | "ethernet" | "other" | undefined;
                    ssid?: string | undefined;
                    radioType?: string | undefined;
                    signalPct?: number | undefined;
                    linkSpeedMbps?: number | undefined;
                    rxKbps?: number | undefined;
                    txKbps?: number | undefined;
                    totalRxBytes?: number | undefined;
                    totalTxBytes?: number | undefined;
                }, {
                    adapterName?: string | undefined;
                    connectionType?: "wifi" | "ethernet" | "other" | undefined;
                    ssid?: string | undefined;
                    radioType?: string | undefined;
                    signalPct?: number | undefined;
                    linkSpeedMbps?: number | undefined;
                    rxKbps?: number | undefined;
                    txKbps?: number | undefined;
                    totalRxBytes?: number | undefined;
                    totalTxBytes?: number | undefined;
                }>>;
                disk: z.ZodOptional<z.ZodObject<{
                    activePct: z.ZodOptional<z.ZodNumber>;
                    readKbps: z.ZodOptional<z.ZodNumber>;
                    writeKbps: z.ZodOptional<z.ZodNumber>;
                }, "strip", z.ZodTypeAny, {
                    activePct?: number | undefined;
                    readKbps?: number | undefined;
                    writeKbps?: number | undefined;
                }, {
                    activePct?: number | undefined;
                    readKbps?: number | undefined;
                    writeKbps?: number | undefined;
                }>>;
                taskManager: z.ZodOptional<z.ZodObject<{
                    cpuClockMhz: z.ZodOptional<z.ZodNumber>;
                    cpuMaxClockMhz: z.ZodOptional<z.ZodNumber>;
                    processCount: z.ZodOptional<z.ZodNumber>;
                    threadCount: z.ZodOptional<z.ZodNumber>;
                    handleCount: z.ZodOptional<z.ZodNumber>;
                    committedBytes: z.ZodOptional<z.ZodNumber>;
                    commitLimitBytes: z.ZodOptional<z.ZodNumber>;
                }, "strip", z.ZodTypeAny, {
                    cpuClockMhz?: number | undefined;
                    cpuMaxClockMhz?: number | undefined;
                    processCount?: number | undefined;
                    threadCount?: number | undefined;
                    handleCount?: number | undefined;
                    committedBytes?: number | undefined;
                    commitLimitBytes?: number | undefined;
                }, {
                    cpuClockMhz?: number | undefined;
                    cpuMaxClockMhz?: number | undefined;
                    processCount?: number | undefined;
                    threadCount?: number | undefined;
                    handleCount?: number | undefined;
                    committedBytes?: number | undefined;
                    commitLimitBytes?: number | undefined;
                }>>;
            }, "strip", z.ZodTypeAny, {
                uptimeSec?: number | undefined;
                loadAvg?: number[] | undefined;
                processes?: {
                    pid: number;
                    name: string;
                    cpuPct?: number | undefined;
                    memoryMb?: number | undefined;
                    role?: string | undefined;
                }[] | undefined;
                services?: {
                    status: "running" | "ready" | "stopped";
                    name: string;
                    detail?: string | undefined;
                }[] | undefined;
                gpuAdapters?: {
                    name: string;
                    kind: "integrated" | "dedicated" | "virtual";
                    utilizationPct?: number | undefined;
                    vramUsedMb?: number | undefined;
                    vramTotalMb?: number | undefined;
                    sharedUsedMb?: number | undefined;
                    temperatureC?: number | undefined;
                    driverVersion?: string | undefined;
                }[] | undefined;
                network?: {
                    adapterName?: string | undefined;
                    connectionType?: "wifi" | "ethernet" | "other" | undefined;
                    ssid?: string | undefined;
                    radioType?: string | undefined;
                    signalPct?: number | undefined;
                    linkSpeedMbps?: number | undefined;
                    rxKbps?: number | undefined;
                    txKbps?: number | undefined;
                    totalRxBytes?: number | undefined;
                    totalTxBytes?: number | undefined;
                } | undefined;
                disk?: {
                    activePct?: number | undefined;
                    readKbps?: number | undefined;
                    writeKbps?: number | undefined;
                } | undefined;
                taskManager?: {
                    cpuClockMhz?: number | undefined;
                    cpuMaxClockMhz?: number | undefined;
                    processCount?: number | undefined;
                    threadCount?: number | undefined;
                    handleCount?: number | undefined;
                    committedBytes?: number | undefined;
                    commitLimitBytes?: number | undefined;
                } | undefined;
            }, {
                uptimeSec?: number | undefined;
                loadAvg?: number[] | undefined;
                processes?: {
                    pid: number;
                    name: string;
                    cpuPct?: number | undefined;
                    memoryMb?: number | undefined;
                    role?: string | undefined;
                }[] | undefined;
                services?: {
                    status: "running" | "ready" | "stopped";
                    name: string;
                    detail?: string | undefined;
                }[] | undefined;
                gpuAdapters?: {
                    name: string;
                    kind: "integrated" | "dedicated" | "virtual";
                    utilizationPct?: number | undefined;
                    vramUsedMb?: number | undefined;
                    vramTotalMb?: number | undefined;
                    sharedUsedMb?: number | undefined;
                    temperatureC?: number | undefined;
                    driverVersion?: string | undefined;
                }[] | undefined;
                network?: {
                    adapterName?: string | undefined;
                    connectionType?: "wifi" | "ethernet" | "other" | undefined;
                    ssid?: string | undefined;
                    radioType?: string | undefined;
                    signalPct?: number | undefined;
                    linkSpeedMbps?: number | undefined;
                    rxKbps?: number | undefined;
                    txKbps?: number | undefined;
                    totalRxBytes?: number | undefined;
                    totalTxBytes?: number | undefined;
                } | undefined;
                disk?: {
                    activePct?: number | undefined;
                    readKbps?: number | undefined;
                    writeKbps?: number | undefined;
                } | undefined;
                taskManager?: {
                    cpuClockMhz?: number | undefined;
                    cpuMaxClockMhz?: number | undefined;
                    processCount?: number | undefined;
                    threadCount?: number | undefined;
                    handleCount?: number | undefined;
                    committedBytes?: number | undefined;
                    commitLimitBytes?: number | undefined;
                } | undefined;
            }>>;
        }, "strip", z.ZodTypeAny, {
            status: "online" | "busy" | "offline";
            workerId: string;
            hostname: string;
            operatingSystem: string;
            architecture: string;
            cpu: {
                model: string;
                utilization: number;
                cores: number;
            };
            memory: {
                utilization: number;
                total: number;
                available: number;
            };
            gpus: {
                vendor: string;
                model: string;
                memoryTotal: number;
                memoryAvailable: number;
                supportedBackends: string[];
                utilization?: number | undefined;
            }[];
            supportedRuntimes: string[];
            limits?: {
                gpuEnabled: boolean;
                cpuLimitPercent?: number | undefined;
                memoryLimitBytes?: number | undefined;
            } | undefined;
            systemTelemetry?: {
                uptimeSec?: number | undefined;
                loadAvg?: number[] | undefined;
                processes?: {
                    pid: number;
                    name: string;
                    cpuPct?: number | undefined;
                    memoryMb?: number | undefined;
                    role?: string | undefined;
                }[] | undefined;
                services?: {
                    status: "running" | "ready" | "stopped";
                    name: string;
                    detail?: string | undefined;
                }[] | undefined;
                gpuAdapters?: {
                    name: string;
                    kind: "integrated" | "dedicated" | "virtual";
                    utilizationPct?: number | undefined;
                    vramUsedMb?: number | undefined;
                    vramTotalMb?: number | undefined;
                    sharedUsedMb?: number | undefined;
                    temperatureC?: number | undefined;
                    driverVersion?: string | undefined;
                }[] | undefined;
                network?: {
                    adapterName?: string | undefined;
                    connectionType?: "wifi" | "ethernet" | "other" | undefined;
                    ssid?: string | undefined;
                    radioType?: string | undefined;
                    signalPct?: number | undefined;
                    linkSpeedMbps?: number | undefined;
                    rxKbps?: number | undefined;
                    txKbps?: number | undefined;
                    totalRxBytes?: number | undefined;
                    totalTxBytes?: number | undefined;
                } | undefined;
                disk?: {
                    activePct?: number | undefined;
                    readKbps?: number | undefined;
                    writeKbps?: number | undefined;
                } | undefined;
                taskManager?: {
                    cpuClockMhz?: number | undefined;
                    cpuMaxClockMhz?: number | undefined;
                    processCount?: number | undefined;
                    threadCount?: number | undefined;
                    handleCount?: number | undefined;
                    committedBytes?: number | undefined;
                    commitLimitBytes?: number | undefined;
                } | undefined;
            } | undefined;
        }, {
            status: "online" | "busy" | "offline";
            workerId: string;
            hostname: string;
            operatingSystem: string;
            architecture: string;
            cpu: {
                model: string;
                utilization: number;
                cores: number;
            };
            memory: {
                utilization: number;
                total: number;
                available: number;
            };
            gpus: {
                vendor: string;
                model: string;
                memoryTotal: number;
                memoryAvailable: number;
                supportedBackends: string[];
                utilization?: number | undefined;
            }[];
            supportedRuntimes: string[];
            limits?: {
                cpuLimitPercent?: number | undefined;
                memoryLimitBytes?: number | undefined;
                gpuEnabled?: boolean | undefined;
            } | undefined;
            systemTelemetry?: {
                uptimeSec?: number | undefined;
                loadAvg?: number[] | undefined;
                processes?: {
                    pid: number;
                    name: string;
                    cpuPct?: number | undefined;
                    memoryMb?: number | undefined;
                    role?: string | undefined;
                }[] | undefined;
                services?: {
                    status: "running" | "ready" | "stopped";
                    name: string;
                    detail?: string | undefined;
                }[] | undefined;
                gpuAdapters?: {
                    name: string;
                    kind: "integrated" | "dedicated" | "virtual";
                    utilizationPct?: number | undefined;
                    vramUsedMb?: number | undefined;
                    vramTotalMb?: number | undefined;
                    sharedUsedMb?: number | undefined;
                    temperatureC?: number | undefined;
                    driverVersion?: string | undefined;
                }[] | undefined;
                network?: {
                    adapterName?: string | undefined;
                    connectionType?: "wifi" | "ethernet" | "other" | undefined;
                    ssid?: string | undefined;
                    radioType?: string | undefined;
                    signalPct?: number | undefined;
                    linkSpeedMbps?: number | undefined;
                    rxKbps?: number | undefined;
                    txKbps?: number | undefined;
                    totalRxBytes?: number | undefined;
                    totalTxBytes?: number | undefined;
                } | undefined;
                disk?: {
                    activePct?: number | undefined;
                    readKbps?: number | undefined;
                    writeKbps?: number | undefined;
                } | undefined;
                taskManager?: {
                    cpuClockMhz?: number | undefined;
                    cpuMaxClockMhz?: number | undefined;
                    processCount?: number | undefined;
                    threadCount?: number | undefined;
                    handleCount?: number | undefined;
                    committedBytes?: number | undefined;
                    commitLimitBytes?: number | undefined;
                } | undefined;
            } | undefined;
        }>;
        daemonVersion: z.ZodDefault<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        roomId: string;
        capabilities: {
            status: "online" | "busy" | "offline";
            workerId: string;
            hostname: string;
            operatingSystem: string;
            architecture: string;
            cpu: {
                model: string;
                utilization: number;
                cores: number;
            };
            memory: {
                utilization: number;
                total: number;
                available: number;
            };
            gpus: {
                vendor: string;
                model: string;
                memoryTotal: number;
                memoryAvailable: number;
                supportedBackends: string[];
                utilization?: number | undefined;
            }[];
            supportedRuntimes: string[];
            limits?: {
                gpuEnabled: boolean;
                cpuLimitPercent?: number | undefined;
                memoryLimitBytes?: number | undefined;
            } | undefined;
            systemTelemetry?: {
                uptimeSec?: number | undefined;
                loadAvg?: number[] | undefined;
                processes?: {
                    pid: number;
                    name: string;
                    cpuPct?: number | undefined;
                    memoryMb?: number | undefined;
                    role?: string | undefined;
                }[] | undefined;
                services?: {
                    status: "running" | "ready" | "stopped";
                    name: string;
                    detail?: string | undefined;
                }[] | undefined;
                gpuAdapters?: {
                    name: string;
                    kind: "integrated" | "dedicated" | "virtual";
                    utilizationPct?: number | undefined;
                    vramUsedMb?: number | undefined;
                    vramTotalMb?: number | undefined;
                    sharedUsedMb?: number | undefined;
                    temperatureC?: number | undefined;
                    driverVersion?: string | undefined;
                }[] | undefined;
                network?: {
                    adapterName?: string | undefined;
                    connectionType?: "wifi" | "ethernet" | "other" | undefined;
                    ssid?: string | undefined;
                    radioType?: string | undefined;
                    signalPct?: number | undefined;
                    linkSpeedMbps?: number | undefined;
                    rxKbps?: number | undefined;
                    txKbps?: number | undefined;
                    totalRxBytes?: number | undefined;
                    totalTxBytes?: number | undefined;
                } | undefined;
                disk?: {
                    activePct?: number | undefined;
                    readKbps?: number | undefined;
                    writeKbps?: number | undefined;
                } | undefined;
                taskManager?: {
                    cpuClockMhz?: number | undefined;
                    cpuMaxClockMhz?: number | undefined;
                    processCount?: number | undefined;
                    threadCount?: number | undefined;
                    handleCount?: number | undefined;
                    committedBytes?: number | undefined;
                    commitLimitBytes?: number | undefined;
                } | undefined;
            } | undefined;
        };
        daemonVersion: string;
    }, {
        roomId: string;
        capabilities: {
            status: "online" | "busy" | "offline";
            workerId: string;
            hostname: string;
            operatingSystem: string;
            architecture: string;
            cpu: {
                model: string;
                utilization: number;
                cores: number;
            };
            memory: {
                utilization: number;
                total: number;
                available: number;
            };
            gpus: {
                vendor: string;
                model: string;
                memoryTotal: number;
                memoryAvailable: number;
                supportedBackends: string[];
                utilization?: number | undefined;
            }[];
            supportedRuntimes: string[];
            limits?: {
                cpuLimitPercent?: number | undefined;
                memoryLimitBytes?: number | undefined;
                gpuEnabled?: boolean | undefined;
            } | undefined;
            systemTelemetry?: {
                uptimeSec?: number | undefined;
                loadAvg?: number[] | undefined;
                processes?: {
                    pid: number;
                    name: string;
                    cpuPct?: number | undefined;
                    memoryMb?: number | undefined;
                    role?: string | undefined;
                }[] | undefined;
                services?: {
                    status: "running" | "ready" | "stopped";
                    name: string;
                    detail?: string | undefined;
                }[] | undefined;
                gpuAdapters?: {
                    name: string;
                    kind: "integrated" | "dedicated" | "virtual";
                    utilizationPct?: number | undefined;
                    vramUsedMb?: number | undefined;
                    vramTotalMb?: number | undefined;
                    sharedUsedMb?: number | undefined;
                    temperatureC?: number | undefined;
                    driverVersion?: string | undefined;
                }[] | undefined;
                network?: {
                    adapterName?: string | undefined;
                    connectionType?: "wifi" | "ethernet" | "other" | undefined;
                    ssid?: string | undefined;
                    radioType?: string | undefined;
                    signalPct?: number | undefined;
                    linkSpeedMbps?: number | undefined;
                    rxKbps?: number | undefined;
                    txKbps?: number | undefined;
                    totalRxBytes?: number | undefined;
                    totalTxBytes?: number | undefined;
                } | undefined;
                disk?: {
                    activePct?: number | undefined;
                    readKbps?: number | undefined;
                    writeKbps?: number | undefined;
                } | undefined;
                taskManager?: {
                    cpuClockMhz?: number | undefined;
                    cpuMaxClockMhz?: number | undefined;
                    processCount?: number | undefined;
                    threadCount?: number | undefined;
                    handleCount?: number | undefined;
                    committedBytes?: number | undefined;
                    commitLimitBytes?: number | undefined;
                } | undefined;
            } | undefined;
        };
        daemonVersion?: string | undefined;
    }>;
    readonly "worker.heartbeat": z.ZodObject<{
        workerId: z.ZodString;
        roomId: z.ZodString;
        status: z.ZodEnum<["online", "busy", "offline"]>;
        cpuUtilization: z.ZodNumber;
        memoryAvailable: z.ZodNumber;
        memoryUtilization: z.ZodNumber;
        gpuUtilizations: z.ZodDefault<z.ZodArray<z.ZodNumber, "many">>;
        activeTaskIds: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        systemTelemetry: z.ZodOptional<z.ZodObject<{
            uptimeSec: z.ZodOptional<z.ZodNumber>;
            loadAvg: z.ZodOptional<z.ZodArray<z.ZodNumber, "many">>;
            processes: z.ZodOptional<z.ZodArray<z.ZodObject<{
                pid: z.ZodNumber;
                name: z.ZodString;
                cpuPct: z.ZodOptional<z.ZodNumber>;
                memoryMb: z.ZodOptional<z.ZodNumber>;
                role: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                pid: number;
                name: string;
                cpuPct?: number | undefined;
                memoryMb?: number | undefined;
                role?: string | undefined;
            }, {
                pid: number;
                name: string;
                cpuPct?: number | undefined;
                memoryMb?: number | undefined;
                role?: string | undefined;
            }>, "many">>;
            services: z.ZodOptional<z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                status: z.ZodEnum<["running", "ready", "stopped"]>;
                detail: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                status: "running" | "ready" | "stopped";
                name: string;
                detail?: string | undefined;
            }, {
                status: "running" | "ready" | "stopped";
                name: string;
                detail?: string | undefined;
            }>, "many">>;
            gpuAdapters: z.ZodOptional<z.ZodArray<z.ZodObject<{
                name: z.ZodString;
                kind: z.ZodEnum<["integrated", "dedicated", "virtual"]>;
                utilizationPct: z.ZodOptional<z.ZodNumber>;
                vramUsedMb: z.ZodOptional<z.ZodNumber>;
                vramTotalMb: z.ZodOptional<z.ZodNumber>;
                sharedUsedMb: z.ZodOptional<z.ZodNumber>;
                temperatureC: z.ZodOptional<z.ZodNumber>;
                driverVersion: z.ZodOptional<z.ZodString>;
            }, "strip", z.ZodTypeAny, {
                name: string;
                kind: "integrated" | "dedicated" | "virtual";
                utilizationPct?: number | undefined;
                vramUsedMb?: number | undefined;
                vramTotalMb?: number | undefined;
                sharedUsedMb?: number | undefined;
                temperatureC?: number | undefined;
                driverVersion?: string | undefined;
            }, {
                name: string;
                kind: "integrated" | "dedicated" | "virtual";
                utilizationPct?: number | undefined;
                vramUsedMb?: number | undefined;
                vramTotalMb?: number | undefined;
                sharedUsedMb?: number | undefined;
                temperatureC?: number | undefined;
                driverVersion?: string | undefined;
            }>, "many">>;
            network: z.ZodOptional<z.ZodObject<{
                adapterName: z.ZodOptional<z.ZodString>;
                connectionType: z.ZodOptional<z.ZodEnum<["wifi", "ethernet", "other"]>>;
                ssid: z.ZodOptional<z.ZodString>;
                radioType: z.ZodOptional<z.ZodString>;
                signalPct: z.ZodOptional<z.ZodNumber>;
                linkSpeedMbps: z.ZodOptional<z.ZodNumber>;
                rxKbps: z.ZodOptional<z.ZodNumber>;
                txKbps: z.ZodOptional<z.ZodNumber>;
                totalRxBytes: z.ZodOptional<z.ZodNumber>;
                totalTxBytes: z.ZodOptional<z.ZodNumber>;
            }, "strip", z.ZodTypeAny, {
                adapterName?: string | undefined;
                connectionType?: "wifi" | "ethernet" | "other" | undefined;
                ssid?: string | undefined;
                radioType?: string | undefined;
                signalPct?: number | undefined;
                linkSpeedMbps?: number | undefined;
                rxKbps?: number | undefined;
                txKbps?: number | undefined;
                totalRxBytes?: number | undefined;
                totalTxBytes?: number | undefined;
            }, {
                adapterName?: string | undefined;
                connectionType?: "wifi" | "ethernet" | "other" | undefined;
                ssid?: string | undefined;
                radioType?: string | undefined;
                signalPct?: number | undefined;
                linkSpeedMbps?: number | undefined;
                rxKbps?: number | undefined;
                txKbps?: number | undefined;
                totalRxBytes?: number | undefined;
                totalTxBytes?: number | undefined;
            }>>;
            disk: z.ZodOptional<z.ZodObject<{
                activePct: z.ZodOptional<z.ZodNumber>;
                readKbps: z.ZodOptional<z.ZodNumber>;
                writeKbps: z.ZodOptional<z.ZodNumber>;
            }, "strip", z.ZodTypeAny, {
                activePct?: number | undefined;
                readKbps?: number | undefined;
                writeKbps?: number | undefined;
            }, {
                activePct?: number | undefined;
                readKbps?: number | undefined;
                writeKbps?: number | undefined;
            }>>;
            taskManager: z.ZodOptional<z.ZodObject<{
                cpuClockMhz: z.ZodOptional<z.ZodNumber>;
                cpuMaxClockMhz: z.ZodOptional<z.ZodNumber>;
                processCount: z.ZodOptional<z.ZodNumber>;
                threadCount: z.ZodOptional<z.ZodNumber>;
                handleCount: z.ZodOptional<z.ZodNumber>;
                committedBytes: z.ZodOptional<z.ZodNumber>;
                commitLimitBytes: z.ZodOptional<z.ZodNumber>;
            }, "strip", z.ZodTypeAny, {
                cpuClockMhz?: number | undefined;
                cpuMaxClockMhz?: number | undefined;
                processCount?: number | undefined;
                threadCount?: number | undefined;
                handleCount?: number | undefined;
                committedBytes?: number | undefined;
                commitLimitBytes?: number | undefined;
            }, {
                cpuClockMhz?: number | undefined;
                cpuMaxClockMhz?: number | undefined;
                processCount?: number | undefined;
                threadCount?: number | undefined;
                handleCount?: number | undefined;
                committedBytes?: number | undefined;
                commitLimitBytes?: number | undefined;
            }>>;
        }, "strip", z.ZodTypeAny, {
            uptimeSec?: number | undefined;
            loadAvg?: number[] | undefined;
            processes?: {
                pid: number;
                name: string;
                cpuPct?: number | undefined;
                memoryMb?: number | undefined;
                role?: string | undefined;
            }[] | undefined;
            services?: {
                status: "running" | "ready" | "stopped";
                name: string;
                detail?: string | undefined;
            }[] | undefined;
            gpuAdapters?: {
                name: string;
                kind: "integrated" | "dedicated" | "virtual";
                utilizationPct?: number | undefined;
                vramUsedMb?: number | undefined;
                vramTotalMb?: number | undefined;
                sharedUsedMb?: number | undefined;
                temperatureC?: number | undefined;
                driverVersion?: string | undefined;
            }[] | undefined;
            network?: {
                adapterName?: string | undefined;
                connectionType?: "wifi" | "ethernet" | "other" | undefined;
                ssid?: string | undefined;
                radioType?: string | undefined;
                signalPct?: number | undefined;
                linkSpeedMbps?: number | undefined;
                rxKbps?: number | undefined;
                txKbps?: number | undefined;
                totalRxBytes?: number | undefined;
                totalTxBytes?: number | undefined;
            } | undefined;
            disk?: {
                activePct?: number | undefined;
                readKbps?: number | undefined;
                writeKbps?: number | undefined;
            } | undefined;
            taskManager?: {
                cpuClockMhz?: number | undefined;
                cpuMaxClockMhz?: number | undefined;
                processCount?: number | undefined;
                threadCount?: number | undefined;
                handleCount?: number | undefined;
                committedBytes?: number | undefined;
                commitLimitBytes?: number | undefined;
            } | undefined;
        }, {
            uptimeSec?: number | undefined;
            loadAvg?: number[] | undefined;
            processes?: {
                pid: number;
                name: string;
                cpuPct?: number | undefined;
                memoryMb?: number | undefined;
                role?: string | undefined;
            }[] | undefined;
            services?: {
                status: "running" | "ready" | "stopped";
                name: string;
                detail?: string | undefined;
            }[] | undefined;
            gpuAdapters?: {
                name: string;
                kind: "integrated" | "dedicated" | "virtual";
                utilizationPct?: number | undefined;
                vramUsedMb?: number | undefined;
                vramTotalMb?: number | undefined;
                sharedUsedMb?: number | undefined;
                temperatureC?: number | undefined;
                driverVersion?: string | undefined;
            }[] | undefined;
            network?: {
                adapterName?: string | undefined;
                connectionType?: "wifi" | "ethernet" | "other" | undefined;
                ssid?: string | undefined;
                radioType?: string | undefined;
                signalPct?: number | undefined;
                linkSpeedMbps?: number | undefined;
                rxKbps?: number | undefined;
                txKbps?: number | undefined;
                totalRxBytes?: number | undefined;
                totalTxBytes?: number | undefined;
            } | undefined;
            disk?: {
                activePct?: number | undefined;
                readKbps?: number | undefined;
                writeKbps?: number | undefined;
            } | undefined;
            taskManager?: {
                cpuClockMhz?: number | undefined;
                cpuMaxClockMhz?: number | undefined;
                processCount?: number | undefined;
                threadCount?: number | undefined;
                handleCount?: number | undefined;
                committedBytes?: number | undefined;
                commitLimitBytes?: number | undefined;
            } | undefined;
        }>>;
    }, "strip", z.ZodTypeAny, {
        status: "online" | "busy" | "offline";
        memoryAvailable: number;
        workerId: string;
        roomId: string;
        cpuUtilization: number;
        memoryUtilization: number;
        gpuUtilizations: number[];
        activeTaskIds: string[];
        systemTelemetry?: {
            uptimeSec?: number | undefined;
            loadAvg?: number[] | undefined;
            processes?: {
                pid: number;
                name: string;
                cpuPct?: number | undefined;
                memoryMb?: number | undefined;
                role?: string | undefined;
            }[] | undefined;
            services?: {
                status: "running" | "ready" | "stopped";
                name: string;
                detail?: string | undefined;
            }[] | undefined;
            gpuAdapters?: {
                name: string;
                kind: "integrated" | "dedicated" | "virtual";
                utilizationPct?: number | undefined;
                vramUsedMb?: number | undefined;
                vramTotalMb?: number | undefined;
                sharedUsedMb?: number | undefined;
                temperatureC?: number | undefined;
                driverVersion?: string | undefined;
            }[] | undefined;
            network?: {
                adapterName?: string | undefined;
                connectionType?: "wifi" | "ethernet" | "other" | undefined;
                ssid?: string | undefined;
                radioType?: string | undefined;
                signalPct?: number | undefined;
                linkSpeedMbps?: number | undefined;
                rxKbps?: number | undefined;
                txKbps?: number | undefined;
                totalRxBytes?: number | undefined;
                totalTxBytes?: number | undefined;
            } | undefined;
            disk?: {
                activePct?: number | undefined;
                readKbps?: number | undefined;
                writeKbps?: number | undefined;
            } | undefined;
            taskManager?: {
                cpuClockMhz?: number | undefined;
                cpuMaxClockMhz?: number | undefined;
                processCount?: number | undefined;
                threadCount?: number | undefined;
                handleCount?: number | undefined;
                committedBytes?: number | undefined;
                commitLimitBytes?: number | undefined;
            } | undefined;
        } | undefined;
    }, {
        status: "online" | "busy" | "offline";
        memoryAvailable: number;
        workerId: string;
        roomId: string;
        cpuUtilization: number;
        memoryUtilization: number;
        systemTelemetry?: {
            uptimeSec?: number | undefined;
            loadAvg?: number[] | undefined;
            processes?: {
                pid: number;
                name: string;
                cpuPct?: number | undefined;
                memoryMb?: number | undefined;
                role?: string | undefined;
            }[] | undefined;
            services?: {
                status: "running" | "ready" | "stopped";
                name: string;
                detail?: string | undefined;
            }[] | undefined;
            gpuAdapters?: {
                name: string;
                kind: "integrated" | "dedicated" | "virtual";
                utilizationPct?: number | undefined;
                vramUsedMb?: number | undefined;
                vramTotalMb?: number | undefined;
                sharedUsedMb?: number | undefined;
                temperatureC?: number | undefined;
                driverVersion?: string | undefined;
            }[] | undefined;
            network?: {
                adapterName?: string | undefined;
                connectionType?: "wifi" | "ethernet" | "other" | undefined;
                ssid?: string | undefined;
                radioType?: string | undefined;
                signalPct?: number | undefined;
                linkSpeedMbps?: number | undefined;
                rxKbps?: number | undefined;
                txKbps?: number | undefined;
                totalRxBytes?: number | undefined;
                totalTxBytes?: number | undefined;
            } | undefined;
            disk?: {
                activePct?: number | undefined;
                readKbps?: number | undefined;
                writeKbps?: number | undefined;
            } | undefined;
            taskManager?: {
                cpuClockMhz?: number | undefined;
                cpuMaxClockMhz?: number | undefined;
                processCount?: number | undefined;
                threadCount?: number | undefined;
                handleCount?: number | undefined;
                committedBytes?: number | undefined;
                commitLimitBytes?: number | undefined;
            } | undefined;
        } | undefined;
        gpuUtilizations?: number[] | undefined;
        activeTaskIds?: string[] | undefined;
    }>;
    readonly "worker.status": z.ZodObject<{
        workerId: z.ZodString;
        roomId: z.ZodString;
        status: z.ZodEnum<["online", "busy", "offline"]>;
        reason: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        status: "online" | "busy" | "offline";
        workerId: string;
        roomId: string;
        reason?: string | undefined;
    }, {
        status: "online" | "busy" | "offline";
        workerId: string;
        roomId: string;
        reason?: string | undefined;
    }>;
    readonly "job.submit": z.ZodObject<{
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
                type: z.ZodDefault<z.ZodEnum<["none", "concat-npy-rows", "collect-json"]>>;
                outputFilename: z.ZodOptional<z.ZodString>;
                metadata: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
            }, "strip", z.ZodTypeAny, {
                type: "none" | "concat-npy-rows" | "collect-json";
                outputFilename?: string | undefined;
                metadata?: Record<string, unknown> | undefined;
            }, {
                type?: "none" | "concat-npy-rows" | "collect-json" | undefined;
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
                type: "none" | "concat-npy-rows" | "collect-json";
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
                type?: "none" | "concat-npy-rows" | "collect-json" | undefined;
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
                type: "none" | "concat-npy-rows" | "collect-json";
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
                type?: "none" | "concat-npy-rows" | "collect-json" | undefined;
                outputFilename?: string | undefined;
                metadata?: Record<string, unknown> | undefined;
            } | undefined;
        };
    }>;
    readonly "job.accepted": z.ZodObject<{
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
    readonly "job.cancel": z.ZodObject<{
        jobId: z.ZodString;
        reason: z.ZodOptional<z.ZodString>;
        taskId: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        jobId: string;
        taskId?: string | undefined;
        reason?: string | undefined;
    }, {
        jobId: string;
        taskId?: string | undefined;
        reason?: string | undefined;
    }>;
    readonly "job.completed": z.ZodObject<{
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
    readonly "job.failed": z.ZodObject<{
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
    readonly "job.log": z.ZodObject<{
        jobId: z.ZodString;
        taskId: z.ZodString;
        workerId: z.ZodString;
        stream: z.ZodEnum<["stdout", "stderr", "system"]>;
        line: z.ZodString;
        ts: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        workerId: string;
        taskId: string;
        ts: number;
        jobId: string;
        stream: "stdout" | "stderr" | "system";
        line: string;
    }, {
        workerId: string;
        taskId: string;
        ts: number;
        jobId: string;
        stream: "stdout" | "stderr" | "system";
        line: string;
    }>;
    readonly "task.assign": z.ZodObject<{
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
            roomId: string;
            jobId: string;
            attempt: number;
            metadata?: Record<string, unknown> | undefined;
        }, {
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
            roomId: string;
            jobId: string;
            attempt: number;
            metadata?: Record<string, unknown> | undefined;
        }>;
        signature: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        manifest: {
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
            roomId: string;
            jobId: string;
            attempt: number;
            metadata?: Record<string, unknown> | undefined;
        };
        signature: string;
    }, {
        manifest: {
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
            roomId: string;
            jobId: string;
            attempt: number;
            metadata?: Record<string, unknown> | undefined;
        };
        signature: string;
    }>;
    readonly "task.started": z.ZodObject<{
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
    readonly "task.progress": z.ZodObject<{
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
    readonly "task.completed": z.ZodObject<{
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
    readonly "task.failed": z.ZodObject<{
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
    readonly "task.cancel": z.ZodObject<{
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
    readonly "task.pull": z.ZodObject<{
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
    readonly "task.yield": z.ZodObject<{
        workerId: z.ZodString;
        roomId: z.ZodString;
        taskId: z.ZodString;
        reason: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        workerId: string;
        taskId: string;
        roomId: string;
        reason?: string | undefined;
    }, {
        workerId: string;
        taskId: string;
        roomId: string;
        reason?: string | undefined;
    }>;
    readonly "artifact.request": z.ZodObject<{
        artifactId: z.ZodString;
        roomId: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        artifactId: string;
        roomId: string;
    }, {
        artifactId: string;
        roomId: string;
    }>;
    readonly "artifact.response": z.ZodObject<{
        artifactId: z.ZodString;
        exists: z.ZodBoolean;
        sha256: z.ZodOptional<z.ZodString>;
        sizeBytes: z.ZodOptional<z.ZodNumber>;
        downloadPath: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        artifactId: string;
        exists: boolean;
        sha256?: string | undefined;
        sizeBytes?: number | undefined;
        downloadPath?: string | undefined;
    }, {
        artifactId: string;
        exists: boolean;
        sha256?: string | undefined;
        sizeBytes?: number | undefined;
        downloadPath?: string | undefined;
    }>;
    readonly error: z.ZodObject<{
        code: z.ZodEnum<["NOT_IMPLEMENTED", "UNSUPPORTED_PROTOCOL_VERSION", "FRAME_TOO_LARGE", "INVALID_MESSAGE", "AUTH_FAILED", "INVALID_SIGNATURE", "ROOM_NOT_FOUND", "WORKER_NOT_FOUND", "JOB_NOT_FOUND", "NO_ELIGIBLE_WORKER", "TIMEOUT", "CANCELLED", "ARTIFACT_CORRUPT", "EXECUTION_FAILED", "INTERNAL_ERROR"]>;
        message: z.ZodString;
        refId: z.ZodOptional<z.ZodString>;
        details: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodUnknown>>;
    }, "strip", z.ZodTypeAny, {
        code: "NOT_IMPLEMENTED" | "UNSUPPORTED_PROTOCOL_VERSION" | "FRAME_TOO_LARGE" | "INVALID_MESSAGE" | "AUTH_FAILED" | "INVALID_SIGNATURE" | "ROOM_NOT_FOUND" | "WORKER_NOT_FOUND" | "JOB_NOT_FOUND" | "NO_ELIGIBLE_WORKER" | "TIMEOUT" | "CANCELLED" | "ARTIFACT_CORRUPT" | "EXECUTION_FAILED" | "INTERNAL_ERROR";
        message: string;
        refId?: string | undefined;
        details?: Record<string, unknown> | undefined;
    }, {
        code: "NOT_IMPLEMENTED" | "UNSUPPORTED_PROTOCOL_VERSION" | "FRAME_TOO_LARGE" | "INVALID_MESSAGE" | "AUTH_FAILED" | "INVALID_SIGNATURE" | "ROOM_NOT_FOUND" | "WORKER_NOT_FOUND" | "JOB_NOT_FOUND" | "NO_ELIGIBLE_WORKER" | "TIMEOUT" | "CANCELLED" | "ARTIFACT_CORRUPT" | "EXECUTION_FAILED" | "INTERNAL_ERROR";
        message: string;
        refId?: string | undefined;
        details?: Record<string, unknown> | undefined;
    }>;
    readonly ack: z.ZodObject<{
        refId: z.ZodString;
        ok: z.ZodBoolean;
        message: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        refId: string;
        ok: boolean;
        message?: string | undefined;
    }, {
        refId: string;
        ok: boolean;
        message?: string | undefined;
    }>;
};
//# sourceMappingURL=schemas.d.ts.map