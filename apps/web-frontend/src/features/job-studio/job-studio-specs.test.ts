import { describe, expect, it } from "vitest";
import { JobSpecSchema } from "@sharedots/protocol";
import { buildJobStudioSpec, getJobStudioScriptTemplate } from "./job-studio-specs";

describe("Job Studio Presets Spec Validation", () => {
  it("validates distributed matrix multiplication job spec", () => {
    const { scriptFilename } = getJobStudioScriptTemplate("matmul", "");
    const spec = buildJobStudioSpec({
      preset: "matmul",
      partitions: 4,
      cpuReq: 1,
      memReqMb: 512,
      stressDuration: 30,
      financePaths: 10_000_000,
      matrixDim: 2048,
      samplesCount: 20_000_000,
      scriptFilename,
    });

    const parsed = JobSpecSchema.safeParse(spec);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.tasks).toHaveLength(4);
      expect(parsed.data.execution.strategy).toBe("task-parallel");
    }
  });

  it("validates monte carlo pi job spec", () => {
    const { scriptFilename } = getJobStudioScriptTemplate("pi", "");
    const spec = buildJobStudioSpec({
      preset: "pi",
      partitions: 8,
      cpuReq: 1,
      memReqMb: 256,
      stressDuration: 30,
      financePaths: 10_000_000,
      matrixDim: 2048,
      samplesCount: 20_000_000,
      scriptFilename,
    });

    const parsed = JobSpecSchema.safeParse(spec);
    expect(parsed.success).toBe(true);
  });

  it("validates wasm compute job spec", () => {
    const spec = buildJobStudioSpec({
      preset: "wasm",
      partitions: 2,
      cpuReq: 1,
      memReqMb: 128,
      stressDuration: 30,
      financePaths: 10_000_000,
      matrixDim: 2048,
      samplesCount: 20_000_000,
    });

    const parsed = JobSpecSchema.safeParse(spec);
    expect(parsed.success).toBe(true);
  });

  it("validates all-core stress test job spec", () => {
    const { scriptFilename, scriptCode } = getJobStudioScriptTemplate("stress", "");
    expect(scriptCode).toContain("multiprocessing");
    expect(scriptCode).toContain("_gpu_stress_worker");
    const spec = buildJobStudioSpec({
      preset: "stress",
      partitions: 2,
      cpuReq: 1,
      memReqMb: 512,
      stressDuration: 15,
      financePaths: 10_000_000,
      matrixDim: 2048,
      samplesCount: 20_000_000,
      scriptFilename,
    });

    const parsed = JobSpecSchema.safeParse(spec);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.resources.gpu).toBe("optional");
    }
  });

  it("validates ml_train job spec with PyTorch/NumPy fallback script", () => {
    const { scriptFilename, scriptCode } = getJobStudioScriptTemplate("ml_train", "");
    expect(scriptCode).toContain("PyTorch not installed on worker");
    const spec = buildJobStudioSpec({
      preset: "ml_train",
      partitions: 3,
      cpuReq: 1,
      memReqMb: 512,
      stressDuration: 30,
      mlEpochs: 15,
      financePaths: 10_000_000,
      matrixDim: 2048,
      samplesCount: 20_000_000,
      scriptFilename,
    });

    const parsed = JobSpecSchema.safeParse(spec);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.tasks).toHaveLength(3);
      expect(parsed.data.resources.gpu).toBe("optional");
    }
  });
});
