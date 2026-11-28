# ML Workspace (Colab-Style IDE), Kaggle API & Multi-GPU Mesh Training

Sharedots includes a Google Colab-compatible **`ML Workspace`** directly inside the Next.js Control Plane (`/dashboard?tab=workspace&nav=workspace`). It executes Python notebooks across connected mesh workers (`PyTorch CUDA / ROCm / Metal` with automatic `NumPy` fallback), pulls datasets directly from Kaggle or local CSV staging, merges shard checkpoints via **Coordinator FedAvg (`fedavg-json`)**, and lets you export and test the unified model immediately.

---

## 1. End-to-End Flow (`Kaggle -> Mesh Workers -> FedAvg Model`)

```mermaid
flowchart LR
    KAG["Kaggle API / Upload CSV\n(!kaggle datasets download)"] --> W["Connected Mesh Workers\n(gpu-node-alpha + gpu-node-beta)"]
    W -->|"Shard 0 (idx % 2 == 0)"| GPU1["GPU Worker 1\nworkspace_shard_0.json"]
    W -->|"Shard 1 (idx % 2 == 1)"| GPU2["GPU Worker 2\nworkspace_shard_1.json"]
    GPU1 & GPU2 -->|"Artifact Upload + SHA-256"| COORD["Coordinator FedAvg Reducer\n(fedavg-json -> merged_model.json)"]
    COORD --> TEST["Workspace Export (.json / .py)\n& Live Model Inference Tester"]
```

---

## 2. How Kaggle Integration Works

1. Generate your `kaggle.json` token at **kaggle.com → Settings → API → Create New Token**.
2. In the **ML Workspace**, click **`Kaggle API`** in the top bar (or open the Database icon in the slim left activity bar).
3. Import `kaggle.json` (or enter `Username` + `API Key`) and enter a dataset slug (e.g. `uciml/pima-indians-diabetes-database`), then click **`Insert Cell`**.
4. Credentials stay strictly in browser session state (`KAGGLE_USERNAME` / `KAGGLE_KEY`) and are injected only into the signed task manifest subprocess environment (`cmd.env` inside `crates/sharedots-daemon/src/executor/python.rs`), isolated with `KAGGLEHUB_CACHE` inside each task's ephemeral `.ml-cache`.
5. Prefer uploading large CSVs once via **Local CSV Stage** if all peers are on your local LAN/Wi-Fi so each worker fetches directly from the Coordinator `ArtifactStore`.

---

## 3. Open & Test It Yourself Right Now

Your servers are running locally (`:4000` Coordinator, `:8000` Web-Backend with MongoDB, `:3000` Web-Frontend) with room `room-3f6a02c7` already created:

1. **Connect 1 or 2 workers in PowerShell** (optional `--gpu` to pool RTX 4050 VRAM):

```powershell
E:\SHAREDOTS\target\release\sharedots-daemon.exe --coordinator http://127.0.0.1:4000 --room-id room-3f6a02c7 --token d7be6a1f14bd6bfbd9ea0591aa7792d2d3dddadc11f36eeda885945c0dfef7fb --worker-id worker-1 --gpu
```

*(Optional second peer or local worker)*:

```powershell
E:\SHAREDOTS\target\release\sharedots-daemon.exe --coordinator http://127.0.0.1:4000 --room-id room-3f6a02c7 --token d7be6a1f14bd6bfbd9ea0591aa7792d2d3dddadc11f36eeda885945c0dfef7fb --worker-id worker-2 --state-dir .sharedots/state-w2 --work-dir .sharedots/work-w2 --gpu
```

*(If restarting against a fresh SQLite DB where `room-3f6a02c7` does not exist yet, create a room via `POST http://127.0.0.1:4000/api/rooms` or the TUI/Dashboard **Add Node** flow.)*

2. **Open the Workspace directly in Chrome/Edge:**
   `http://localhost:3000/dashboard?tab=workspace&nav=workspace&room=room-3f6a02c7&token=d7be6a1f14bd6bfbd9ea0591aa7792d2d3dddadc11f36eeda885945c0dfef7fb&coordinator=http://127.0.0.1:4000`

3. Click **`Run All`** (or use **`Kaggle API`** in the top bar / left database icon to pull a Kaggle dataset or upload a `.csv`), then use **`Export Weights (.json)`**, **`Export Python Runner (.py)`**, and **`Test Exported Model`** at the bottom once training finishes.
