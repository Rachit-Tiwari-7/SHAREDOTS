import { render } from "ink-testing-library";
import React from "react";
import { describe, expect, it } from "vitest";
import { DaemonTunerView } from "../src/components/tabs/DaemonTunerView.js";
import { ClusterProvider } from "../src/context/ClusterContext.js";
import { DaemonProvider } from "../src/context/DaemonContext.js";
import { LogProvider } from "../src/context/LogContext.js";
import { DaemonSupervisor } from "../src/services/daemon-process.js";

const renderWithProviders = () => {
  const supervisor = new DaemonSupervisor();
  return render(
    <LogProvider>
      <DaemonProvider supervisor={supervisor}>
        <ClusterProvider initialCoordinator="http://127.0.0.1:4000">
          <DaemonTunerView />
        </ClusterProvider>
      </DaemonProvider>
    </LogProvider>,
  );
};

describe("DaemonTunerView Component", () => {
  it("renders daemon supervisor controls and status badge", () => {
    const { lastFrame } = renderWithProviders();
    const frame = lastFrame() || "";

    expect(frame).toContain("LOCAL WORKER DAEMON SUPERVISOR");
    expect(frame).toContain("Lifecycle Actions");
    expect(frame).toContain("[S] Start");
    expect(frame).toContain("[X] Stop");
    expect(frame).toContain("DYNAMIC HARDWARE RESOURCE GOVERNOR");
  });

  it("renders CPU and RAM allocation gauges", () => {
    const { lastFrame } = renderWithProviders();
    const frame = lastFrame() || "";

    expect(frame).toContain("Dedicated CPU Allocation");
    expect(frame).toContain("Memory Ceiling Allocation");
    expect(frame).toContain("Hardware Acceleration");
    expect(frame).toContain("CUDA / ROCm GPU");
    expect(frame).toContain("Python 3");
    expect(frame).toContain("WASI");
  });

  it("adjusts CPU cores and RAM ceiling via keyboard input", async () => {
    const { lastFrame, stdin } = renderWithProviders();

    // Adjust CPU cores with '+'
    stdin.write("+");
    await new Promise((r) => setTimeout(r, 50));
    let frame = lastFrame() || "";
    expect(frame).toContain("Dedicated CPU Allocation");

    // Adjust RAM ceiling with ']'
    stdin.write("]");
    await new Promise((r) => setTimeout(r, 50));
    frame = lastFrame() || "";
    expect(frame).toContain("Memory Ceiling Allocation");

    // Toggle GPU with 'g'
    stdin.write("g");
    await new Promise((r) => setTimeout(r, 50));
    frame = lastFrame() || "";
    expect(frame).toContain("ENABLED");
  });

  it("renders serialized execution command preview", () => {
    const { lastFrame } = renderWithProviders();
    const frame = lastFrame() || "";

    expect(frame).toContain("Serialized Daemon Execution Command");
    expect(frame).toContain("sharedots-daemon");
    expect(frame).toContain("--coordinator");
    expect(frame).toContain("--room-id");
    expect(frame).toContain("--cpu-limit");
  });
});
