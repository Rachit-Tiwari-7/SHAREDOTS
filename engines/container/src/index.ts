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

export class ContainerExecutor implements Executor {
  readonly runtime = "container" as const;

  async detectCapabilities(): Promise<ExecutorCapabilities> {
    return {
      runtime: "container",
      available: false,
      supportedBackends: [],
      details: {
        status: "NOT_IMPLEMENTED",
        gpuNote:
          "Container GPU execution requires verified host GPU drivers and a compatible OCI GPU runtime (e.g. NVIDIA Container Toolkit / CDI); containers do not automatically expose host GPUs.",
      },
    };
  }

  async validateJob(_job: JobSpec): Promise<ValidationResult> {
    return {
      valid: false,
      code: "NOT_IMPLEMENTED",
      errors: ["Container execution engine is not implemented yet"],
    };
  }

  async execute(_manifest: TaskManifest, _context: ExecutionContext): Promise<ExecutionResult> {
    throw new NotImplementedError("ContainerExecutor");
  }

  async terminate(_jobId: string): Promise<void> {
    throw new NotImplementedError("ContainerExecutor.terminate");
  }
}
