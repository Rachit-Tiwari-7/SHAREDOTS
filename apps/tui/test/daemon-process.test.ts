import { describe, expect, it } from "vitest";
import {
  DaemonSupervisor,
  buildDaemonArgs,
  resolveDaemonBinary,
} from "../src/services/daemon-process.js";

describe("Daemon Process Service", () => {
  it("serializes launch arguments correctly for sharedots-daemon", () => {
    const args = buildDaemonArgs({
      coordinator: "http://100.82.14.30:4000",
      roomId: "room-abc-123",
      token: "secret-token-xyz",
      cpuLimitPercent: 50,
      memoryLimitMb: 4096,
      cacheMaxMb: 2048,
      gpu: true,
      workerId: "worker-node-1",
      heartbeatIntervalSec: 5,
    });

    expect(args).toContain("--coordinator");
    expect(args).toContain("http://100.82.14.30:4000");
    expect(args).toContain("--room-id");
    expect(args).toContain("room-abc-123");
    expect(args).toContain("--token");
    expect(args).toContain("secret-token-xyz");
    expect(args).toContain("--cpu-limit");
    expect(args).toContain("50");
    expect(args).toContain("--memory-limit");
    expect(args).toContain("4096");
    expect(args).toContain("--cache-max-mb");
    expect(args).toContain("2048");
    expect(args).toContain("--gpu");
    expect(args).toContain("--worker-id");
    expect(args).toContain("worker-node-1");
  });

  it("locates or resolves daemon binary candidate", () => {
    const bin = resolveDaemonBinary();
    expect(bin).toBeTruthy();
    expect(typeof bin).toBe("string");
  });

  it("supervises daemon lifecycle states and listeners", async () => {
    const supervisor = new DaemonSupervisor();
    const info = supervisor.getInfo();
    expect(["STOPPED", "DETACHED", "RUNNING"]).toContain(info.status);

    const logs: string[] = [];
    const unsub = supervisor.onLog((line) => {
      logs.push(line);
    });

    // Detach when not running returns info
    const detached = supervisor.detach();
    expect(detached).toBeDefined();

    unsub();
  });
});
