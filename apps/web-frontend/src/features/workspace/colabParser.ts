import type { ArtifactRef, JobSpecInput, TaskSpec } from "@sharedots/protocol";

export type CellKind = "code" | "markdown";

export interface WorkspaceMetricPoint {
  step: number;
  epoch: number;
  shard: number;
  loss: number;
  accuracy?: number;
  device?: string;
}

export interface WorkspaceCell {
  id: string;
  kind: CellKind;
  source: string;
  executionCount: number | null;
  status: "idle" | "running" | "success" | "error";
  outputLines: string[];
  metrics: WorkspaceMetricPoint[];
  lastDeviceSummary?: string;
  collapsed?: boolean;
}

export type MeshDistributionMode = "fedavg" | "sweep" | "single";
export type AcceleratorTarget = "mesh-gpu" | "single-gpu" | "cpu";

export interface WorkspaceNotebook {
  title: string;
  cells: WorkspaceCell[];
}

export interface ParsedCellDirectives {
  pipPackages: string[];
  kaggleDatasets: string[];
  kaggleCompetitions: string[];
  huggingfaceModels: string[];
  writeFiles: Array<{ filename: string; content: string }>;
  pythonLines: string[];
  shellCommands: string[];
}

const SAFE_PIP_PKG_RE = /^[a-zA-Z0-9._\-\[\]>=<!,]+$/;
const SAFE_SLUG_RE = /^[a-zA-Z0-9._\-\/]+$/;

/**
 * Extracts Google Colab shell magic (`!pip`, `!kaggle`, `%%writefile`, `!git clone`)
 * cleanly from a notebook code cell while keeping valid Python lines intact.
 */
export function parseCellDirectives(source: string): ParsedCellDirectives {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const pipPackages: string[] = [];
  const kaggleDatasets: string[] = [];
  const kaggleCompetitions: string[] = [];
  const huggingfaceModels: string[] = [];
  const writeFiles: Array<{ filename: string; content: string }> = [];
  const pythonLines: string[] = [];
  const shellCommands: string[] = [];

  if (lines[0]?.trim().startsWith("%%writefile ")) {
    const filename = lines[0].trim().slice("%%writefile ".length).trim();
    if (filename && !filename.includes("..")) {
      writeFiles.push({
        filename,
        content: lines.slice(1).join("\n"),
      });
    }
    return {
      pipPackages,
      kaggleDatasets,
      kaggleCompetitions,
      huggingfaceModels,
      writeFiles,
      pythonLines,
      shellCommands,
    };
  }

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();

    // Parse Colab !pip install or %pip install
    if (trimmed.startsWith("!pip install") || trimmed.startsWith("%pip install")) {
      const tokens = trimmed
        .replace(/^[!%]pip\s+install\s+/, "")
        .split(/\s+/)
        .filter((t) => t && !t.startsWith("-"));
      for (const pkg of tokens) {
        if (SAFE_PIP_PKG_RE.test(pkg) && !pipPackages.includes(pkg)) {
          pipPackages.push(pkg);
        }
      }
      continue;
    }

    // Parse !kaggle datasets download -d <owner/slug>
    if (trimmed.startsWith("!kaggle datasets download")) {
      const match = /(?:^|\s)(?:-d|--dataset)\s+([^\s]+)/.exec(trimmed);
      if (match?.[1] && SAFE_SLUG_RE.test(match[1])) {
        kaggleDatasets.push(match[1]);
        continue;
      }
    }

    // Parse !kaggle competitions download -c <comp>
    if (trimmed.startsWith("!kaggle competitions download")) {
      const match = /(?:^|\s)(?:-c|--competition)\s+([^\s]+)/.exec(trimmed);
      if (match?.[1] && SAFE_SLUG_RE.test(match[1])) {
        kaggleCompetitions.push(match[1]);
        continue;
      }
    }

    // Parse !hf / !huggingface-cli download <repo>
    if (
      trimmed.startsWith("!huggingface-cli download") ||
      trimmed.startsWith("!hf download")
    ) {
      const parts = trimmed.split(/\s+/);
      const modelRepo = parts.find((p, i) => i >= 2 && !p.startsWith("-"));
      if (modelRepo && SAFE_SLUG_RE.test(modelRepo)) {
        huggingfaceModels.push(modelRepo);
        continue;
      }
    }

    // Strip harmless Colab display/magic lines that aren't valid Python
    if (
      trimmed.startsWith("!nvidia-smi") ||
      trimmed.startsWith("%matplotlib") ||
      trimmed.startsWith("%load_ext")
    ) {
      shellCommands.push(trimmed.slice(1));
      continue;
    }

    if (trimmed.startsWith("!") || trimmed.startsWith("%")) {
      shellCommands.push(trimmed.slice(1));
      continue;
    }

    pythonLines.push(rawLine);
  }

  return {
    pipPackages,
    kaggleDatasets,
    kaggleCompetitions,
    huggingfaceModels,
    writeFiles,
    pythonLines,
    shellCommands,
  };
}

