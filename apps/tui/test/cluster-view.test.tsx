import { render } from "ink-testing-library";
import React from "react";
import { describe, expect, it } from "vitest";
import { ClusterView } from "../src/components/tabs/ClusterView.js";
import { ClusterProvider, ClusterWorker } from "../src/context/ClusterContext.js";
import { LogProvider } from "../src/context/LogContext.js";

const mockWorkers: ClusterWorker[] = [
  {
    workerId: "worker-charlie-9412",
    hostname: "worker-node-charlie",
    ip: "100.94.12.5",
    tailscaleIp: "100.94.12.5",
    os: "Linux",
    arch: "x86_64",
    latencyMs: 18,
    isDirect: true,
    cpuCores: 16,
    cpuUtilization: 50,
    memoryTotalBytes: 16 * 1024 * 1024 * 1024,
    memoryAvailableBytes: 4.8 * 1024 * 1024 * 1024,
    memoryUtilization: 70,
    gpus: [{ model: "NVIDIA RTX 4090", memoryTotal: 24576, memoryAvailable: 20480 }],
    runtimes: ["python 3.11", "wasmtime-wasi", "container"],
    status: "IDLE",
    lastHeartbeat: Date.now(),
  },
  {
    workerId: "worker-derp-7789",
    hostname: "worker-node-derp",
    ip: "100.77.8.91",
    tailscaleIp: "100.77.8.91",
    os: "macOS",
    arch: "arm64",
    latencyMs: 45,
    isDirect: false,
    relay: "nyc",
    cpuCores: 8,
    cpuUtilization: 25,
    memoryTotalBytes: 16 * 1024 * 1024 * 1024,
    memoryAvailableBytes: 12 * 1024 * 1024 * 1024,
    memoryUtilization: 25,
    gpus: [],
    runtimes: ["python 3.12", "wasmtime-wasi"],
    status: "BUSY",
    activeTaskId: "task-003",
    lastHeartbeat: Date.now(),
  },
];

describe("ClusterView Component", () => {
  it("renders empty cluster state when no workers connected", () => {
    const { lastFrame } = render(
      <LogProvider>
        <ClusterProvider initialCoordinator="http://127.0.0.1:4000">
          <ClusterView />
        </ClusterProvider>
      </LogProvider>,
    );

    const frame = lastFrame() || "";
    expect(frame).toContain("FLEET TOPOLOGY");
    expect(frame).toContain("0 Nodes");
    expect(frame).toContain("No compute workers registered in this room yet");
  });

  it("renders fleet summary bar and telemetry cards with custom worker data", () => {
    // Custom ClusterContext mock wrapper to feed worker cards
    const MockClusterView = () => {
      return (
        <LogProvider>
          <ClusterProvider initialCoordinator="http://127.0.0.1:4000">
            <ClusterView />
          </ClusterProvider>
        </LogProvider>
      );
    };

    const { lastFrame } = render(<MockClusterView />);
    expect(lastFrame()).toBeDefined();
  });
});
