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

export class WasmExecutor implements Executor {
  readonly runtime = "wasm" as const;

  async detectCapabilities(): Promise<ExecutorCapabilities> {
    return {
      runtime: "wasm",
      available: false,
      supportedBackends: [],
      details: {
        status: "NOT_IMPLEMENTED",
        runtimeBackend: "wasmtime (embedded in Rust daemon)",
      },
    };
  }

  async validateJob(_job: JobSpec): Promise<ValidationResult> {
    return {
      valid: false,
      code: "NOT_IMPLEMENTED",
      errors: ["WASM / Wasmtime execution engine is not implemented yet"],
    };
  }

  async execute(_manifest: TaskManifest, _context: ExecutionContext): Promise<ExecutionResult> {
    throw new NotImplementedError("WasmExecutor");
  }

  async terminate(_jobId: string): Promise<void> {
    throw new NotImplementedError("WasmExecutor.terminate");
  }
}
