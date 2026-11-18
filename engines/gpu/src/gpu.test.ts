import { describe, expect, it } from "vitest";
import { NotImplementedError } from "@sharedots/protocol";
import { GpuExecutor } from "./index.js";

describe("@sharedots/engine-gpu", () => {
  it("reports unavailable and fails loudly with NOT_IMPLEMENTED", async () => {
    const exec = new GpuExecutor();
    expect((await exec.detectCapabilities()).available).toBe(false);
    await expect(exec.terminate("job-1")).rejects.toBeInstanceOf(NotImplementedError);
  });
});
