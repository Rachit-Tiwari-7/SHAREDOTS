import { describe, expect, it } from "vitest";
import { NotImplementedError } from "@sharedots/protocol";
import { ContainerExecutor } from "./index.js";

describe("@sharedots/engine-container", () => {
  it("reports unavailable and fails loudly with NOT_IMPLEMENTED", async () => {
    const exec = new ContainerExecutor();
    const caps = await exec.detectCapabilities();
    expect(caps.available).toBe(false);
    await expect(exec.terminate("job-1")).rejects.toBeInstanceOf(NotImplementedError);
  });
});
