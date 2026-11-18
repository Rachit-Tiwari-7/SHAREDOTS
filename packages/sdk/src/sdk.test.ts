import { describe, expect, it } from "vitest";
import { formatBytes, normalizeResources, parseMemoryBytes, summarizeWorkers } from "./index.js";

describe("sharedots SDK utilities", () => {
  it("normalizes resource specifications and formats byte sizes", () => {
    const res = normalizeResources({ cpu: 4, memory: "4GB", gpu: "optional" });
    expect(res.cpu).toBe(4);
    expect(parseMemoryBytes(res.memory)).toBe(4 * 1024 ** 3);
    expect(formatBytes(1024 ** 3)).toBe("1.00 GB");
    expect(formatBytes(512)).toBe("512 B");
  });

  it("summarizes online workers accurately without counting offline workers", () => {
    const summary = summarizeWorkers([
      {
        workerId: "w-1",
        roomId: "r-1",
        status: "online",
        lastHeartbeatAt: Date.now(),
        registeredAt: Date.now(),
        activeTaskIds: [],
        completedTasks: 2,
        failedTasks: 0,
        capabilities: {
          workerId: "w-1",
          hostname: "host-a",
          operatingSystem: "linux",
          architecture: "x86_64",
          cpu: { model: "CPU", cores: 8, utilization: 10 },
          memory: { total: 16 * 1024 ** 3, available: 10 * 1024 ** 3, utilization: 37.5 },
          gpus: [],
          supportedRuntimes: ["python"],
          status: "online",
        },
      },
      {
        workerId: "w-2",
        roomId: "r-1",
        status: "offline",
        lastHeartbeatAt: Date.now() - 60_000,
        registeredAt: Date.now() - 120_000,
        activeTaskIds: [],
        completedTasks: 0,
        failedTasks: 1,
        capabilities: {
          workerId: "w-2",
          hostname: "host-b",
          operatingSystem: "linux",
          architecture: "x86_64",
          cpu: { model: "CPU", cores: 16, utilization: 0 },
          memory: { total: 32 * 1024 ** 3, available: 32 * 1024 ** 3, utilization: 0 },
          gpus: [],
          supportedRuntimes: ["python"],
          status: "offline",
        },
      },
    ]);

    expect(summary.total).toBe(2);
    expect(summary.online).toBe(1);
    expect(summary.totalCpuCores).toBe(8);
    expect(summary.totalGpus).toBe(0);
  });
});