/**
 * Parses a standard `.ipynb` (nbformat v4) JSON payload into WorkspaceNotebook state.
 */
export function parseIpynb(rawJson: string, fallbackTitle = "Untitled_Mesh_Notebook.ipynb"): WorkspaceNotebook {
  const parsed = JSON.parse(rawJson) as {
    metadata?: { colab?: { name?: string }; kernelspec?: { display_name?: string } };
    cells?: Array<{
      cell_type?: string;
      source?: string | string[];
      execution_count?: number | null;
      outputs?: Array<{
        text?: string | string[];
        data?: { "text/plain"?: string | string[] };
      }>;
    }>;
  };

  if (!parsed || !Array.isArray(parsed.cells)) {
    throw new Error("Invalid .ipynb notebook: missing cells array");
  }

  const cells: WorkspaceCell[] = parsed.cells.map((cell, idx) => {
    const kind: CellKind = cell.cell_type === "markdown" ? "markdown" : "code";
    const src = Array.isArray(cell.source) ? cell.source.join("") : String(cell.source ?? "");
    const outputLines: string[] = [];
    if (Array.isArray(cell.outputs)) {
      for (const out of cell.outputs) {
        const textVal = out.text ?? out.data?.["text/plain"];
        if (typeof textVal === "string") {
          outputLines.push(...textVal.split(/\r?\n/));
        } else if (Array.isArray(textVal)) {
          outputLines.push(...textVal.join("").split(/\r?\n/));
        }
      }
    }

    return {
      id: `cell-${Date.now()}-${idx}`,
      kind,
      source: src,
      executionCount: typeof cell.execution_count === "number" ? cell.execution_count : null,
      status: "idle",
      outputLines: outputLines.filter((l) => l.length > 0).slice(0, 150),
      metrics: [],
    };
  });

  return {
    title: parsed.metadata?.colab?.name || fallbackTitle,
    cells,
  };
}

/**
 * Exports Workspace cells back to Google Colab / Jupyter nbformat v4 `.ipynb` JSON.
 */
export function exportIpynb(notebook: WorkspaceNotebook): string {
  const ipynb = {
    nbformat: 4,
    nbformat_minor: 5,
    metadata: {
      colab: {
        name: notebook.title,
        provenance: [],
        gpuType: "SHAREDOTS_MESH_GPU",
      },
      kernelspec: {
        name: "python3",
        display_name: "Python 3 (Sharedots Mesh)",
      },
      language_info: {
        name: "python",
      },
    },
    cells: notebook.cells.map((c) => {
      const lines = c.source.replace(/\r\n/g, "\n").split("\n");
      const sourceArr = lines.map((l, idx) => (idx < lines.length - 1 ? `${l}\n` : l));
      if (c.kind === "markdown") {
        return {
          cell_type: "markdown",
          metadata: {},
          source: sourceArr,
        };
      }
      return {
        cell_type: "code",
        execution_count: c.executionCount,
        metadata: {},
        source: sourceArr,
        outputs:
          c.outputLines.length > 0
            ? [
                {
                  output_type: "stream",
                  name: "stdout",
                  text: c.outputLines.map((l) => `${l}\n`),
                },
              ]
            : [],
      };
    }),
  };

  return JSON.stringify(ipynb, null, 2);
}

