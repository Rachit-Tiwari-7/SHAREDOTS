import { describe, expect, it } from "vitest";
import { NotImplementedError } from "@sharedots/protocol";
import { WasmExecutor } from "./index.js";

describe("@sharedots/engine-wasm", () => {
  it("reports unavailable and fails loudly with NOT_IMPLEMENTED", async () => {
    const exec = new WasmExecutor();
    expect((await exec.detectCapabilities()).available).toBe(false);
    await expect(exec.terminate("job-1")).rejects.toBeInstanceOf(NotImplementedError);
  });
});
