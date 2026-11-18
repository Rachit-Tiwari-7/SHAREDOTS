import { describe, expect, it } from "vitest";
import { PythonExecutor } from "./index.js";

describe("@sharedots/engine-python", () => {
  it("probes host Python + NumPy honestly", async () => {
    const exec = new PythonExecutor();
    const caps = await exec.detectCapabilities();
    expect(caps.runtime).toBe("python");
    expect(caps.available).toBe(true);
    expect(caps.executablePath).toBeTruthy();
    expect(caps.supportedBackends).toContain("numpy");
  });
});