/**
 * Generates an executable Python runner script combining Colab directives (`!pip`, `!kaggle`),
 * multi-GPU shard detection, live `__SD_METRIC__` telemetry emission, and JSON/FedAvg output.
 */
export function buildWorkspaceExecutionScript(options: {
  cells: WorkspaceCell[];
  kaggleDataset?: string;
  kaggleCompetition?: string;
  distributionMode: MeshDistributionMode;
}): { filename: string; code: string; directives: ParsedCellDirectives } {
  const codeCells = options.cells.filter((c) => c.kind === "code");
  const combinedDirectives: ParsedCellDirectives = {
    pipPackages: [],
    kaggleDatasets: options.kaggleDataset ? [options.kaggleDataset.trim()] : [],
    kaggleCompetitions: options.kaggleCompetition ? [options.kaggleCompetition.trim()] : [],
    huggingfaceModels: [],
    writeFiles: [],
    pythonLines: [],
    shellCommands: [],
  };

  for (const cell of codeCells) {
    const parsed = parseCellDirectives(cell.source);
    for (const pkg of parsed.pipPackages) {
      if (!combinedDirectives.pipPackages.includes(pkg)) {
        combinedDirectives.pipPackages.push(pkg);
      }
    }
    for (const ds of parsed.kaggleDatasets) {
      if (!combinedDirectives.kaggleDatasets.includes(ds)) {
        combinedDirectives.kaggleDatasets.push(ds);
      }
    }
    for (const comp of parsed.kaggleCompetitions) {
      if (!combinedDirectives.kaggleCompetitions.includes(comp)) {
        combinedDirectives.kaggleCompetitions.push(comp);
      }
    }
    for (const hf of parsed.huggingfaceModels) {
      if (!combinedDirectives.huggingfaceModels.includes(hf)) {
        combinedDirectives.huggingfaceModels.push(hf);
      }
    }
    combinedDirectives.writeFiles.push(...parsed.writeFiles);
    combinedDirectives.shellCommands.push(...parsed.shellCommands);
    if (parsed.pythonLines.some((l) => l.trim().length > 0)) {
      combinedDirectives.pythonLines.push(`# --- Cell: ${cell.id} ---`, ...parsed.pythonLines, "");
    }
  }

  const pipBootstrap =
    combinedDirectives.pipPackages.length > 0
      ? `
def _bootstrap_pip():
    pkgs = ${JSON.stringify(combinedDirectives.pipPackages)}
    if not pkgs:
        return
    print(f"[workspace] Installing notebook dependencies: {', '.join(pkgs)}", flush=True)
    subprocess.check_call([sys.executable, "-m", "pip", "install", "--quiet", "--disable-pip-version-check", *pkgs])
`
      : `
def _bootstrap_pip():
    return
`;

  const kaggleBootstrap =
    combinedDirectives.kaggleDatasets.length > 0 || combinedDirectives.kaggleCompetitions.length > 0
      ? `
def _ensure_pkg(mod_name: str, pip_name: str = None):
    try:
        __import__(mod_name)
    except ImportError:
        pkg = pip_name or mod_name
        print(f"[workspace] Installing missing {pkg}...", flush=True)
        subprocess.check_call([sys.executable, "-m", "pip", "install", "--quiet", "--disable-pip-version-check", pkg])

def _bootstrap_kaggle():
    datasets = ${JSON.stringify(combinedDirectives.kaggleDatasets)}
    competitions = ${JSON.stringify(combinedDirectives.kaggleCompetitions)}
    os.makedirs("./data", exist_ok=True)
    for ds in datasets:
        print(f"[kaggle] Pulling dataset: {ds}", flush=True)
        try:
            _ensure_pkg("kagglehub")
            import kagglehub
            path = kagglehub.dataset_download(ds)
            os.environ["SHAREDOTS_DATASET_DIR"] = path
            print(f"[kaggle] Dataset staged at: {path}", flush=True)
        except Exception as exc:
            print(f"[kaggle] kagglehub notice ({exc}); trying python -m kaggle...", flush=True)
            _ensure_pkg("kaggle")
            subprocess.call([sys.executable, "-m", "kaggle", "datasets", "download", "-d", ds, "-p", "./data", "--unzip"])
            os.environ["SHAREDOTS_DATASET_DIR"] = os.path.abspath("./data")
    for comp in competitions:
        print(f"[kaggle] Pulling competition: {comp}", flush=True)
        _ensure_pkg("kaggle")
        subprocess.call([sys.executable, "-m", "kaggle", "competitions", "download", "-c", comp, "-p", "./data"])
        os.environ["SHAREDOTS_DATASET_DIR"] = os.path.abspath("./data")
`
      : `
def _bootstrap_kaggle():
    os.makedirs("./data", exist_ok=True)
`;

  const writeFilesBlock = combinedDirectives.writeFiles
    .map(
      (wf) =>
        `with open(${JSON.stringify(wf.filename)}, "w", encoding="utf-8") as _wf:\n    _wf.write(${JSON.stringify(wf.content)})`,
    )
    .join("\n");

  const userPythonBlock = combinedDirectives.pythonLines
    .map((l) => `    ${l}`)
    .join("\n");

  const code = `"""Auto-generated Sharedots Colab-Workspace Runner (${options.distributionMode})."""
import argparse
import json
import math
import os
import random
import subprocess
import sys

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
if hasattr(sys.stderr, "reconfigure"):
    try:
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass

_parser = argparse.ArgumentParser()
_parser.add_argument("--shard", type=int, default=0)
_parser.add_argument("--total-shards", type=int, default=1)
_parser.add_argument("--partition", type=int, default=None)
_parser.add_argument("--partitions", type=int, default=None)
_args, _ = _parser.parse_known_args()

SHAREDOTS_SHARD = _args.partition if _args.partition is not None else _args.shard
SHAREDOTS_WORLD_SIZE = _args.partitions if _args.partitions is not None else _args.total_shards
SHAREDOTS_MODE = ${JSON.stringify(options.distributionMode)}

def sd_detect_device():
    gpu_flag = os.environ.get("SHAREDOTS_GPU_ENABLED", "0") == "1"
    try:
        import torch
        if gpu_flag and torch.cuda.is_available():
            return "cuda", f"cuda:{torch.cuda.get_device_name(0)}"
        if gpu_flag and getattr(torch.backends, "mps", None) and torch.backends.mps.is_available():
            return "mps", "mps:Apple Silicon"
        return "cpu", "torch:cpu"
    except Exception:
        return ("gpu-hint" if gpu_flag else "cpu"), ("numpy-cpu (torch not installed)")

def sd_log_metric(epoch: int, loss: float, accuracy: float = None, step: int = None, device: str = None):
    payload = {
        "shard": SHAREDOTS_SHARD,
        "epoch": int(epoch),
        "step": int(step if step is not None else epoch),
        "loss": round(float(loss), 6),
    }
    if accuracy is not None:
        payload["accuracy"] = round(float(accuracy), 6)
    if device:
        payload["device"] = device
    print(f"__SD_METRIC__:{json.dumps(payload)}", flush=True)

def sd_export_model(weights: dict, metrics: dict, schema: dict = None, samples: int = 1000):
    out_path = os.environ.get("SHAREDOTS_OUTPUT_PATH", "output.json")
    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    _, dev_label = sd_detect_device()
    record = {
        "partition": SHAREDOTS_SHARD,
        "partitions": SHAREDOTS_WORLD_SIZE,
        "backend": dev_label,
        "samples": int(samples),
        "train_loss": metrics.get("train_loss", 0.0),
        "val_loss": metrics.get("val_loss", 0.0),
        "val_accuracy": metrics.get("val_accuracy", 0.0),
        "model_schema": schema or {"type": "mlp-classifier"},
        "weights": weights,
    }
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(record, f)
    print(f"[export] Saved shard {SHAREDOTS_SHARD + 1}/{SHAREDOTS_WORLD_SIZE} weights ({dev_label}) -> {os.path.basename(out_path)}", flush=True)
${pipBootstrap}
${kaggleBootstrap}

def _run_notebook_cells():
    _bootstrap_pip()
    _bootstrap_kaggle()
${writeFilesBlock ? `    ${writeFilesBlock.replace(/\n/g, "\n    ")}` : ""}
    _dev, _dev_label = sd_detect_device()
    print(f"[workspace] Node shard {SHAREDOTS_SHARD + 1}/{SHAREDOTS_WORLD_SIZE} ready | Accelerator: {_dev_label} | Mode: {SHAREDOTS_MODE}", flush=True)
${userPythonBlock || "    sd_export_model(weights={}, metrics={'train_loss': 0.0, 'val_loss': 0.0, 'val_accuracy': 1.0}, samples=1)"}

if __name__ == "__main__":
    _run_notebook_cells()
`;

  return {
    filename: "workspace_run.py",
    code,
    directives: combinedDirectives,
  };
}

