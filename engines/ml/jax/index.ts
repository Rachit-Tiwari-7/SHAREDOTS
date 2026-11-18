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

export class JaxExecutor implements Executor {
  readonly runtime = "jax" as const;

  async detectCapabilities(): Promise<ExecutorCapabilities> {
    return {
      runtime: "jax",
      available: false,
      supportedBackends: [],
      details: { status: "NOT_IMPLEMENTED" },
    };
  }

  async validateJob(_job: JobSpec): Promise<ValidationResult> {
    return {
      valid: false,
      code: "NOT_IMPLEMENTED",
      errors: ["JAX distributed execution adapter is not implemented yet"],
    };
  }

  async execute(_manifest: TaskManifest, _context: ExecutionContext): Promise<ExecutionResult> {
    throw new NotImplementedError("JaxExecutor");
  }

  async terminate(_jobId: string): Promise<void> {
    throw new NotImplementedError("JaxExecutor.terminate");
  }
}
