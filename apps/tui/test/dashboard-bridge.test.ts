import { describe, expect, it } from "vitest";
import { constructDashboardBridgeUrl } from "../src/services/dashboard-bridge.js";

describe("constructDashboardBridgeUrl", () => {
  it("routes directly to /dashboard on both local and hosted URLs with room, token, and coordinator params", () => {
    const { localUrl, hostedUrl } = constructDashboardBridgeUrl({
      coordinatorUrl: "https://sharedots.onrender.com",
      roomId: "room-abc123",
      roomToken: "tok-xyz",
    });

    const localParsed = new URL(localUrl);
    expect(localParsed.pathname).toBe("/dashboard");
    expect(localParsed.searchParams.get("room")).toBe("room-abc123");
    expect(localParsed.searchParams.get("token")).toBe("tok-xyz");
    expect(localParsed.searchParams.get("coordinator")).toBe("https://sharedots.onrender.com");

    const hostedParsed = new URL(hostedUrl);
    expect(hostedParsed.pathname).toBe("/dashboard");
    expect(hostedParsed.searchParams.get("room")).toBe("room-abc123");
    expect(hostedParsed.searchParams.get("token")).toBe("tok-xyz");
    expect(hostedParsed.searchParams.get("coordinator")).toBe("https://sharedots.onrender.com");
  });
});
