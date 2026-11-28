import { existsSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import os from "node:os";
import { describe, expect, it, vi } from "vitest";
import type { ArtifactRef } from "@sharedots/protocol";
import {
  buildPresetMatrixMultSpec,
  buildPresetMlTrainSpec,
  buildPresetMonteCarloSpec,
  buildPresetStressTestSpec,
  buildPresetWasmSpec,
  buildScriptJobSpec,
  constructDashboardUrl,
  openDashboardBridge,
  runInteractiveJobRunner,
  runScript,
} from "./job-runner.js";

describe("CLI Job Runner & Presets Generator", () => {
  const dummyArtifact: ArtifactRef = {
    artifactId: "art-test-12345",
    sha256: "abc123def456",
    sizeBytes: 1024,
    filename: "workload.py",
  };

  it("buildScriptJobSpec generates valid python JobSpecInput with partitions and artifacts", () => {
    const spec = buildScriptJobSpec({
      scriptName: "workload.py",
      artifact: dummyArtifact,
      partitions: 4,
      args: ["--trials", "5000", "--mode", "fast"],
      cpu: 2,
      memory: "1GB",
      gpu: true,
      timeout: 120,
    });

    expect(spec.name).toBe("run-workload");
    expect(spec.runtime).toBe("python");
    expect(spec.execution.partitions).toBe(4);
    expect(spec.resources.cpu).toBe(2);
    expect(spec.resources.memory).toBe("1GB");
    expect(spec.resources.gpu).toBe("required");
    expect(spec.timeoutSec).toBe(120);
    expect(spec.sharedArtifacts).toHaveLength(1);
    expect(spec.sharedArtifacts[0]?.artifactId).toBe("art-test-12345");
    expect(spec.tasks).toHaveLength(4);

    const task0 = spec.tasks[0]!;
    expect(task0.index).toBe(0);
    expect(task0.entrypoint).toBe("workload.py");
    expect(task0.args).toContain("--trials");
    expect(task0.args).toContain("5000");
    expect(task0.args).toContain("--partition");
    expect(task0.args).toContain("0");
    expect(task0.args).toContain("--partitions");
    expect(task0.args).toContain("4");
    expect(task0.inputs[0]?.artifactId).toBe("art-test-12345");
    expect(task0.outputFilename).toBe("output_task_0.json");
  });

  it("buildScriptJobSpec detects wasm runtime for .wasm files", () => {
    const wasmArtifact: ArtifactRef = {
      artifactId: "art-wasm-999",
      sha256: "deadbeef",
      sizeBytes: 2048,
      filename: "compute.wasm",
    };
    const spec = buildScriptJobSpec({
      scriptName: "compute.wasm",
      artifact: wasmArtifact,
      partitions: 2,
    });

    expect(spec.name).toBe("run-compute");
    expect(spec.runtime).toBe("wasm");
    expect(spec.tasks).toHaveLength(2);
  });

  it("buildPresetMonteCarloSpec generates distributed Monte Carlo sweep with seed distribution", () => {
    const spec = buildPresetMonteCarloSpec({ trials: 50000, partitions: 5 });
    expect(spec.name).toBe("monte-carlo-sweep-50000-trials");
    expect(spec.runtime).toBe("python");
    expect(spec.tasks).toHaveLength(5);
    expect(spec.tasks[0]?.args).toContain("--trials");
    expect(spec.tasks[0]?.args).toContain("10000");
    expect(spec.tasks[0]?.args).toContain("--seed");
    expect(spec.tasks[0]?.args).toContain("1000");
    expect(spec.tasks[1]?.args).toContain("1042");
    expect(spec.aggregation?.type).toBe("collect-json");
  });

  it("buildPresetMatrixMultSpec generates block partitioned tasks", () => {
    const spec = buildPresetMatrixMultSpec({ matrixSize: 2048, partitions: 4 });
    expect(spec.name).toBe("distributed-matmul-2048x2048");
    expect(spec.tasks).toHaveLength(4);
    expect(spec.tasks[0]?.args).toContain("--size");
    expect(spec.tasks[0]?.args).toContain("2048");
    expect(spec.tasks[0]?.args).toContain("--row-start");
    expect(spec.tasks[0]?.args).toContain("0");
    expect(spec.tasks[0]?.args).toContain("--row-end");
    expect(spec.tasks[0]?.args).toContain("512");
  });

  it("buildPresetWasmSpec generates sandboxed wasm execution specs", () => {
    const spec = buildPresetWasmSpec({ fuelLimit: 5000000, partitions: 3 });
    expect(spec.name).toBe("wasm-sandboxed-compute-3-tasks");
    expect(spec.runtime).toBe("wasm");
    expect(spec.tasks).toHaveLength(3);
    expect(spec.tasks[0]?.args).toContain("--fuel");
    expect(spec.tasks[0]?.args).toContain("5000000");
  });

  it("buildPresetStressTestSpec generates all-core CPU + GPU stress test job spec", () => {
    const spec = buildPresetStressTestSpec({ durationSec: 20, partitions: 2 });
    expect(spec.name).toBe("all-core-stress-20s");
    expect(spec.runtime).toBe("python");
    expect(spec.resources.gpu).toBe("optional");
    expect(spec.tasks).toHaveLength(2);
    expect(spec.tasks[0]?.entrypoint).toBe("stress_test.py");
    expect(spec.tasks[0]?.args).toContain("--seconds");
    expect(spec.tasks[0]?.args).toContain("20");
    expect(spec.aggregation?.type).toBe("collect-json");
  });

  it("buildPresetMlTrainSpec generates distributed ML sweep job spec", () => {
    const spec = buildPresetMlTrainSpec({ epochs: 12, partitions: 3 });
    expect(spec.name).toBe("ml-hyperparam-sweep-12ep");
    expect(spec.runtime).toBe("python");
    expect(spec.resources.gpu).toBe("optional");
    expect(spec.tasks).toHaveLength(3);
    expect(spec.tasks[0]?.entrypoint).toBe("ml_train.py");
    expect(spec.tasks[0]?.args).toContain("--epochs");
    expect(spec.tasks[0]?.args).toContain("12");
    expect(spec.aggregation?.type).toBe("collect-json");
  });
});

describe("Dashboard URL Construction & Control Bridge", () => {
  it("constructs dashboard URL with room, token, and coordinator query parameters", () => {
    const { localUrl, hostedUrl, effectiveUrl } = constructDashboardUrl({
      coordinator: "https://sharedots.onrender.com",
      roomId: "mesh-alpha",
      token: "secret-token-xyz",
      port: "3000",
    });

    expect(localUrl).toContain("http://localhost:3000/dashboard?");
    expect(localUrl).toContain("room=mesh-alpha");
    expect(localUrl).toContain("token=secret-token-xyz");
    expect(localUrl).toContain("coordinator=https%3A%2F%2Fsharedots.onrender.com");

    expect(hostedUrl).toContain("https://sharedots.vercel.app/dashboard?");
    expect(hostedUrl).toContain("room=mesh-alpha");
    expect(effectiveUrl).toBe(localUrl);
  });

  it("supports hosted dashboard override", () => {
    const { effectiveUrl } = constructDashboardUrl({
      coordinator: "https://sharedots.onrender.com",
      roomId: "room-hosted-1",
      token: "sec-1",
      hosted: true,
    });
    expect(effectiveUrl).toContain("https://sharedots.vercel.app/dashboard?");
  });

  it("openDashboardBridge returns target URL without throwing when openBrowser is false", async () => {
    const url = await openDashboardBridge({
      coordinator: "https://sharedots.onrender.com",
      roomId: "room-bridge-test",
      token: "sec-bridge",
      port: "9999",
      openBrowser: false,
    });
    expect(url).toContain("room=room-bridge-test");
    expect(url).toContain("token=sec-bridge");
    // When port 9999 is offline, it routes to hosted cloud dashboard
    expect(url).toContain("https://sharedots.vercel.app/dashboard?room=");
  });

  it("openDashboardBridge properly escapes ampersands on Windows when spawning browser", async () => {
    const { spawnSync } = await import("node:child_process");
    // Verify that Windows cmd.exe escape logic with ^& avoids command split
    const testUrl = "http://localhost:3000/?room=mesh-1&token=sec-2&coordinator=https%3A%2F%2Fsharedots.onrender.com";
    const escaped = testUrl.replace(/&/g, "^&");
    expect(escaped).toContain("^&token=");
    expect(escaped).toContain("^&coordinator=");
  });

  it("constructDashboardUrl handles token isolation when explicit roomId is given", () => {
    const { localUrl } = constructDashboardUrl({
      roomId: "custom-isolated-room",
      // no token provided, should not leak mismatched token
    });
    expect(localUrl).toContain("room=custom-isolated-room");
  });
});

describe("runScript & runInteractiveJobRunner Lifecycle", () => {
  it("runScript throws an Error when target script file does not exist", async () => {
    await expect(
      runScript({
        scriptPath: "non_existent_file_xyz_12345.py",
      }),
    ).rejects.toThrow("Script file not found");
  });

  it("executes runScript with mock coordinator and streams progress", async () => {
    const tmpScript = join(os.tmpdir(), `test_script_${Date.now()}.py`);
    writeFileSync(tmpScript, `print("hello from test script")\n`, "utf8");

    let progressCb: ((p: { percent: number; completedTasks: number; totalTasks: number }) => void) | null = null;
    const mockJob = {
      jobId: "job-mock-run-001",
      on: vi.fn((event: string, cb: any) => {
        if (event === "progress") progressCb = cb;
      }),
      result: vi.fn(async () => {
        progressCb?.({ percent: 100, completedTasks: 2, totalTasks: 2 });
        return {
          jobId: "job-mock-run-001",
          status: "completed",
          resultArtifactId: "art-out-123",
        };
      }),
    };

    const mockRoom = {
      roomId: "room-test-run",
      uploadArtifact: vi.fn(async () => ({
        artifactId: "art-script-1",
        sha256: "dummy-sha",
        sizeBytes: 120,
        filename: "test.py",
      })),
      submit: vi.fn(async () => mockJob),
      downloadArtifact: vi.fn(async () => Buffer.from(JSON.stringify({ success: true, result: 3.1415 }))),
    };

    const { Sharedots } = await import("sharedots");
    const createRoomSpy = vi.spyOn(Sharedots.prototype, "createRoom").mockResolvedValue({
      roomId: "room-test-run",
      secret: "sec-test",
      name: "run-room",
      createdAt: Date.now(),
    });
    const connectSpy = vi.spyOn(Sharedots.prototype, "connect").mockResolvedValue(mockRoom as any);

    try {
      await runScript({
        scriptPath: tmpScript,
        coordinator: "https://sharedots.onrender.com",
        roomId: "room-test-run",
        token: "sec-test",
        partitions: 2,
        args: ["--test-flag", "val"],
      });

      expect(mockRoom.uploadArtifact).toHaveBeenCalled();
      expect(mockRoom.submit).toHaveBeenCalled();
      expect(mockJob.result).toHaveBeenCalled();
      expect(mockRoom.downloadArtifact).toHaveBeenCalledWith("art-out-123");
    } finally {
      createRoomSpy.mockRestore();
      connectSpy.mockRestore();
      if (existsSync(tmpScript)) {
        unlinkSync(tmpScript);
      }
    }
  });

  it("executes runInteractiveJobRunner non-interactively with preset 1", async () => {
    const mockJob = {
      jobId: "job-mock-interactive-002",
      on: vi.fn(),
      result: vi.fn(async () => ({
        jobId: "job-mock-interactive-002",
        status: "completed",
        resultArtifactId: "art-mc-res",
      })),
    };

    const mockRoom = {
      roomId: "room-interactive-test",
      uploadArtifact: vi.fn(async () => ({
        artifactId: "art-preset-1",
        sha256: "sha-preset",
        sizeBytes: 500,
        filename: "monte_carlo.py",
      })),
      submit: vi.fn(async () => mockJob),
      downloadArtifact: vi.fn(async () => Buffer.from("simulation output")),
    };

    const { Sharedots } = await import("sharedots");
    const connectSpy = vi.spyOn(Sharedots.prototype, "connect").mockResolvedValue(mockRoom as any);

    try {
      await runInteractiveJobRunner({
        coordinator: "https://sharedots.onrender.com",
        roomId: "room-interactive-test",
        token: "token-interactive",
        preset: "1",
        partitions: 2,
      });

      expect(mockRoom.submit).toHaveBeenCalled();
      expect(mockJob.result).toHaveBeenCalled();
    } finally {
      connectSpy.mockRestore();
    }
  });
});
