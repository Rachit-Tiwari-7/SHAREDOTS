# Future Feature Blueprints (`future.md`)

Planned high-impact enhancements designed to make **Sharedots** effortless and immediately valuable for everyday developers, researchers, and teams.

---

## Feature 1 (Idea #3): In-Browser Output Artifacts Preview & Collector

Turn raw task outputs inside **Processes / Job Shards** into rich, interactive in-browser previews and one-click downloads instead of terminal-only JSON/paths.

```mermaid
flowchart LR
    W["Worker Nodes<br/>Python / WASM / OCI"] -->|"Upload output<br/>(.png, .csv, .json, .mp4, .npy)"| AS["Coordinator ArtifactStore<br/>SHA-256 Verified"]
    AS -->|"GET /api/artifacts/:id<br/>& /api/coordinator/jobs/:id"| UI["Web Dashboard<br/>Job Studio & Processes"]
    UI --> PREV{"Artifact Type<br/>Inspector"}
    PREV -->|".png / .jpg / .webp"| IMG["Inline Image Gallery<br/>(zoom + download)"]
    PREV -->|".csv / .json"| TBL["Interactive Table &<br/>Metric Summary Cards"]
    PREV -->|".npy"| MAT["Matrix Shape, Dtype &<br/>Heatmap Preview"]
    PREV -->|".mp4 / .zip / bin"| DL["Direct Download /<br/>Aggregated Bundle"]
```

### Planned Capabilities
1. **Per-Job & Per-Shard Artifact Viewer (`apps/web-frontend`):**
   - Extend `JobsTopologyPanel` and `JobStudioPanel` to fetch `outputArtifactId` metadata once a job or task completes.
   - Render MIME/extension-aware previews safely in a clean drawer or panel:
     - **Images (`.png`, `.jpg`, `.svg`):** Side-by-side rendered frame gallery across distributed shards.
     - **Structured Data (`.csv`, `.json`):** Searchable data grid, JSON tree toggle, and 1-click file download.
     - **Numerical Tensors (`.npy`):** Shape/dtype badge plus summary stats (`min`, `max`, `mean`, checksum).
     - **Bundled / Final Output:** Aggregated ZIP or concatenated artifact download straight from the Coordinator proxy (`/api/coordinator/artifacts/:id`).
2. **Drag-and-Drop Input Upload (`JobStudioPanel`):**
   - Allow dropping datasets, images, or scripts directly into **Job Shards** to upload content-addressed input artifacts automatically before dispatching tasks.

### Core Files to Touch
- `apps/web-frontend/src/app/api/coordinator/[...path]/route.ts` *(ensure binary/image `Range` streaming & clean `Content-Type` headers pass through)*
- `apps/web-frontend/src/features/processes/JobsTopologyPanel.tsx` & `JobStudioPanel.tsx` *(Artifact Preview modal/drawer)*
- `apps/coordinator/src/artifacts/artifact-store.ts` *(optional metadata endpoint `/api/artifacts/:id/meta` returning filename, size, MIME, SHA-256)*

---

## Feature 2 (Idea #6): Prebuilt Everyday Workload Templates

Expand **Job Studio** and **TUI Job Studio** beyond developer benchmarks (`Monte Carlo`, `Matrix Multiply`, `Stress`) into practical plug-and-play distributed templates anyone can run in 1 click.

```mermaid
flowchart TD
    PICK["Pick Workload Template<br/>(Job Studio / CLI)"] --> UP["Drop Input Files<br/>or Configure Params"]
    UP --> SPLIT["Automatic Shard Partitioning<br/>across Active Laptops"]
    SPLIT --> EXEC["Parallel Worker Execution<br/>Work-Stealing + Lease Recovery"]
    EXEC --> AGG["Result Aggregation +<br/>In-Browser Output Preview"]
```

### Template Catalog

| Template | Best For | Parallel Strategy | Output Artifact |
| :--- | :--- | :--- | :--- |
| **1. Batch Media / Video Transcoder** | Converting, resizing, or watermark-rendering frames & clips (`FFmpeg` / Pillow) | Split clip frames or image batches across all workers | Rendered frames / `.mp4` / `.zip` |
| **2. Parallel Document & PDF Extractor** | OCR / text extraction / chunking across dozens of PDFs | 1–N files per task partition (work-stealing balanced) | Merged searchable `.json` / `.csv` |
| **3. Local Embedding & Batch ML Inference** | Batch ONNX / HuggingFace / PyTorch inference across laptops | Sharded input batches mapped across nodes (`--gpu` aware) | Combined embeddings `.npy` / predictions `.csv` |
| **4. Hyperparameter / Parameter Sweep** | Running grid searches or financial backtests cleanly | 1 parameter tuple per micro-chunk | Ranked leaderboard `.csv` + chart |
| **5. Automated Web / API Load Probe** | Distributed latency / health benchmarking from multiple hosts | Concurrent worker workers reporting percentiles | Combined p50/p95 latency report |

### Planned Capabilities
1. **Declarative Template Registry (`packages/protocol` / `apps/web-frontend`):**
   - Versioned template manifests declaring required runtimes (`python`, `container`, `wasm`), optional Python/CLI checks, typed parameter form inputs, and default partition counts.
2. **Guided UI Form (`JobStudioPanel.tsx`):**
   - Replacing raw code editing for non-CLI users with clean form controls (e.g., Target Resolution, Batch Size, Partitions) while still letting power users view/edit the generated Python script in the code editor.
3. **One-Command CLI Mirror (`sharedots job template <name>`):**
   - Keep CLI and Web Dashboard templates identical so workflows run reproducibly from terminal, TUI, or browser.
