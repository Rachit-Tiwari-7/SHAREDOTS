import { z } from "zod";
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
//# sourceMappingURL=worker.d.ts.map