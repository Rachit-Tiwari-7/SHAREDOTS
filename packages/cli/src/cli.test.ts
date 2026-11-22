import { describe, expect, it } from "vitest";
import { parseFlags } from "./index.js";
import { probeSystemSpecs } from "./up-wizard.js";

describe("@sharedots/cli argument parser", () => {
  it("parses positional commands and flag values cleanly", () => {
    const parsed = parseFlags([
      "worker",
      "start",
      "--cpu-limit",
      "50",
      "--memory-limit=4096",
      "--gpu",
    ]);
    expect(parsed.positional).toEqual(["worker", "start"]);
    expect(parsed.flags["cpu-limit"]).toBe("50");
    expect(parsed.flags["memory-limit"]).toBe("4096");
    expect(parsed.flags.gpu).toBe(true);
  });

  it("parses sharedots join command with invite code", () => {
    const parsed = parseFlags([
      "join",
      "sd_join_eyJjIjoiaHR0cDovL2xvY2FsaG9zdDo0MDAwIiwiciI6InJvb21fMSIsInQiOiJzZWNfMSJ9",
      "--foreground",
    ]);
    expect(parsed.positional[0]).toBe("join");
    expect(parsed.positional[1]).toBe(
      "sd_join_eyJjIjoiaHR0cDovL2xvY2FsaG9zdDo0MDAwIiwiciI6InJvb21fMSIsInQiOiJzZWNfMSJ9",
    );
    expect(parsed.flags.foreground).toBe(true);
  });

  it("parses sharedots up command with flags", () => {
    const parsed = parseFlags(["up", "--cluster", "-y", "--coordinator", "http://100.84.12.9:4000"]);
    expect(parsed.positional[0]).toBe("up");
    expect(parsed.flags.cluster).toBe(true);
    expect(parsed.flags.y).toBe(true);
    expect(parsed.flags.coordinator).toBe("http://100.84.12.9:4000");
  });

  it("handles boolean flags followed by positional arguments without swallowing them", () => {
    const parsed = parseFlags(["up", "-y", "sd_join_eyJjIjoiaHR0cDovL2xvY2FsaG9zdDo0MDAwIn0"]);
    expect(parsed.flags.y).toBe(true);
    expect(parsed.positional).toEqual(["up", "sd_join_eyJjIjoiaHR0cDovL2xvY2FsaG9zdDo0MDAwIn0"]);

    const parsedLong = parseFlags(["up", "--yes", "sd_join_test"]);
    expect(parsedLong.flags.yes).toBe(true);
    expect(parsedLong.positional).toEqual(["up", "sd_join_test"]);

    const parsedGpu = parseFlags(["worker", "start", "--gpu", "my-room"]);
    expect(parsedGpu.flags.gpu).toBe(true);
    expect(parsedGpu.positional).toEqual(["worker", "start", "my-room"]);
  });

  it("respects double-dash end-of-flags delimiter", () => {
    const parsed = parseFlags(["job", "submit", "--", "--some-positional-arg"]);
    expect(parsed.positional).toEqual(["job", "submit", "--some-positional-arg"]);
    expect(parsed.flags["some-positional-arg"]).toBeUndefined();
  });

  it("probes system specs truthfully", () => {
    const specs = probeSystemSpecs();
    expect(specs.cpuCores).toBeGreaterThan(0);
    expect(specs.totalMemoryBytes).toBeGreaterThan(0);
    expect(specs.totalMemoryGb).toBeGreaterThan(0);
    expect(typeof specs.osName).toBe("string");
  });
});
