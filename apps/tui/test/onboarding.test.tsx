import { render } from "ink-testing-library";
import React from "react";
import { describe, expect, it } from "vitest";
import { OnboardingView } from "../src/components/tabs/OnboardingView.js";
import { ClusterProvider } from "../src/context/ClusterContext.js";
import { LogProvider } from "../src/context/LogContext.js";

const renderWithProviders = () => {
  return render(
    <LogProvider>
      <ClusterProvider initialCoordinator="https://sharedots.onrender.com">
        <OnboardingView />
      </ClusterProvider>
    </LogProvider>,
  );
};

describe("OnboardingView Component", () => {
  it("renders Coordinator & Cluster Network Status panel", () => {
    const { lastFrame } = renderWithProviders();
    const frame = lastFrame() || "";

    expect(frame).toContain("COORDINATOR & CLUSTER NETWORK STATUS");
    expect(frame).toContain("https://sharedots.onrender.com");
    expect(frame).toContain("CONNECTED CLUSTER NODES");
  });

  it("switches to Join mode when pressing 'j'", async () => {
    const { lastFrame, stdin } = renderWithProviders();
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
