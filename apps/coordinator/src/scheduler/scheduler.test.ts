import { describe, expect, it } from "vitest";
import {
  ResourceScheduler,
  type SchedulableTask,
  type SchedulableWorker,
} from "./scheduler.js";

function makeWorker(overrides: Partial<SchedulableWorker> & { workerId: string }): SchedulableWorker {
  return {
    workerId: overrides.workerId,
    status: overrides.status ?? "online",
    completedTasks: overrides.completedTasks ?? 0,
    failedTasks: overrides.failedTasks ?? 0,
    heartbeatJitterMs: overrides.heartbeatJitterMs ?? 10,
    capabilities: {
      workerId: overrides.workerId,
      hostname: `${overrides.workerId}.local`,
      operatingSystem: "linux",
      architecture: "x86_64",
      cpu: { model: "Test CPU", cores: 8, utilization: 10 },
      memory: {
        total: 16 * 1024 ** 3,
        available: 12 * 1024 ** 3,
        utilization: 25,
      },
      gpus: [],
      supportedRuntimes: ["python"],
      status: overrides.status ?? "online",
      limits: { gpuEnabled: false },
      ...overrides.capabilities,
    },
  };
}

function makeTask(overrides: Partial<SchedulableTask> & { taskId: string }): SchedulableTask {
  return {
    taskId: overrides.taskId,
    runtime: overrides.runtime ?? "python",
    priority: overrides.priority ?? 50,
    resources: {
      cpu: 2,
      memoryBytes: 2 * 1024 ** 3,
      gpu: "none",
      ...overrides.resources,
    },
  };
}

