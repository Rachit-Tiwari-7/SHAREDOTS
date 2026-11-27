import { describe, expect, it } from "vitest";
import {
  classifyGpuKind,
  getHostTelemetrySnapshot,
  gpuAdaptersToWorkerGpus,
  parseNvidiaSmiOutput,
  sampleCpuUtilizationPct,
} from "./host-telemetry.js";
import { SystemTelemetrySchema } from "./schemas/worker.js";

describe("@sharedots/protocol host-telemetry", () => {
  it("classifies integrated, dedicated, and virtual GPU adapters accurately", () => {
    expect(classifyGpuKind("Intel(R) Iris(R) Xe Graphics")).toBe("integrated");
    expect(classifyGpuKind("AMD Radeon(TM) Graphics")).toBe("integrated");
    expect(classifyGpuKind("NVIDIA GeForce RTX 4060 Laptop GPU")).toBe("dedicated");
    expect(classifyGpuKind("AMD Radeon RX 7800 XT")).toBe("dedicated");
    expect(classifyGpuKind("Microsoft Basic Display Driver")).toBe("virtual");
    expect(classifyGpuKind("Parsec Virtual Display Adapter")).toBe("virtual");
  });

  it("parses nvidia-smi CSV output and skips unavailable metrics", () => {
    const rows = parseNvidiaSmiOutput([
      "NVIDIA GeForce RTX 4060 Laptop GPU, 37, 1450, 8192, 58",
      "NVIDIA GeForce GTX 1650, [N/A], 512, 4096, [Not Supported]",
    ]);

    expect(rows).toEqual([
      {
        name: "NVIDIA GeForce RTX 4060 Laptop GPU",
        utilizationPct: 37,
        vramUsedMb: 1450,
        vramTotalMb: 8192,
        temperatureC: 58,
      },
      {
        name: "NVIDIA GeForce GTX 1650",
        utilizationPct: undefined,
        vramUsedMb: 512,
        vramTotalMb: 4096,
        temperatureC: undefined,
      },
    ]);
  });

  it("maps non-virtual GPU adapters to scheduler GpuInfo entries", () => {
    const gpus = gpuAdaptersToWorkerGpus([
      { name: "Intel(R) UHD Graphics", kind: "integrated", utilizationPct: 12, sharedUsedMb: 256 },
      {
        name: "NVIDIA GeForce RTX 4060",
        kind: "dedicated",
        utilizationPct: 48,
        vramUsedMb: 1024,
        vramTotalMb: 8192,
      },
      { name: "Virtual Display", kind: "virtual", utilizationPct: 0 },
    ]);

    expect(gpus).toHaveLength(2);
    expect(gpus[0]).toMatchObject({
      vendor: "Intel",
      model: "Intel(R) UHD Graphics",
      utilization: 12,
      supportedBackends: ["vulkan"],
    });
    expect(gpus[1]).toEqual({
      vendor: "NVIDIA",
      model: "NVIDIA GeForce RTX 4060",
      memoryTotal: 8192 * 1024 * 1024,
      memoryAvailable: 7168 * 1024 * 1024,
      utilization: 48,
      supportedBackends: ["cuda"],
    });
  });

  it("samples CPU utilization cleanly within 0..100", () => {
    const first = sampleCpuUtilizationPct();
    const second = sampleCpuUtilizationPct();
    expect(first).toBeGreaterThanOrEqual(0);
    expect(first).toBeLessThanOrEqual(100);
    expect(second).toBeGreaterThanOrEqual(0);
    expect(second).toBeLessThanOrEqual(100);
  });

  it("collects schema-valid host telemetry snapshot", async () => {
    const snap = await getHostTelemetrySnapshot();
    expect(snap.hostname.length).toBeGreaterThan(0);
    expect(() => SystemTelemetrySchema.parse(snap.systemTelemetry)).not.toThrow();
  }, 15000);
});
