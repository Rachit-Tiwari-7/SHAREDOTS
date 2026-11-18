import {
  NotImplementedError,
  type ExecutionContext,
  type ExecutionResult,
  type Executor,
  type ExecutorCapabilities,
  type JobSpec,
  type TaskManifest,
  type ValidationResult,
} from "@sharedots/protocol";

export type GpuBackendKind = "cuda" | "rocm" | "metal";

export class GpuExecutor implements Executor {
  readonly runtime = "gpu" as const;

  async detectCapabilities(): Promise<ExecutorCapabilities> {
    return {
      runtime: "gpu",
      available: false,
      supportedBackends: [],
      details: {
        status: "NOT_IMPLEMENTED",
        plannedBackends: ["cuda", "rocm", "metal"],
      },
    };
  }

  async validateJob(_job: JobSpec): Promise<ValidationResult> {
    return {
      valid: false,
      code: "NOT_IMPLEMENTED",
      errors: ["Dedicated GPU execution engine (CUDA/ROCm/Metal) is not implemented yet"],
    };
  }

  async execute(_manifest: TaskManifest, _context: ExecutionContext): Promise<ExecutionResult> {
    throw new NotImplementedError("GpuExecutor");
  }

  async terminate(_jobId: string): Promise<void> {
    throw new NotImplementedError("GpuExecutor.terminate");
  }
}
