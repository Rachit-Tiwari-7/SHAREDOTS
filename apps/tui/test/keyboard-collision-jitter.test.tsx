import { render } from "ink-testing-library";
import React from "react";
import { describe, expect, it } from "vitest";
import App from "../src/app.js";
import { ClusterProvider, useCluster } from "../src/context/ClusterContext.js";
import { LogProvider } from "../src/context/LogContext.js";
import type { TailscaleStatus } from "../src/services/tailscale.js";

const mockStatus: TailscaleStatus = {
  installed: true,
  running: true,
  backendState: "Running",
  tailnetName: "mesh-test.ts.net",
  user: "dev@sharedots.local",
  nodeName: "node-workstation",
  tailscaleIPs: ["100.82.14.30"],
  primaryIp: "100.82.14.30",
  magicDns: "node-workstation.ts.net",
  peers: [],
};

describe("TUI Keyboard Collision & Jitter Fixes", () => {
  it("prevents global exit ('q'), refresh ('r'), and tab switches ('1'..'5') from hijacking TextInput in Join mode", async () => {
    const { lastFrame, stdin } = render(
      <App initialTailscaleStatus={mockStatus} initialTab={1} />,
    );
    await new Promise((r) => setTimeout(r, 60));

    // Initially in Tab 1, host mode
    expect(lastFrame()).toContain("[H] HOST ROOM");

    // Press 'j' to switch to Join mode (activates TextInput focus)
    stdin.write("j");
    await new Promise((r) => setTimeout(r, 60));
    let frame = lastFrame() || "";
    expect(frame).toContain("Join an Existing Sharedots Room");

    // Type 'q' - MUST NOT open exit dialog!
    stdin.write("q");
    await new Promise((r) => setTimeout(r, 60));
    frame = lastFrame() || "";
    expect(frame).not.toContain("GRACEFUL SHUTDOWN");
    expect(frame).toContain("Join an Existing Sharedots Room");

    // Type 'r' - MUST NOT trigger refresh / stay on Tab 1
    stdin.write("r");
    await new Promise((r) => setTimeout(r, 60));
    frame = lastFrame() || "";
    expect(frame).not.toContain("LOCAL WORKER DAEMON SUPERVISOR");
    expect(frame).toContain("Join an Existing Sharedots Room");

    // Type numbers '2', '3', '4', '5' - MUST NOT switch away to other tabs!
    stdin.write("2");
    await new Promise((r) => setTimeout(r, 60));
    frame = lastFrame() || "";
    expect(frame).not.toContain("LOCAL WORKER DAEMON SUPERVISOR");
    expect(frame).toContain("Join an Existing Sharedots Room");

    stdin.write("3");
    await new Promise((r) => setTimeout(r, 60));
    frame = lastFrame() || "";
    expect(frame).not.toContain("FLEET TOPOLOGY");
    expect(frame).toContain("Join an Existing Sharedots Room");

    // Press Escape to exit Join mode and return to Host mode navigation
    stdin.write("\u001b");
    await new Promise((r) => setTimeout(r, 60));
    frame = lastFrame() || "";
    expect(frame).toContain("[H] HOST ROOM");

    // Now in Host mode, pressing '2' SHOULD switch to Tab 2
    stdin.write("2");
    await new Promise((r) => setTimeout(r, 60));
    frame = lastFrame() || "";
    expect(frame).toContain("LOCAL WORKER DAEMON SUPERVISOR");
  });

  it("allows keys 1..4 on Tab 4 (JobStudioView) to select presets without kicking user to Tabs 1..4", async () => {
    // Start directly on Tab 4 (Job Studio)
    const { lastFrame, stdin } = render(
      <App initialTailscaleStatus={mockStatus} initialTab={4} />,
    );
    await new Promise((r) => setTimeout(r, 60));

    let frame = lastFrame() || "";
    expect(frame).toContain("INTERACTIVE JOB & TASK DISPATCH STUDIO");
    // Initially preset 1 (Matrix Multiplication) is selected
    expect(frame).toContain("Distributed Matrix Multiplication");

    // Press '2' to select preset 2 (Monte Carlo Sweep)
    stdin.write("2");
    await new Promise((r) => setTimeout(r, 60));
    frame = lastFrame() || "";
    // MUST remain on Tab 4!
    expect(frame).toContain("INTERACTIVE JOB & TASK DISPATCH STUDIO");
    expect(frame).not.toContain("LOCAL WORKER DAEMON SUPERVISOR");
    // Preset 2 details must be shown
    expect(frame).toContain("Total Trials");

    // Press '3' to select preset 3 (WASM)
    stdin.write("3");
    await new Promise((r) => setTimeout(r, 60));
    frame = lastFrame() || "";
    expect(frame).toContain("INTERACTIVE JOB & TASK DISPATCH STUDIO");
    expect(frame).not.toContain("FLEET TOPOLOGY");
    expect(frame).toContain("WebAssembly");

    // Press '1' to select preset 1 (Matrix Mult)
    stdin.write("1");
    await new Promise((r) => setTimeout(r, 60));
    frame = lastFrame() || "";
    expect(frame).toContain("INTERACTIVE JOB & TASK DISPATCH STUDIO");
    expect(frame).not.toContain("TAILSCALE MESH ONBOARDING");
    expect(frame).toContain("Matrix Size");

    // Press '5' to switch to Tab 5 (Logs)
    stdin.write("5");
    await new Promise((r) => setTimeout(r, 60));
    frame = lastFrame() || "";
    expect(frame).toContain("MULTI-STREAM LOG STREAMER");
  });

  it("Tab cycling wraps cyclically through all tabs without freezing or tearing", async () => {
    const { lastFrame, stdin } = render(
      <App initialTailscaleStatus={mockStatus} initialTab={1} />,
    );
    await new Promise((r) => setTimeout(r, 50));

    // Tab 1 -> Tab 2
    stdin.write("\t");
    await new Promise((r) => setTimeout(r, 50));
    let frame = lastFrame() || "";
    expect(frame).toContain("LOCAL WORKER DAEMON SUPERVISOR");

    // Tab 2 -> Tab 3
    stdin.write("\t");
    await new Promise((r) => setTimeout(r, 50));
    frame = lastFrame() || "";
    expect(frame).toContain("FLEET TOPOLOGY");

    // Tab 3 -> Tab 4
    stdin.write("\t");
    await new Promise((r) => setTimeout(r, 50));
    frame = lastFrame() || "";
    expect(frame).toContain("INTERACTIVE JOB & TASK DISPATCH STUDIO");

    // Tab 4 -> Tab 5
    stdin.write("\t");
    await new Promise((r) => setTimeout(r, 50));
    frame = lastFrame() || "";
    expect(frame).toContain("MULTI-STREAM LOG STREAMER");

    // Tab 5 -> Tab 1 (cyclic wrap)
    stdin.write("\t");
    await new Promise((r) => setTimeout(r, 50));
    frame = lastFrame() || "";
    expect(frame).toContain("TAILSCALE MESH ONBOARDING");
  });

  it("isolates focus in LogStreamerView search mode and allows Shift+Tab reverse field navigation in Join mode", async () => {
    // 1. Test LogStreamerView search focus isolation
    const { lastFrame, stdin } = render(
      <App initialTailscaleStatus={mockStatus} initialTab={5} />,
    );
    await new Promise((r) => setTimeout(r, 60));
    let frame = lastFrame() || "";
    expect(frame).toContain("MULTI-STREAM LOG STREAMER");

    // Press '/' to enter search mode
    stdin.write("/");
    await new Promise((r) => setTimeout(r, 60));

    // Type 'q' in search bar - MUST NOT open exit dialog!
    stdin.write("q");
    await new Promise((r) => setTimeout(r, 60));
    frame = lastFrame() || "";
    expect(frame).not.toContain("GRACEFUL SHUTDOWN");
    expect(frame).toContain("MULTI-STREAM LOG STREAMER");

    // Type 'r' in search bar - MUST NOT trigger refresh
    stdin.write("r");
    await new Promise((r) => setTimeout(r, 60));
    frame = lastFrame() || "";
    expect(frame).toContain("MULTI-STREAM LOG STREAMER");

    // Type '1' in search bar - MUST NOT switch to Tab 1!
    stdin.write("1");
    await new Promise((r) => setTimeout(r, 60));
    frame = lastFrame() || "";
    expect(frame).not.toContain("TAILSCALE MESH ONBOARDING");
    expect(frame).toContain("MULTI-STREAM LOG STREAMER");

    // Press Escape to exit search mode
    stdin.write("\u001b");
    await new Promise((r) => setTimeout(r, 60));

    // Now outside search mode, pressing '1' switches to Tab 1
    stdin.write("1");
    await new Promise((r) => setTimeout(r, 60));
    frame = lastFrame() || "";
    expect(frame).toContain("TAILSCALE MESH ONBOARDING");

    // Switch to Join mode
    stdin.write("j");
    await new Promise((r) => setTimeout(r, 60));
    frame = lastFrame() || "";
    expect(frame).toContain("Single-Field Invite Code");

    // Forward Tab: code -> url
    stdin.write("\t");
    await new Promise((r) => setTimeout(r, 60));
    // Reverse Tab (Shift+Tab): url -> code
    stdin.write("\u001b[Z"); // Shift+Tab escape sequence
    await new Promise((r) => setTimeout(r, 60));
    frame = lastFrame() || "";
    expect(frame).toContain("Single-Field Invite Code");
  });
});