describe("ResourceScheduler", () => {
  it("selects compatible worker and returns null when runtime or resources do not fit", () => {
    const scheduler = new ResourceScheduler();
    const w = makeWorker({ workerId: "w-1" });

    expect(scheduler.select(makeTask({ taskId: "t-1" }), [w])?.workerId).toBe("w-1");

    // Runtime mismatch
    expect(
      scheduler.select(makeTask({ taskId: "t-2", runtime: "wasm" }), [w]),
    ).toBeNull();

    // CPU too high
    expect(
      scheduler.select(makeTask({ taskId: "t-3", resources: { cpu: 16, memoryBytes: 1024, gpu: "none" } }), [w]),
    ).toBeNull();

    // Memory too high
    expect(
      scheduler.select(
        makeTask({
          taskId: "t-4",
          resources: { cpu: 1, memoryBytes: 32 * 1024 ** 3, gpu: "none" },
        }),
        [w],
      ),
    ).toBeNull();

    // Offline worker ignored
    expect(
      scheduler.select(makeTask({ taskId: "t-5" }), [makeWorker({ workerId: "w-off", status: "offline" })]),
    ).toBeNull();
  });

  it("enforces worker contribution limits (--cpu-limit and --memory-limit)", () => {
    const scheduler = new ResourceScheduler();
    const capped = makeWorker({
      workerId: "w-capped",
      capabilities: {
        workerId: "w-capped",
        hostname: "h",
        operatingSystem: "linux",
        architecture: "x86_64",
        cpu: { model: "CPU", cores: 8, utilization: 0 },
        memory: { total: 16 * 1024 ** 3, available: 14 * 1024 ** 3, utilization: 10 },
        gpus: [],
        supportedRuntimes: ["python"],
        status: "online",
        limits: {
          cpuLimitPercent: 25, // max 2 cores
          memoryLimitBytes: 3 * 1024 ** 3, // max 3 GiB
          gpuEnabled: false,
        },
      },
    });

    expect(
      scheduler.select(makeTask({ taskId: "t-ok", resources: { cpu: 2, memoryBytes: 2 * 1024 ** 3, gpu: "none" } }), [
        capped,
      ])?.workerId,
    ).toBe("w-capped");

    expect(
      scheduler.select(makeTask({ taskId: "t-cpu", resources: { cpu: 3, memoryBytes: 1024 ** 3, gpu: "none" } }), [
        capped,
      ]),
    ).toBeNull();

    expect(
      scheduler.select(makeTask({ taskId: "t-mem", resources: { cpu: 1, memoryBytes: 4 * 1024 ** 3, gpu: "none" } }), [
        capped,
      ]),
    ).toBeNull();
  });

  it("prevents overcommitting via active reservations and restores capacity on release", () => {
    const scheduler = new ResourceScheduler();
    const w = makeWorker({ workerId: "w-1" }); // 8 cores, 12 GiB available

    const t1 = makeTask({ taskId: "t-1", resources: { cpu: 4, memoryBytes: 5 * 1024 ** 3, gpu: "none" } });
    const t2 = makeTask({ taskId: "t-2", resources: { cpu: 4, memoryBytes: 5 * 1024 ** 3, gpu: "none" } });
    const t3 = makeTask({ taskId: "t-3", resources: { cpu: 1, memoryBytes: 1 * 1024 ** 3, gpu: "none" } });

    expect(scheduler.select(t1, [w])?.workerId).toBe("w-1");
    scheduler.reserve(t1, "w-1");

    expect(scheduler.select(t2, [w])?.workerId).toBe("w-1");
    scheduler.reserve(t2, "w-1");

    // 8/8 cores reserved -> must refuse t3 (no overcommit!)
    expect(scheduler.select(t3, [w])).toBeNull();

    // Release t1 -> t3 now fits
    expect(scheduler.release("t-1")).toBe(true);
    expect(scheduler.select(t3, [w])?.workerId).toBe("w-1");
  });

  it("breaks ties deterministically by workerId and spreads work across workers", () => {
    const scheduler = new ResourceScheduler();
    const wB = makeWorker({ workerId: "worker-b" });
    const wA = makeWorker({ workerId: "worker-a" });

    const t1 = makeTask({ taskId: "t-1", resources: { cpu: 2, memoryBytes: 1024 ** 3, gpu: "none" } });
    const first = scheduler.select(t1, [wB, wA]);
    expect(first?.workerId).toBe("worker-a");
    scheduler.reserve(t1, first!.workerId);

    // Second task should go to worker-b since worker-a now has lower free capacity
    const t2 = makeTask({ taskId: "t-2", resources: { cpu: 2, memoryBytes: 1024 ** 3, gpu: "none" } });
    const second = scheduler.select(t2, [wB, wA]);
    expect(second?.workerId).toBe("worker-b");
  });

  it("filters by GPU requirement, backend, VRAM, and opt-in flag", () => {
    const scheduler = new ResourceScheduler();
    const cpuOnly = makeWorker({ workerId: "w-cpu" });
    const gpuNode = makeWorker({
      workerId: "w-gpu",
      capabilities: {
        workerId: "w-gpu",
        hostname: "gpu-host",
        operatingSystem: "linux",
        architecture: "x86_64",
        cpu: { model: "CPU", cores: 8, utilization: 10 },
        memory: { total: 32 * 1024 ** 3, available: 24 * 1024 ** 3, utilization: 25 },
        gpus: [
          {
            vendor: "NVIDIA",
            model: "RTX 4090",
            memoryTotal: 24 * 1024 ** 3,
            memoryAvailable: 20 * 1024 ** 3,
            utilization: 5,
            supportedBackends: ["cuda"],
          },
        ],
        supportedRuntimes: ["python"],
        status: "online",
        limits: { gpuEnabled: true },
      },
    });

    const gpuTask = makeTask({
      taskId: "t-gpu-1",
      resources: {
        cpu: 2,
        memoryBytes: 2 * 1024 ** 3,
        gpu: "required",
        gpuBackend: "cuda",
        gpuMemoryBytes: 8 * 1024 ** 3,
      },
    });

    expect(scheduler.select(gpuTask, [cpuOnly, gpuNode])?.workerId).toBe("w-gpu");
    scheduler.reserve(gpuTask, "w-gpu");

    // Second GPU task cannot overcommit the single GPU
    expect(scheduler.select({ ...gpuTask, taskId: "t-gpu-2" }, [cpuOnly, gpuNode])).toBeNull();

    // Backend mismatch (rocm vs cuda) rejected even after release
    scheduler.release("t-gpu-1");
    expect(
      scheduler.select(
        { ...gpuTask, taskId: "t-rocm", resources: { ...gpuTask.resources, gpuBackend: "rocm" } },
        [gpuNode],
      ),
    ).toBeNull();
  });

  it("releases all reservations on worker loss so tasks can be reassigned", () => {
    const scheduler = new ResourceScheduler();
    const w1 = makeWorker({ workerId: "w-1" });
    const w2 = makeWorker({ workerId: "w-2" });

    const t1 = makeTask({ taskId: "t-1", resources: { cpu: 4, memoryBytes: 2 * 1024 ** 3, gpu: "none" } });
    scheduler.reserve(t1, "w-1");
    expect(scheduler.listReservations("w-1")).toHaveLength(1);

    const released = scheduler.releaseForWorker("w-1");
    expect(released).toHaveLength(1);
    expect(scheduler.listReservations("w-1")).toHaveLength(0);

    // Reassign to surviving worker w-2
    const reassigned = scheduler.select(t1, [{ ...w1, status: "offline" }, w2]);
    expect(reassigned?.workerId).toBe("w-2");
  });

  it("spreads multi-shard optional/required GPU jobs evenly across connected GPU nodes", () => {
    const scheduler = new ResourceScheduler();
    const makeGpuNode = (id: string) =>
      makeWorker({
        workerId: id,
        capabilities: {
          workerId: id,
          hostname: id,
          operatingSystem: "windows",
          architecture: "x86_64",
          cpu: { model: "CPU", cores: 8, utilization: 10 },
          memory: { total: 32 * 1024 ** 3, available: 24 * 1024 ** 3, utilization: 25 },
          gpus: [
            {
              vendor: "NVIDIA",
              model: "RTX GPU",
              memoryTotal: 12 * 1024 ** 3,
              memoryAvailable: 10 * 1024 ** 3,
              utilization: 10,
              supportedBackends: ["cuda"],
            },
          ],
          supportedRuntimes: ["python", "gpu"],
          status: "online",
          limits: { gpuEnabled: true },
        },
      });

    const gpuA = makeGpuNode("gpu-node-a");
    const gpuB = makeGpuNode("gpu-node-b");

    const t0 = makeTask({ taskId: "ml-0", resources: { cpu: 1, memoryBytes: 1024 ** 3, gpu: "optional" } });
    const first = scheduler.select(t0, [gpuA, gpuB]);
    expect(first?.workerId).toBe("gpu-node-a");
    scheduler.reserve(t0, first!.workerId);

    const t1 = makeTask({ taskId: "ml-1", resources: { cpu: 1, memoryBytes: 1024 ** 3, gpu: "optional" } });
    const second = scheduler.select(t1, [gpuA, gpuB]);
    expect(second?.workerId).toBe("gpu-node-b");
  });
});
