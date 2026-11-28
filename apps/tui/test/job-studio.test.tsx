import { render } from "ink-testing-library";
import React from "react";
import { describe, expect, it } from "vitest";
import { JobStudioView } from "../src/components/tabs/JobStudioView.js";
import { ClusterProvider } from "../src/context/ClusterContext.js";
import { LogProvider } from "../src/context/LogContext.js";
import {
  buildCustomPythonJobSpec,
  buildMatrixMultJobSpec,
  buildMonteCarloJobSpec,
  buildWasmJobSpec,
} from "../src/services/presets.js";

const renderWithProviders = () => {
  return render(
    <LogProvider>
      <ClusterProvider initialCoordinator="http://127.0.0.1:4000">
        <JobStudioView />
      </ClusterProvider>
    </LogProvider>,
  );
};

describe("JobStudioView Component", () => {
  it("renders preset selection wizard with built-in presets", () => {
    const { lastFrame } = renderWithProviders();
    const frame = lastFrame() || "";

    expect(frame).toContain("INTERACTIVE JOB & TASK DISPATCH STUDIO");
    expect(frame).toContain("Distributed Matrix Multiplication");
    expect(frame).toContain("Monte Carlo Parameter Sweep");
    expect(frame).toContain("Wasmtime WASI Sandboxed Compute");
    expect(frame).toContain("Custom Python Script Workload");
  });

  it("switches presets using up/down arrow keys and updates description", async () => {
    const { lastFrame, stdin } = renderWithProviders();
    await new Promise((r) => setTimeout(r, 50));

    stdin.write("\u001b[B"); // Down -> Monte Carlo
    await new Promise((r) => setTimeout(r, 50));
    let frame = lastFrame() || "";
    expect(frame).toContain("Total Trials");

    stdin.write("\u001b[B"); // Down -> WebAssembly
    await new Promise((r) => setTimeout(r, 50));
    frame = lastFrame() || "";
    expect(frame).toContain("WebAssembly");

    stdin.write("\u001b[A"); // Up -> Monte Carlo
    await new Promise((r) => setTimeout(r, 50));
    stdin.write("\u001b[A"); // Up -> Matrix Multiplication
    await new Promise((r) => setTimeout(r, 50));
    frame = lastFrame() || "";
    expect(frame).toContain("Matrix Size");
  });

  it("adjusts partition count with '+' and '-'", async () => {
    const { lastFrame, stdin } = renderWithProviders();
    await new Promise((r) => setTimeout(r, 50));

    stdin.write("+");
    await new Promise((r) => setTimeout(r, 50));
    let frame = lastFrame() || "";
    expect(frame).toContain("5 row blocks");

    stdin.write("-");
    await new Promise((r) => setTimeout(r, 50));
    frame = lastFrame() || "";
    expect(frame).toContain("4 row blocks");
  });
});

describe("Presets Generator Service", () => {
  it("generates valid Distributed Matrix Multiplication JobSpec", () => {
    const spec = buildMatrixMultJobSpec({ matrixSize: 1000, partitions: 4 });
    expect(spec.name).toBe("distributed-matmul-1000x1000");
    expect(spec.runtime).toBe("python");
    expect(spec.execution.strategy).toBe("task-parallel");
    expect(spec.tasks).toHaveLength(4);
    expect(spec.aggregation?.type).toBe("concat-npy-rows");
  });

  it("generates valid Monte Carlo sweep JobSpec", () => {
    const spec = buildMonteCarloJobSpec({ totalTrials: 10000, partitions: 4 });
    expect(spec.name).toBe("monte-carlo-sweep-10000-trials");
    expect(spec.runtime).toBe("python");
    expect(spec.tasks).toHaveLength(4);
    expect(spec.aggregation?.type).toBe("collect-json");
  });

  it("generates valid Wasm sandboxed compute JobSpec", () => {
    const spec = buildWasmJobSpec({ fuelLimit: 500000, partitions: 2 });
    expect(spec.runtime).toBe("wasm");
    expect(spec.tasks).toHaveLength(2);
  });

  it("generates valid custom python JobSpec", () => {
    const spec = buildCustomPythonJobSpec({
      scriptPath: "benchmark.py",
      args: ["--iterations", "50"],
      partitions: 3,
    });
    expect(spec.runtime).toBe("python");
    expect(spec.tasks).toHaveLength(3);
  });
});