/**
 * Builds a Coordinator JobSpec targeting single or multiple connected mesh GPUs.
 */
export function buildWorkspaceJobSpec(options: {
  notebookTitle: string;
  scriptFilename: string;
  artifact: ArtifactRef;
  sharedArtifacts?: ArtifactRef[];
  partitions: number;
  distributionMode: MeshDistributionMode;
  accelerator: AcceleratorTarget;
  cpuReq?: number;
  memReqMb?: number;
  kaggleUsername?: string;
  kaggleKey?: string;
}): JobSpecInput {
  const partitions = Math.max(1, options.partitions);
  const env: Record<string, string> = {};
  if (options.kaggleUsername?.trim()) {
    env.KAGGLE_USERNAME = options.kaggleUsername.trim();
  }
  if (options.kaggleKey?.trim()) {
    env.KAGGLE_KEY = options.kaggleKey.trim();
  }

  const allInputs = [options.artifact, ...(options.sharedArtifacts ?? [])];
  const tasks: TaskSpec[] = [];
  for (let i = 0; i < partitions; i++) {
    tasks.push({
      index: i,
      name: `colab-gpu-shard-${i + 1}`,
      entrypoint: options.scriptFilename,
      args: ["--shard", String(i), "--total-shards", String(partitions)],
      env,
      inputs: allInputs,
      outputFilename: `workspace_shard_${i}.json`,
      metadata: {
        shard: i,
        totalShards: partitions,
        distributionMode: options.distributionMode,
        notebookTitle: options.notebookTitle,
      },
    });
  }

  return {
    specVersion: 1,
    name: `workspace-${options.notebookTitle.replace(/[^a-zA-Z0-9_-]+/g, "-").slice(0, 40)}`,
    runtime: "python",
    execution: {
      strategy: "task-parallel",
      workers: "auto",
      partitions,
    },
    resources: {
      cpu: options.cpuReq ?? 2,
      memory: `${Math.max(256, options.memReqMb ?? 1024)}MB`,
      gpu: options.accelerator === "cpu" ? "none" : "optional",
    },
    timeoutSec: 900,
    retry: { maxAttempts: 2 },
    priority: 75,
    sharedArtifacts: allInputs,
    tasks,
    aggregation: {
      type: options.distributionMode === "fedavg" ? "fedavg-json" : "collect-json",
      outputFilename: options.distributionMode === "fedavg" ? "merged_model.json" : "workspace_results.json",
    },
  };
}

/**
 * Parses `__SD_METRIC__:{...}` lines emitted by Python training shards for live plotting.
 */
export function extractMetricFromLogLine(line: string): WorkspaceMetricPoint | null {
  const prefix = "__SD_METRIC__:";
  const idx = line.indexOf(prefix);
  if (idx < 0) return null;
  try {
    const raw = JSON.parse(line.slice(idx + prefix.length).trim()) as Partial<WorkspaceMetricPoint>;
    if (typeof raw.epoch !== "number" || typeof raw.loss !== "number") return null;
    return {
      step: typeof raw.step === "number" ? raw.step : raw.epoch,
      epoch: raw.epoch,
      shard: typeof raw.shard === "number" ? raw.shard : 0,
      loss: raw.loss,
      accuracy: typeof raw.accuracy === "number" ? raw.accuracy : undefined,
      device: typeof raw.device === "string" ? raw.device : undefined,
    };
  } catch {
    return null;
  }
}
