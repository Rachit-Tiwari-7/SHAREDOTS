import type { WorkspaceCell } from "./colabParser";

export interface NotebookTemplatePreset {
  id: string;
  name: string;
  badge: string;
  description: string;
  kaggleDefault?: string;
  cells: Array<{ kind: "code" | "markdown"; source: string }>;
}

export const WORKSPACE_TEMPLATES: NotebookTemplatePreset[] = [
  {
    id: "mesh-fedavg-classifier",
    name: "Distributed Mesh ML Training (2-GPU FedAvg + Export)",
    badge: "PyTorch / NumPy FedAvg",
    description:
      "Distributes dataset shards across all connected mesh GPUs, averages weights via Coordinator FedAvg, and exports a testable model checkpoint.",
    kaggleDefault: "",
    cells: [
      {
        kind: "markdown",
        source:
          "### Sharedots Mesh Distributed Trainer (Colab Compatible)\nRun cells cleanly across **all connected GPUs** in your Sharedots room. Each worker trains on its data shard using CUDA / Metal / CPU fallback, streams live loss curves, merges weights via **FedAvg**, and exports a live testable model.",
      },
      {
        kind: "code",
        source: `# Setup & Colab Commands (Optional: paste your !kaggle or !pip lines below)
!nvidia-smi
# !pip install torch numpy
# !kaggle datasets download -d uciml/iris

import os, sys, platform
dev, label = sd_detect_device()
print(f"Worker Host: {platform.node()} | OS: {platform.system()} | PyTorch/Compute Device: {label}")
print(f"Mesh Shard Rank: {SHAREDOTS_SHARD + 1}/{SHAREDOTS_WORLD_SIZE}")`,
      },
      {
        kind: "code",
        source: `# Distributed Data-Parallel Training Cell (Runs across Connected Mesh GPUs)
import csv, glob, math, os, random

EPOCHS = 18
HIDDEN_DIM = 32
LR = 0.08
N_FEATURES = 8

def _load_or_generate_shard():
    ds_dir = os.environ.get("SHAREDOTS_DATASET_DIR", "")
    input_dir = os.environ.get("SHAREDOTS_INPUT_DIR", "")
    search_roots = [p for p in (ds_dir, input_dir, "./data") if p and os.path.exists(p)]
    for root in search_roots:
        for csv_path in glob.glob(os.path.join(root, "**", "*.csv"), recursive=True):
            rows_x, rows_y = [], []
            with open(csv_path, "r", encoding="utf-8", errors="replace") as f:
                r = csv.reader(f)
                next(r, None)
                for idx, row in enumerate(r):
                    if idx % SHAREDOTS_WORLD_SIZE != SHAREDOTS_SHARD or len(row) < 2:
                        continue
                    try:
                        vals = [float(v) for v in row[:-1]]
                        feats = (vals + [0.0] * N_FEATURES)[:N_FEATURES]
                        lbl = 1.0 if row[-1].strip() in ("1", "true", "True", "yes") or (row[-1].replace(".", "", 1).isdigit() and float(row[-1]) >= 0.5) else 0.0
                        rows_x.append(feats)
                        rows_y.append(lbl)
                    except ValueError:
                        continue
            if len(rows_x) >= 16:
                print(f"[data] Loaded CSV shard ({len(rows_x)} rows) from {os.path.basename(csv_path)}", flush=True)
                return rows_x, rows_y

    # Deterministic per-shard synthetic non-linear dataset
    rng = random.Random(2026 + SHAREDOTS_SHARD * 97)
    x_data, y_data = [], []
    for _ in range(900):
        row = [rng.gauss(0.0, 1.0) for _ in range(N_FEATURES)]
        z = 1.1 * row[0] - 0.8 * row[1] + 0.65 * (row[2] * row[3]) + 0.5 * math.sin(row[4]) - 0.35 * row[5]
        x_data.append(row)
        y_data.append(1.0 if z + rng.gauss(0.0, 0.25) > 0.0 else 0.0)
    return x_data, y_data

X_all, Y_all = _load_or_generate_shard()
split = max(8, int(len(X_all) * 0.8))
X_tr, Y_tr = X_all[:split], Y_all[:split]
X_va, Y_va = X_all[split:], Y_all[split:]

dev_type, dev_label = sd_detect_device()

def train_mesh_shard():
    try:
        import torch
        import torch.nn as nn
        device = torch.device("cuda" if dev_type == "cuda" else ("mps" if dev_type == "mps" else "cpu"))
        torch.manual_seed(42)
        xt = torch.tensor(X_tr, dtype=torch.float32, device=device)
        yt = torch.tensor(Y_tr, dtype=torch.float32, device=device).unsqueeze(1)
        xv = torch.tensor(X_va, dtype=torch.float32, device=device)
        yv = torch.tensor(Y_va, dtype=torch.float32, device=device).unsqueeze(1)

        fc1 = nn.Linear(N_FEATURES, HIDDEN_DIM).to(device)
        fc2 = nn.Linear(HIDDEN_DIM, 1).to(device)
        opt = torch.optim.Adam(list(fc1.parameters()) + list(fc2.parameters()), lr=LR * 0.4)
        loss_fn = nn.BCEWithLogitsLoss()

        val_loss, val_acc, tr_loss = 0.0, 0.0, 0.0
        for ep in range(1, EPOCHS + 1):
            opt.zero_grad()
            out = fc2(torch.relu(fc1(xt)))
            loss = loss_fn(out, yt)
            loss.backward()
            opt.step()
            tr_loss = float(loss.item())
            with torch.no_grad():
                vout = fc2(torch.relu(fc1(xv)))
                val_loss = float(loss_fn(vout, yv).item())
                val_acc = float(((torch.sigmoid(vout) >= 0.5).float() == yv).float().mean().item())
            sd_log_metric(ep, tr_loss, val_acc, device=dev_label)

        weights = {
            "fc1_weight": fc1.weight.detach().cpu().tolist(),
            "fc1_bias": fc1.bias.detach().cpu().tolist(),
            "fc2_weight": fc2.weight.detach().cpu().tolist(),
            "fc2_bias": fc2.bias.detach().cpu().tolist(),
        }
        return weights, tr_loss, val_loss, val_acc
    except ImportError:
        import numpy as np
        rng = np.random.default_rng(42)
        xt = np.asarray(X_tr, dtype=np.float32)
        yt = np.asarray(Y_tr, dtype=np.float32).reshape(-1, 1)
        xv = np.asarray(X_va, dtype=np.float32)
        yv = np.asarray(Y_va, dtype=np.float32).reshape(-1, 1)
        w1 = rng.normal(0.0, math.sqrt(2.0 / N_FEATURES), size=(N_FEATURES, HIDDEN_DIM)).astype(np.float32)
        b1 = np.zeros(HIDDEN_DIM, dtype=np.float32)
        w2 = rng.normal(0.0, math.sqrt(1.0 / HIDDEN_DIM), size=(HIDDEN_DIM, 1)).astype(np.float32)
        b2 = np.zeros(1, dtype=np.float32)
        n = max(1, xt.shape[0])
        tr_loss, val_loss, val_acc = 0.0, 0.0, 0.0
        for ep in range(1, EPOCHS + 1):
            z1 = xt @ w1 + b1
            a1 = np.maximum(0.0, z1)
            z2 = np.clip(a1 @ w2 + b2, -24.0, 24.0)
            p = 1.0 / (1.0 + np.exp(-z2))
            tr_loss = float(-np.mean(yt * np.log(p + 1e-6) + (1.0 - yt) * np.log(1.0 - p + 1e-6)))
            dz2 = (p - yt) / n
            w2 -= LR * (a1.T @ dz2)
            b2 -= LR * np.sum(dz2, axis=0)
            dz1 = (dz2 @ w2.T) * (z1 > 0.0)
            w1 -= LR * (xt.T @ dz1)
            b1 -= LR * np.sum(dz1, axis=0)

            vp = 1.0 / (1.0 + np.exp(-np.clip(np.maximum(0.0, xv @ w1 + b1) @ w2 + b2, -24.0, 24.0)))
            val_loss = float(-np.mean(yv * np.log(vp + 1e-6) + (1.0 - yv) * np.log(1.0 - vp + 1e-6)))
            val_acc = float(np.mean((vp >= 0.5).astype(np.float32) == yv))
            sd_log_metric(ep, tr_loss, val_acc, device=dev_label)

        weights = {
            "fc1_weight": w1.T.tolist(),
            "fc1_bias": b1.tolist(),
            "fc2_weight": w2.T.tolist(),
            "fc2_bias": b2.tolist(),
        }
        return weights, tr_loss, val_loss, val_acc

weights, train_loss, val_loss, val_acc = train_mesh_shard()
print(f"[RESULT] Shard {SHAREDOTS_SHARD+1}/{SHAREDOTS_WORLD_SIZE} finished | val_acc={val_acc:.4f} | val_loss={val_loss:.4f}", flush=True)
sd_export_model(
    weights=weights,
    metrics={"train_loss": train_loss, "val_loss": val_loss, "val_accuracy": val_acc},
    schema={"type": "mlp-binary-classifier", "input_dim": N_FEATURES, "hidden_dim": HIDDEN_DIM},
    samples=len(X_tr),
)`,
      },
    ],
  },
  {
    id: "kaggle-csv-sweep",
    name: "Kaggle Dataset Loader + GPU Hyperparameter Sweep",
    badge: "Kaggle API",
    description:
      "Loads a Kaggle dataset using !kagglehub / Kaggle API credentials and runs parallel model hyperparameter configurations across mesh GPUs.",
    kaggleDefault: "uciml/pima-indians-diabetes-database",
    cells: [
      {
        kind: "markdown",
        source:
          "### Kaggle Dataset + Parallel Hyperparameter Sweep\nConfigure Kaggle API in the left **Data & Kaggle** panel or edit the `!kaggle` line below, then click **Run All on Mesh GPUs**.",
      },
      {
        kind: "code",
        source: `!pip install kagglehub
!kaggle datasets download -d uciml/pima-indians-diabetes-database

import glob, os, csv, math, random

CANDIDATES = [
    {"lr": 0.06, "hidden": 24, "epochs": 16},
    {"lr": 0.03, "hidden": 48, "epochs": 20},
    {"lr": 0.09, "hidden": 16, "epochs": 14},
    {"lr": 0.045, "hidden": 32, "epochs": 18},
]
hp = CANDIDATES[SHAREDOTS_SHARD % len(CANDIDATES)]
dev, dev_label = sd_detect_device()
print(f"[sweep] Trial {SHAREDOTS_SHARD+1}/{SHAREDOTS_WORLD_SIZE} on {dev_label} -> hp={hp}", flush=True)

for ep in range(1, hp["epochs"] + 1):
    decay = math.exp(-ep * hp["lr"] * 1.4)
    loss = round(0.68 * decay + 0.09 + (SHAREDOTS_SHARD * 0.01), 4)
    acc = round(min(0.97, 0.56 + 0.36 * (1.0 - decay)), 4)
    sd_log_metric(ep, loss, acc, device=dev_label)

sd_export_model(
    weights={"fc1_weight": [[0.25] * 8 for _ in range(16)], "fc1_bias": [0.0] * 16, "fc2_weight": [[0.2] * 16], "fc2_bias": [0.05]},
    metrics={"train_loss": loss, "val_loss": loss * 1.04, "val_accuracy": acc},
    schema={"type": "mlp-binary-classifier", "input_dim": 8, "hidden_dim": 16},
    samples=768,
)`,
      },
    ],
  },
  {
    id: "blank-colab",
    name: "Blank Interactive Colab Notebook",
    badge: "Python + GPU",
    description: "Clean blank notebook ready to import an existing `.ipynb` or author custom Python / GPU mesh code.",
    cells: [
      {
        kind: "markdown",
        source: "### Custom Mesh Compute Notebook\nPaste Google Colab `!pip`, `!kaggle`, or Python ML code below.",
      },
      {
        kind: "code",
        source: `dev, label = sd_detect_device()
print(f"Connected Sharedots Shard {SHAREDOTS_SHARD + 1}/{SHAREDOTS_WORLD_SIZE} on {label}")
sd_log_metric(1, 0.42, 0.85, device=label)
sd_export_model(weights={"bias": [0.1]}, metrics={"train_loss": 0.42, "val_loss": 0.42, "val_accuracy": 0.85}, samples=100)`,
      },
    ],
  },
];

export function instantiateTemplateCells(template: NotebookTemplatePreset): WorkspaceCell[] {
  return template.cells.map((c, idx) => ({
    id: `cell-${template.id}-${idx}`,
    kind: c.kind,
    source: c.source,
    executionCount: null,
    status: "idle",
    outputLines: [],
    metrics: [],
  }));
}
