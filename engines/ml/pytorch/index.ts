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

export class PyTorchExecutor implements Executor {
  readonly runtime = "pytorch" as const;

  async detectCapabilities(): Promise<ExecutorCapabilities> {
    return {
      runtime: "pytorch",
      available: false,
      supportedBackends: [],
      details: {
        status: "NOT_IMPLEMENTED",
        plannedStrategies: ["data-parallel", "model-parallel", "pipeline-parallel"],
      },
    };
  }

  async validateJob(_job: JobSpec): Promise<ValidationResult> {
    return {
      valid: false,
      code: "NOT_IMPLEMENTED",
      errors: ["PyTorch distributed execution adapter is not implemented yet"],
    };
  }

  async execute(_manifest: TaskManifest, _context: ExecutionContext): Promise<ExecutionResult> {
    throw new NotImplementedError("PyTorchExecutor");
  }

  async terminate(_jobId: string): Promise<void> {
    throw new NotImplementedError("PyTorchExecutor.terminate");
  }
}
