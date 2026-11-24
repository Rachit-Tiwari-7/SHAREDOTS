import { describe, expect, it } from "vitest";
import { formatBytes, formatDuration, formatHeartbeatAge } from "./format";

describe("dashboard formatting utilities", () => {
  it("formats byte counts, durations, and heartbeat ages cleanly", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(4 * 1024 ** 3)).toBe("4.0 GB");
    expect(formatDuration(450)).toBe("450 ms");
    expect(formatDuration(2450)).toBe("2.45 s");
    expect(formatDuration(null)).toBe("—");
    expect(formatHeartbeatAge(1000, 6000)).toBe("5s ago");
  });
});
