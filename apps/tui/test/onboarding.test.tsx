import { render } from "ink-testing-library";
import React from "react";
import { describe, expect, it } from "vitest";
import { OnboardingView } from "../src/components/tabs/OnboardingView.js";
import { ClusterProvider } from "../src/context/ClusterContext.js";
import { LogProvider } from "../src/context/LogContext.js";
import { TailscaleProvider } from "../src/context/TailscaleContext.js";
import type { TailscaleStatus } from "../src/services/tailscale.js";

const mockConnectedStatus: TailscaleStatus = {
  installed: true,
  running: true,
  backendState: "Running",
  tailnetName: "acme-tailnet.ts.net",
  user: "engineer@example.com",
  nodeName: "macbook-m3",
  tailscaleIPs: ["100.82.14.30", "fd7a::1"],
  primaryIp: "100.82.14.30",
  magicDns: "macbook-m3.acme-tailnet.ts.net",
  peers: [
    {
      id: "peer-1",
      hostname: "worker-node-alpha",
      magicDns: "worker-node-alpha.ts.net",
      tailscaleIP: "100.94.12.5",
      tailscaleIPs: ["100.94.12.5"],
      os: "linux",
      online: true,
      direct: true,
      latencyMs: 14.5,
    },
    {
      id: "peer-2",
      hostname: "worker-node-beta",
      magicDns: "worker-node-beta.ts.net",
      tailscaleIP: "100.77.8.91",
      tailscaleIPs: ["100.77.8.91"],
      os: "windows",
      online: true,
      direct: false,
      relay: "nyc",
      latencyMs: 44.2,
    },
  ],
};

const mockDisconnectedStatus: TailscaleStatus = {
  installed: true,
  running: false,
  backendState: "NeedsLogin",
  tailscaleIPs: [],
  peers: [],
};

const renderWithProviders = (initialStatus: TailscaleStatus = mockConnectedStatus) => {
  return render(
    <LogProvider>
      <TailscaleProvider initialStatus={initialStatus}>
        <ClusterProvider initialCoordinator="http://127.0.0.1:4000">
          <OnboardingView />
        </ClusterProvider>
      </TailscaleProvider>
    </LogProvider>,
  );
};

describe("OnboardingView Component", () => {
  it("renders Tailscale connected status, Tailnet name and 100.x.y.z IP", () => {
    const { lastFrame } = renderWithProviders(mockConnectedStatus);
    const frame = lastFrame() || "";

    expect(frame).toContain("TAILSCALE MESH ONBOARDING");
    expect(frame).toContain("MESH CONNECTED");
    expect(frame).toContain("acme-tailnet.ts.net");
    expect(frame).toContain("100.82.14.30");
    expect(frame).toContain("engineer@example.com");
  });

  it("renders peer latency diagnostics table with DIRECT and RELAY modes", () => {
    const { lastFrame } = renderWithProviders(mockConnectedStatus);
    const frame = lastFrame() || "";

    expect(frame).toContain("worker-node-alpha");
    expect(frame).toContain("100.94.12.5");
    expect(frame).toContain("DIRECT P2P");

    expect(frame).toContain("worker-node-beta");
    expect(frame).toContain("100.77.8.91");
    expect(frame).toContain("RELAY (NYC)");
  });

  it("renders disconnected guidance when Tailscale is not running", () => {
    const { lastFrame } = renderWithProviders(mockDisconnectedStatus);
    const frame = lastFrame() || "";

    expect(frame).toContain("DISCONNECTED (NEEDS LOGIN)");
    expect(frame).toContain("tailscale up");
  });

  it("switches to Join mode when pressing 'j'", async () => {
    const { lastFrame, stdin } = renderWithProviders(mockConnectedStatus);
    await new Promise((r) => setTimeout(r, 50));
    expect(lastFrame()).toContain("[H] HOST ROOM");

    stdin.write("j");
    await new Promise((r) => setTimeout(r, 50));
    const frame = lastFrame() || "";
    expect(frame).toContain("Join an Existing Sharedots Room");
    expect(frame).toContain("Coordinator URL");
    expect(frame).toContain("Room ID");
  });
});
