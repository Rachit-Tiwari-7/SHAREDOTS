import { render } from "ink-testing-library";
import React from "react";
import { describe, expect, it } from "vitest";
import App from "../src/app.js";
import type { TailscaleStatus } from "../src/services/tailscale.js";

const mockStatus: TailscaleStatus = {
  installed: true,
  running: true,
  backendState: "Running",
  tailnetName: "test-tailnet.ts.net",
  user: "developer@sharedots.local",
  nodeName: "alpha-workstation",
  tailscaleIPs: ["100.82.14.30"],
  primaryIp: "100.82.14.30",
  magicDns: "alpha.test-tailnet.ts.net",
  peers: [],
};

describe("App Root Dashboard", () => {
  it("renders header with brand, room status, mesh badge, and footer", () => {
    const { lastFrame } = render(<App initialTailscaleStatus={mockStatus} initialTab={1} />);
    const frame = lastFrame() || "";

    expect(frame).toContain("SHAREDOTS");
    expect(frame).toMatch(/v0\.1\.\d+/);
    expect(frame).toContain("100.82.14.30");
    expect(frame).toContain("[ 1:MESH ]");
    expect(frame).toContain("[1-5] View");
  });

  it("switches tabs when pressing number keys 1 through 5", async () => {
    const { lastFrame, stdin } = render(<App initialTailscaleStatus={mockStatus} initialTab={1} />);
    await new Promise((r) => setTimeout(r, 50));

    // Switch to Tab 2: Daemon
    stdin.write("2");
    await new Promise((r) => setTimeout(r, 50));
    let frame = lastFrame() || "";
    expect(frame).toContain("LOCAL WORKER DAEMON SUPERVISOR");

    // Switch to Tab 3: Fleet
    stdin.write("3");
    await new Promise((r) => setTimeout(r, 50));
    frame = lastFrame() || "";
    expect(frame).toContain("FLEET TOPOLOGY");

    // Switch to Tab 4: Jobs
    stdin.write("4");
    await new Promise((r) => setTimeout(r, 50));
    frame = lastFrame() || "";
    expect(frame).toContain("INTERACTIVE JOB & TASK DISPATCH STUDIO");

    // Switch to Tab 5: Logs
    stdin.write("5");
    await new Promise((r) => setTimeout(r, 50));
    frame = lastFrame() || "";
    expect(frame).toContain("MULTI-STREAM LOG STREAMER");
  });

  it("opens and closes the Help overlay with '?' and 'Escape'", async () => {
    const { lastFrame, stdin } = render(<App initialTailscaleStatus={mockStatus} initialTab={1} />);
    await new Promise((r) => setTimeout(r, 50));

    stdin.write("?");
    await new Promise((r) => setTimeout(r, 50));
    let frame = lastFrame() || "";
    expect(frame).toContain("KEYBOARD NAVIGATION & SHORTCUTS");

    stdin.write("\u001b"); // Escape
    await new Promise((r) => setTimeout(r, 50));
    frame = lastFrame() || "";
    expect(frame).not.toContain("KEYBOARD NAVIGATION & SHORTCUTS");
  });

  it("opens Exit dialog with 'q' and closes with 'c'", async () => {
    const { lastFrame, stdin } = render(<App initialTailscaleStatus={mockStatus} initialTab={1} />);
    await new Promise((r) => setTimeout(r, 50));

    stdin.write("q");
    await new Promise((r) => setTimeout(r, 50));
    let frame = lastFrame() || "";
    expect(frame).toContain("GRACEFUL SHUTDOWN");

    stdin.write("c");
    await new Promise((r) => setTimeout(r, 50));
    frame = lastFrame() || "";
    expect(frame).not.toContain("GRACEFUL SHUTDOWN");
  });
});
