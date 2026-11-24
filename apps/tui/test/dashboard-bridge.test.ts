import { describe, expect, it } from "vitest";
import { constructDashboardBridgeUrl, openDashboardFromTui } from "../src/services/dashboard-bridge.js";

describe("TUI Web Dashboard Bridge", () => {
  it("constructDashboardBridgeUrl constructs expected local and hosted URLs with query parameters", () => {
    const { localUrl, hostedUrl } = constructDashboardBridgeUrl({
      coordinatorUrl: "https://sharedots.onrender.com",
      roomId: "room-tui-sync",
      roomToken: "sec-tui-123",
      port: "3000",
    });

    expect(localUrl).toContain("http://localhost:3000/?");
    expect(localUrl).toContain("room=room-tui-sync");
    expect(localUrl).toContain("token=sec-tui-123");
    expect(localUrl).toContain("coordinator=https%3A%2F%2Fsharedots.onrender.com");

    expect(hostedUrl).toContain("https://sharedots.onrender.com/?");
    expect(hostedUrl).toContain("room=room-tui-sync");
  });

  it("openDashboardFromTui falls back to hosted cloud URL when local port is offline", async () => {
    const targetUrl = await openDashboardFromTui({
      coordinatorUrl: "https://sharedots.onrender.com",
      roomId: "room-offline-test",
      roomToken: "sec-offline",
      port: "9998",
      openBrowser: false,
    });

    expect(targetUrl).toContain("https://sharedots.onrender.com/?");
    expect(targetUrl).toContain("room=room-offline-test");
  });
});
