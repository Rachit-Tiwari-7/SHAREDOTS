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

export class TensorFlowExecutor implements Executor {
  readonly runtime = "tensorflow" as const;

  async detectCapabilities(): Promise<ExecutorCapabilities> {
    return {
      runtime: "tensorflow",
      available: false,
      supportedBackends: [],
      details: {
        status: "NOT_IMPLEMENTED",
        plannedStrategies: ["data-parallel"],
      },
    };
  }

  async validateJob(_job: JobSpec): Promise<ValidationResult> {
    return {
      valid: false,
      code: "NOT_IMPLEMENTED",
      errors: ["TensorFlow distributed execution adapter is not implemented yet"],
    };
  }

  async execute(_manifest: TaskManifest, _context: ExecutionContext): Promise<ExecutionResult> {
    throw new NotImplementedError("TensorFlowExecutor");
  }

  async terminate(_jobId: string): Promise<void> {
    throw new NotImplementedError("TensorFlowExecutor.terminate");
  }
}
