import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import type {
  ExecutionContext,
  ExecutionResult,
  Executor,
  ExecutorCapabilities,
  JobSpec,
  TaskManifest,
  ValidationResult,
} from "@sharedots/protocol";

const PROBE_CODE =
  "import sys, numpy; print(sys.executable); print(sys.version.split()[0]); print(numpy.__version__)";

export function probePythonInterpreter(): {
  available: boolean;
  executablePath?: string;
  pythonVersion?: string;
  numpyVersion?: string;
} {
  const candidates: Array<[string, string[]]> = [];
  if (process.env.SHAREDOTS_PYTHON) {
    candidates.push([process.env.SHAREDOTS_PYTHON, ["-c", PROBE_CODE]]);
  }
  candidates.push(["python3", ["-c", PROBE_CODE]]);
  candidates.push(["python", ["-c", PROBE_CODE]]);
  if (process.platform === "win32") {
    candidates.push(["py", ["-3", "-c", PROBE_CODE]]);
  }

  for (const [bin, args] of candidates) {
    const res = spawnSync(bin, args, { encoding: "utf8", timeout: 10_000 });
    if (res.status === 0 && res.stdout) {
      const lines = res.stdout
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length >= 3 && existsSync(lines[0]!)) {
        return {
          available: true,
          executablePath: lines[0],
          pythonVersion: lines[1],
          numpyVersion: lines[2],
        };
      }
    }
  }
  return { available: false };
}

export class PythonExecutor implements Executor {
  readonly runtime = "python" as const;
  private pinnedPython: string | null = null;
  private readonly running = new Map<string, ChildProcess>();

  async detectCapabilities(): Promise<ExecutorCapabilities> {
    const probe = probePythonInterpreter();
    if (probe.available && probe.executablePath) {
      this.pinnedPython = probe.executablePath;
    }
    return {
      runtime: "python",
      available: probe.available,
      version: probe.pythonVersion,
      executablePath: probe.executablePath,
      supportedBackends: probe.available ? ["cpu", "numpy"] : [],
      details: { numpyVersion: probe.numpyVersion ?? null },
    };
  }

  async validateJob(job: JobSpec): Promise<ValidationResult> {
    const errors: string[] = [];
    if (job.runtime !== "python") {
      errors.push(`PythonExecutor cannot run runtime '${job.runtime}'`);
    }
    if (!job.entrypoint && (!job.tasks || job.tasks.length === 0)) {
      errors.push("Python job must provide an entrypoint or explicit task list");
    }
    return {
      valid: errors.length === 0,
      code: errors.length > 0 ? "INVALID_MESSAGE" : undefined,
      errors,
    };
  }

  async execute(manifest: TaskManifest, context: ExecutionContext): Promise<ExecutionResult> {
    if (!this.pinnedPython) {
      const caps = await this.detectCapabilities();
      if (!caps.available || !this.pinnedPython) {
        throw new Error("Python 3 + NumPy interpreter is not available");
      }
    }
    const scriptPath = join(context.inputDir, manifest.entrypoint);
    if (!existsSync(scriptPath)) {
      throw new Error(`Entrypoint not found: ${scriptPath}`);
    }

    const start = Date.now();
    return await new Promise<ExecutionResult>((resolveExec, rejectExec) => {
      const child = spawn(this.pinnedPython!, ["-u", scriptPath, ...manifest.args], {
        cwd: context.workDir,
        env: {
          PATH: process.env.PATH ?? "",
          SYSTEMROOT: process.env.SYSTEMROOT ?? "",
          TEMP: process.env.TEMP ?? "",
          TMP: process.env.TMP ?? "",
          SHAREDOTS_TASK_DIR: context.workDir,
          SHAREDOTS_INPUT_DIR: context.inputDir,
          SHAREDOTS_OUTPUT_PATH: context.outputPath,
          ...manifest.env,
        },
      });
      this.running.set(manifest.jobId, child);

      let stdout = "";
      let stderr = "";
      child.stdout?.on("data", (d: Buffer) => {
        const s = d.toString("utf8");
        stdout += s;
        for (const line of s.split(/\r?\n/).filter(Boolean)) {
          context.onLog?.("stdout", line);
        }
      });
      child.stderr?.on("data", (d: Buffer) => {
        const s = d.toString("utf8");
        stderr += s;
        for (const line of s.split(/\r?\n/).filter(Boolean)) {
          context.onLog?.("stderr", line);
        }
      });

      const timer = setTimeout(() => {
        child.kill("SIGKILL");
        rejectExec(new Error(`TIMEOUT: task ${manifest.taskId} exceeded ${manifest.timeoutSec}s`));
      }, manifest.timeoutSec * 1000);

      child.on("close", (code) => {
        clearTimeout(timer);
        this.running.delete(manifest.jobId);
        resolveExec({
          exitCode: code ?? -1,
          outputPath: existsSync(context.outputPath) ? context.outputPath : undefined,
          durationMs: Date.now() - start,
          stdout,
          stderr,
        });
      });

      child.on("error", (err) => {
        clearTimeout(timer);
        this.running.delete(manifest.jobId);
        rejectExec(err);
      });
    });
  }

  async terminate(jobId: string): Promise<void> {
    const child = this.running.get(jobId);
    if (child) {
      child.kill("SIGKILL");
      this.running.delete(jobId);
    }
  }
}
