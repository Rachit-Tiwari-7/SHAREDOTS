import { describe, expect, it } from "vitest";
import { NotImplementedError } from "@sharedots/protocol";
import { JaxExecutor, PyTorchExecutor, TensorFlowExecutor } from "./index.js";

describe("@sharedots/engine-ml", () => {
  it("keeps PyTorch, TensorFlow, and JAX strictly honest with NOT_IMPLEMENTED", async () => {
    for (const exec of [new PyTorchExecutor(), new TensorFlowExecutor(), new JaxExecutor()]) {
      expect((await exec.detectCapabilities()).available).toBe(false);
      await expect(exec.terminate("job-1")).rejects.toBeInstanceOf(NotImplementedError);
    }
  });
});
