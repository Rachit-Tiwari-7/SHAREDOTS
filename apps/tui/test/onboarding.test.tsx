import { render } from "ink-testing-library";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import { encodeInviteCode } from "@sharedots/protocol";
import App from "../src/app.js";
import { OnboardingView } from "../src/components/tabs/OnboardingView.js";
import { ClusterProvider } from "../src/context/ClusterContext.js";
import { LogProvider } from "../src/context/LogContext.js";
import * as dashboardBridge from "../src/services/dashboard-bridge.js";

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

  it("auto-decodes pasted invite code, exits typing mode, joins room, and opens that room with 'w'", async () => {
    const { Sharedots } = await import("sharedots");
    const connectSpy = vi
      .spyOn(Sharedots.prototype, "connect")
      .mockResolvedValue({ roomId: "room-auto-77", secret: "sec-auto-77" } as any);
    const openSpy = vi
      .spyOn(dashboardBridge, "openDashboardFromTui")
      .mockResolvedValue("https://sharedots.vercel.app/dashboard?room=room-auto-77");

    try {
      const code = encodeInviteCode("http://100.84.12.9:4000", "room-auto-77", "sec-auto-77");
      const { lastFrame, stdin } = render(<App initialTab={1} />);
      await new Promise((r) => setTimeout(r, 50));

      // Enter Join mode
      stdin.write("j");
      await new Promise((r) => setTimeout(r, 50));

      // Simulate pasting the invite code into Invite Code field
      stdin.write(code);
      await new Promise((r) => setTimeout(r, 100));

      const frame = lastFrame() || "";
      expect(frame).toContain("Decoded: Room room-auto-77 on http://100.84.12.9:4000");
      expect(frame).toContain("Hotkeys Active");
      expect(connectSpy).toHaveBeenCalledWith("room-auto-77");

      // Immediately press 'w' without manually hitting Escape first
      stdin.write("w");
      await new Promise((r) => setTimeout(r, 50));

      expect(openSpy).toHaveBeenCalledWith({
        coordinatorUrl: "http://100.84.12.9:4000",
        roomId: "room-auto-77",
        roomToken: "sec-auto-77",
      });
    } finally {
      connectSpy.mockRestore();
      openSpy.mockRestore();
    }
  });
});
