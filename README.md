<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=6,11,20&height=200&section=header&text=SHAREDOTS&fontSize=70&fontColor=fff&animation=twinkling&fontAlignY=38&desc=Universal%20Distributed%20Compute%20Network&descAlignY=60&descSize=18&descColor=cdd6f4" width="100%"/>
</p>

<p align="center">
  <a href="https://git.io/typing-svg">
    <img src="https://readme-typing-svg.demolab.com?font=Fira+Code&size=22&duration=3000&pause=800&color=7C3AED&center=true&vCenter=true&multiline=true&width=700&height=80&lines=Pool+idle+CPU%2C+RAM+%26+GPU+across+machines;Run+Python+%2F+WASM+%2F+Containers+from+one+SDK;Built+with+Rust+%E2%80%A2+TypeScript+%E2%80%A2+Python" alt="Typing SVG" />
  </a>
</p>

<br/>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Apache--2.0-7C3AED?style=for-the-badge&logo=apache&logoColor=white"/></a>
  <a href="https://github.com/Rachit-Tiwari-7/SHAREDOTS/actions"><img src="https://img.shields.io/github/actions/workflow/status/Rachit-Tiwari-7/SHAREDOTS/ci.yml?branch=main&label=CI%20%2F%20CD&style=for-the-badge&logo=github-actions&logoColor=white&color=059669"/></a>
  <a href="https://github.com/Rachit-Tiwari-7/SHAREDOTS/releases"><img src="https://img.shields.io/badge/version-0.1.0-0EA5E9?style=for-the-badge&logo=semver&logoColor=white"/></a>
  <img src="https://img.shields.io/badge/Node.js-20%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white"/>
  <img src="https://img.shields.io/badge/Rust-stable-CE422B?style=for-the-badge&logo=rust&logoColor=white"/>
  <img src="https://img.shields.io/badge/Python-3.11%2B-3776AB?style=for-the-badge&logo=python&logoColor=white"/>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white"/>
  <img src="https://img.shields.io/badge/Wasmtime-WASI-6935D3?style=for-the-badge&logo=webassembly&logoColor=white"/>
  <img src="https://img.shields.io/badge/SQLite-embedded-003B57?style=for-the-badge&logo=sqlite&logoColor=white"/>
  <img src="https://img.shields.io/badge/Tailscale-mesh-243C4F?style=for-the-badge&logo=tailscale&logoColor=white"/>
  <a href="CONTRIBUTING.md"><img src="https://img.shields.io/badge/PRs-welcome-F59E0B?style=for-the-badge&logo=github&logoColor=white"/></a>
  <a href="https://github.com/Rachit-Tiwari-7/SHAREDOTS/stargazers"><img src="https://img.shields.io/github/stars/Rachit-Tiwari-7/SHAREDOTS?style=for-the-badge&color=F59E0B&logo=github&logoColor=white"/></a>
</p>

<br/>

## 👀 Preview

<p align="center">
  <img src="./docs/assets/preview-landing.jpg" alt="Sharedots Control Plane Landing Preview" width="100%" />
</p>

<details>
<summary>🖥️ View Ink TUI & Multi-Stream Log Streamer Preview</summary>
<br/>
<p align="center">
  <img src="./docs/assets/preview-tui.jpg" alt="Sharedots Ink TUI Multi-Stream Logs Preview" width="92%" />
</p>
</details>

---

## 📋 Table of Contents

<div align="center">

| | Section | | Section |
|:---:|:---|:---:|:---|
| 👀 | [Preview](#-preview) | ⚡ | [Architecture](#-architecture) |
| 🧠 | [How It Works](#-how-it-works) | 🛠️ | [Tech Stack](#%EF%B8%8F-tech-stack) |
| 📁 | [Monorepo Structure](#-monorepo-structure) | 🚀 | [Quick Start](#-quick-start) |
| 🔧 | [Configuration](#-configuration) | 💻 | [Usage](#-usage) |
| 🧪 | [Examples](#-examples--workloads) | 🧬 | [Testing](#-testing) |
| 📊 | [Benchmarks](#-benchmarks) | 🗺️ | [Roadmap](#%EF%B8%8F-roadmap) |
| 📖 | [Documentation](#-documentation) | 🏛️ | [Governance](#%EF%B8%8F-governance--policies) |

</div>

---

## ⚡ Architecture

```mermaid
flowchart LR
    subgraph CLUSTER["🌐 SHAREDOTS DISTRIBUTED COMPUTE NETWORK"]
        direction LR

        subgraph CLIENTS["🖥️ Client & Control Plane"]
            direction TB
            DEV["Developer\nSDK · CLI · Ink TUI"]
            PY["Python\n@client.remote"]
            DASH["📊 Web Control Plane :3000\nNext.js · GPU/Wi-Fi/TaskMgr · 3D Mesh"]
            AUTH["🔐 Auth Backend :8000\nExpress · MongoDB · TOTP 2FA"]
            DASH -->|"/api/v1/*"| AUTH
        end

        subgraph COORD["🧭 Coordinator Control Plane (:4000)"]
            direction TB
            SCH["⚖️ Work-Stealing Scheduler\nmicro-chunk · lease watchdog · reserve"]
            JM["📋 Job & Log Relay\npartition · retry · aggregate · daemon-logs"]
            AS["📦 Artifact Store\nSHA-256 · Range resume · TTL"]
            DB[("🗄️ SQLite WAL\nState Store")]
            SCH --> JM --> AS --> DB
        end

        subgraph WORKERS["⚙️ Distributed Worker Fleet"]
            direction TB
            subgraph W1["⚙️ Worker 1"]
                direction TB
                HW1["sysinfo · GPU probe"] --> G1["Resource Guard"]
                G1 --> E1["Python · WASM · OCI"]
                E1 --> C1["SHA-256 LRU Cache"]
            end

            subgraph W2["⚙️ Worker 2"]
                direction TB
                HW2["sysinfo · GPU probe"] --> G2["Resource Guard"]
                G2 --> E2["Python · WASM · OCI"]
                E2 --> C2["SHA-256 LRU Cache"]
            end

            subgraph WN["⚙️ Worker N"]
                WN1["Any OS · Rust stable"]
            end
        end

        DEV & PY -->|"HTTP REST\nHMAC-SHA256"| COORD
        DASH -->|"REST polling"| COORD
        COORD -->|"Binary MsgPack WS\n≤ 256 KB frames"| W1 & W2 & WN
        COORD -->|"Chunked HTTP\nArtifact plane"| C1 & C2
    end

    style CLUSTER fill:none,stroke:#7C3AED,stroke-width:2px,stroke-dasharray: 4 4
    style CLIENTS fill:none,stroke:#38bdf8,stroke-width:1px
    style COORD fill:none,stroke:#10b981,stroke-width:1px
    style WORKERS fill:none,stroke:#f59e0b,stroke-width:1px
    style W1 fill:none,stroke:#64748b,stroke-width:1px
    style W2 fill:none,stroke:#64748b,stroke-width:1px
    style WN fill:none,stroke:#64748b,stroke-width:1px
```

<br/>

### Execution Flow

```mermaid
sequenceDiagram
    autonumber
    actor Dev as 👨‍💻 Developer
    participant SDK as TypeScript / Python SDK
    participant Coord as 🧭 Coordinator
    participant Sched as ⚖️ Scheduler
    participant Worker as ⚙️ Rust Daemon
    participant Exec as 🐍 Executor

    Dev->>SDK: submit(jobSpec) or @remote(fn)(args)
    SDK->>Coord: POST /rooms/:id/jobs (HMAC-SHA256)
    Coord->>Coord: Persist job → SQLite (status: queued)
    Coord->>Sched: Partition tasks (row-block strategy)
    Sched->>Sched: Filter eligible workers → Score → Reserve CPU/RAM
    Sched->>Worker: TASK_ASSIGN (MsgPack WS ≤ 256 KB)
    Worker->>Coord: Pull input artifact (chunked HTTP · SHA-256 verify)
    Worker->>Exec: Spawn isolated subprocess (env scrubbed)
    Exec-->>Worker: Output ready
    Worker->>Coord: Upload output artifact (chunked + SHA-256)
    Coord->>Coord: Aggregate .npy row-blocks → result
    Coord-->>SDK: Job status: completed
    SDK-->>Dev: job.result() / SharedotsFuture.result()
```

<br/>

### Cluster Topology

```mermaid
flowchart TB
    subgraph NETWORK["🌐 SHAREDOTS MULTI-NODE TOPOLOGY & DATA PLANE"]
        direction TB

        subgraph CLIENT["🖥️ Client Environment (Local Host / Remote Dev)"]
            direction LR
            SDK["<b>TypeScript SDK</b><br/>sharedots npm"]
            PYSDK["<b>Python SDK</b><br/>@client.remote · .map()"]
            CLI["<b>CLI</b><br/>sharedots"]
            TUI["<b>Terminal UI</b><br/>Ink v5 · Tailscale"]
        end

        subgraph CORE["🧭 Core Orchestration & Observability Plane"]
            direction LR
            subgraph COORD_P["🧭 Coordinator · Node.js (:4000)"]
                direction TB
                RM["🏠 Room Manager<br/>rooms · secrets · membership"]
                WR["📡 Worker Registry<br/>capabilities · heartbeats · health"]
                SCH_M["⚖️ Resource Scheduler<br/>filter → score → reservation ledger"]
                JM_M["📋 Job & Task Manager<br/>partition · retry · recovery · .npy aggregate"]
                AS_M["📦 Artifact Store<br/>chunked HTTP · Range resume · SHA-256 · TTL"]
                DB_M[("🗄️ SQLite<br/>better-sqlite3<br/>persistent state")]

                RM --> WR --> SCH_M --> JM_M --> AS_M --> DB_M
            end

            subgraph DASH_P["📊 Dashboard · Next.js (:3000)"]
                UI_D["React + Tailwind + Recharts<br/>Live Observability Console"]
            end
        end

        subgraph FLEET["⚙️ Distributed Worker Fleet (Physical / Virtual Hosts)"]
            direction LR
            subgraph W1_NODE["⚙️ Worker Daemon — Machine 1"]
                direction TB
                HW1_N["🔍 Hardware Discovery<br/>sysinfo · nvidia-smi · Python probe"]
                GD1_N["🛡️ Resource Guard<br/>CPU · RAM · GPU limits"]
                CA1_N["💾 Artifact Cache<br/>SHA-256 · LRU · --cache-max-mb"]
                subgraph EX1_N["Pluggable Executors"]
                    direction LR
                    P1_N["🐍 Python"] --- W1W_N["🧊 WASM"] --- O1_N["🐳 OCI"]
                end
                HW1_N --> GD1_N --> EX1_N
                CA1_N --> EX1_N
            end

            subgraph W2_NODE["⚙️ Worker Daemon — Machine 2"]
                direction TB
                HW2_N["🔍 Hardware Discovery<br/>sysinfo · nvidia-smi · Python probe"]
                GD2_N["🛡️ Resource Guard<br/>CPU · RAM · GPU limits"]
                CA2_N["💾 Artifact Cache<br/>SHA-256 · LRU · --cache-max-mb"]
                subgraph EX2_N["Pluggable Executors"]
                    direction LR
                    P2_N["🐍 Python"] --- W2W_N["🧊 WASM"] --- O2_N["🐳 OCI"]
                end
                HW2_N --> GD2_N --> EX2_N
                CA2_N --> EX2_N
            end

            subgraph WN_NODE["⚙️ Worker Daemon — Machine N"]
                WNX_N["Any OS with Rust stable<br/>GPU · ML engines 🔜"]
            end
        end

        SDK & PYSDK & CLI & TUI -->|"HTTP REST\nHMAC-SHA256"| COORD_P
        DASH_P -->|"REST polling"| COORD_P

        COORD_P -->|"Binary MsgPack WS\nControl Plane ≤ 256 KB"| W1_NODE
        COORD_P -->|"Binary MsgPack WS\nControl Plane ≤ 256 KB"| W2_NODE
        COORD_P -->|"Binary MsgPack WS\nControl Plane ≤ 256 KB"| WN_NODE

        COORD_P -->|"Chunked HTTP\nArtifact Data Plane"| CA1_N
        COORD_P -->|"Chunked HTTP\nArtifact Data Plane"| CA2_N
    end

    style NETWORK fill:none,stroke:#7C3AED,stroke-width:2px,stroke-dasharray: 4 4
    style CLIENT fill:none,stroke:#38bdf8,stroke-width:1px
    style CORE fill:none,stroke:#10b981,stroke-width:1px
    style COORD_P fill:none,stroke:#10b981,stroke-width:1px
    style DASH_P fill:none,stroke:#06b6d4,stroke-width:1px
    style FLEET fill:none,stroke:#f59e0b,stroke-width:1px
    style W1_NODE fill:none,stroke:#64748b,stroke-width:1px
    style W2_NODE fill:none,stroke:#64748b,stroke-width:1px
    style WN_NODE fill:none,stroke:#64748b,stroke-width:1px
    style EX1_N fill:none,stroke:#475569,stroke-width:1px
    style EX2_N fill:none,stroke:#475569,stroke-width:1px
```

<br/>

### Worker Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Connecting: daemon start
    Connecting --> Registering: WS handshake OK
    Connecting --> Connecting: backoff + jitter retry
    Registering --> Online: WORKER_REGISTERED ack
    Registering --> Connecting: auth failure
    Online --> Busy: TASK_ASSIGN\nresources reserved
    Online --> Offline: disconnect / SIGTERM
    Online --> Online: 5 s PING/PONG heartbeat
    Busy --> Online: task done\nreservation released
    Busy --> Online: retryable error\nreservation released
    Busy --> Offline: disconnect\nCoordinator re-queues task
    Offline --> Connecting: auto-reconnect
    Offline --> [*]: worker leave
```

---

## 🧠 How It Works

<table>
<tr>
<td width="50%" valign="top">

### 🧭 Coordinator & Work-Stealing

- **Room Manager** — cryptographic HMAC room secrets (`sd_join_` invites) + optional global API key
- **Worker Registry** — tracks capabilities, OS `systemTelemetry`, heartbeats, 15s eviction watchdog
- **Work-Stealing & Guided Scheduler** — heterogeneous micro-chunking + `maxExpiresAt` anti-hoarding leases
- **Job & Task Manager** — row-block partitioning, retry up to `maxAttempts`, sibling cancellation on fatal error
- **Artifact Store** — chunked HTTP upload/download, `Range` resume, SHA-256 integrity, TTL auto-eviction
- **SQLite** — `better-sqlite3` WAL persistent state

</td>
<td width="50%" valign="top">

### ⚙️ Worker Daemon & Task Manager Telemetry

- **Hardware Discovery** — `sysinfo` for CPU/RAM; `nvidia-smi` for CUDA; ROCm/Metal probes
- **Python/NumPy Pinning** — exact interpreter + NumPy version locked at startup
- **Resource Guard** — enforces `--cpu-limit`, `--memory-limit`, and live host RAM checks
- **Signed Manifest Verification** — HMAC-verified before any task executes
- **Process Supervision** — scrubbed env, `RLIMIT_AS` / RSS watchdog, process-tree cleanup
- **Same-Host Task Manager Charts** — non-blocking `/api/host-telemetry` for Integrated GPU, Dedicated GPU, Wi-Fi TX/RX speed, Disk I/O, Handles & OS Processes

</td>
</tr>
<tr>
<td valign="top">

### 🖥️ Web Control Plane, Auth & Observability

| Surface | Capability |
|---------|------------|
| **Landing, Explainers & Downloads** | Smooth Lenis `/`, light-themed `/#download` installers (`Remote-Dots` & `RemoteDots AI`), interactive `/how-it-works`, and GSAP ScrollTrigger `/animated-explainer` |
| **Overview & Hardware** | Live CPU, RAM, iGPU, dGPU, Wi-Fi speed, Disk, OS processes & services |
| **Live `>_ Logs`** | Unified Coordinator + local `worker.log` + TUI `tui-stream.jsonl` (ANSI stripped) |
| **Notifications** | High-signal alerts only (outages, offline nodes, `>=92%` RAM/CPU, job & 2FA events) |
| **Account, 2FA & Judge Bypass** | MongoDB JWT auth, email OTP, TOTP 2FA, backup codes, active sessions, plus hydration-safe isolated **Judge Bypass** (`Judge`) and **Guest Demo** modes |
| **Interactive Mesh** | Full-screen 2D/3D mesh node & task explorer |

</td>
<td valign="top">

### 🔌 Execution Engines & Artifact Plane

| Engine / Feature | Status |
|------------------|--------|
| Python / NumPy | ✅ Active |
| WASM / Wasmtime WASI (fuel + epoch sandbox) | ✅ Active |
| OCI Container (`--network=none`) | ✅ Active |
| Chunked HTTP Artifacts (`Range` + `SHA-256` + LRU) | ✅ Active |
| GPU Kernel Dispatch / PyTorch / TF / JAX | 🔜 Planned |

</td>
</tr>
</table>

---

## 🛠️ Tech Stack

### Infrastructure

| Category | Technology | Role |
|----------|-----------|------|
| **Control Protocol** | TypeScript + Zod + msgpackr | Zod schemas → 22 JSON Schemas; binary MsgPack frames ≤ 256 KB |
| **Auth** | HMAC-SHA256 | Message signing; zero external auth dependency |
| **Coordinator** | Node.js 20 + TypeScript 5.7 | Stateful orchestration; async I/O; native WS |
| **Persistence** | SQLite (`better-sqlite3`) | ACID embedded DB; job/task/worker/artifact state |
| **Logging** | Pino | Fastest Node.js structured JSON logger |
| **Worker Runtime** | Rust stable + Tokio | Memory safe; near-zero overhead; true parallelism |
| **WS Client (Rust)** | tokio-tungstenite | Async non-blocking WebSocket |
| **MsgPack (Rust)** | rmp-serde | Wire-compatible with TypeScript `msgpackr` golden fixtures |
| **Hardware Discovery** | sysinfo | Cross-platform CPU/RAM/GPU capabilities |
| **WASM Runtime** | Wasmtime | Fuel metering + epoch preemption + WASI isolation |
| **HTTP Client (Rust)** | reqwest | Async chunked artifact transfer |

### SDK & Developer Tools

| Category | Technology | Role |
|----------|-----------|------|
| **Python Serialisation** | cloudpickle | Serialises closures & lambdas that `pickle` cannot |
| **Python Compute** | NumPy | Numerical engine; `.npy` row-block format for aggregation |
| **TypeScript SDK** | `sharedots` npm | Room / Job / Artifact abstraction |
| **CLI** | `@sharedots/cli` | `room`, `worker`, `job`, `bench`, `tui` commands |
| **Web Control Plane** | Next.js 14 + Recharts + Tailwind | Live telemetry, iGPU/dGPU/Wi-Fi graphs, 3D mesh, logs & alerts (`:3000`) |
| **Auth Backend** | Express + MongoDB + TOTP MFA | JWT sessions, email verification, 2FA + backup codes, saved rooms (`:8000`) |
| **Terminal UI** | Ink v5 + React 18 | Keyboard-driven terminal dashboard, daemon supervisor & log bridge |
| **Build** | pnpm workspaces + Cargo workspace | Shared cache; workspace dependency hoisting |
| **CI** | GitHub Actions (3-job matrix) | TS+Python → Rust → E2E |

---

## 📁 Monorepo Structure

```
SHAREDOTS/
│
├── apps/
│   ├── coordinator/        ← Node.js Coordinator (:4000 · ws · work-stealing · SQLite)
│   ├── web-frontend/       ← Next.js 14 Control Plane (:3000 · Recharts · Tailwind)
│   ├── web-backend/        ← Express Auth & Account Server (:8000 · MongoDB · 2FA)
│   └── tui/                ← Ink v5 Terminal UI (Tabs 1-5 · daemon tuner · logs bridge)
│
├── crates/
│   └── sharedots-daemon/   ← Rust worker binary (tokio · wasmtime · sysinfo · reqwest)
│
├── engines/
│   ├── python/             ← Python/NumPy executor ✅
│   ├── wasm/               ← Wasmtime WASI executor ✅
│   ├── container/          ← OCI container executor ✅
│   ├── gpu/                ← GPU stub 🔜
│   └── ml/                 ← pytorch / tensorflow / jax stubs 🔜
│
├── packages/
│   ├── protocol/           ← Zod schemas · MsgPack · HMAC · golden fixtures
│   ├── sdk/                ← TypeScript SDK (sharedots npm)
│   ├── cli/                ← sharedots CLI + fallback node-worker
│   └── sdk-python/         ← Python SDK (@client.remote · .map() · gather)
│
├── compiled_apps/      ← Staged Windows installers (Dekstop apps/*.exe) & Android APKs (android/*.apk)
├── examples/           ← Runnable workload examples
├── scripts/
│   ├── bench/              ← Matrix benchmark runner + real JSON results
│   └── e2e.sh              ← 8-step E2E acceptance suite
└── docs/                   ← 01_GETTING_STARTED.md .. 22_SEO.md
```

---

## 🚀 Quick Start

### Prerequisites

<table>
<tr>
<td><img src="https://img.shields.io/badge/Node.js-≥20.0-339933?style=flat-square&logo=nodedotjs&logoColor=white"/></td>
<td>Coordinator, Dashboard, CLI, TUI</td>
</tr>
<tr>
<td><img src="https://img.shields.io/badge/pnpm-≥10.x-F69220?style=flat-square&logo=pnpm&logoColor=white"/></td>
<td>Monorepo package manager</td>
</tr>
<tr>
<td><img src="https://img.shields.io/badge/Rust-stable-CE422B?style=flat-square&logo=rust&logoColor=white"/></td>
<td>Worker daemon binary</td>
</tr>
<tr>
<td><img src="https://img.shields.io/badge/Python-≥3.11-3776AB?style=flat-square&logo=python&logoColor=white"/></td>
<td>Python executor engine</td>
</tr>
<tr>
<td><img src="https://img.shields.io/badge/numpy-≥1.24-013243?style=flat-square&logo=numpy&logoColor=white"/> <img src="https://img.shields.io/badge/cloudpickle-≥3.0-3776AB?style=flat-square&logo=python&logoColor=white"/></td>
<td>Python SDK dependencies</td>
</tr>
</table>

### Installation

```bash
# Clone
git clone https://github.com/Rachit-Tiwari-7/SHAREDOTS.git && cd SHAREDOTS

# Install workspace dependencies
pnpm install

# Build all TypeScript packages
pnpm -r build

# Install Python dependencies
pip install numpy cloudpickle

# Build the Rust worker daemon
cargo build --release --manifest-path Cargo.toml

# (Optional) Link CLI globally
cd packages/cli && npm link && cd ../..
```

### Run Locally

```bash
# 1. Start the Coordinator (http://localhost:4000)
pnpm coordinator:dev

# 2. Start the Account & 2FA Backend (http://localhost:8000 — copy apps/web-backend/.env.example → .env first)
pnpm --dir apps/web-backend dev

# 3. Start the Web Control Plane → http://localhost:3000
pnpm dashboard:dev

# 4. Launch the Terminal UI (or use CLI directly: sharedots up)
pnpm --filter @sharedots/tui dev
```

> **Tip:** Press **`w`** inside the Ink TUI to launch the dashboard pre-authenticated to your active room. For hosted Render vs local `:4000` setup details, see [`docs/02_SETUP.md`](docs/02_SETUP.md) and [`docs/03_HOSTED_VS_LOCAL.md`](docs/03_HOSTED_VS_LOCAL.md).

---

## 🔧 Configuration

### Coordinator

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `4000` | HTTP + WS listen port |
| `HOST` | `0.0.0.0` | Bind address |
| `SHAREDOTS_DATA_DIR` | `.sharedots/coordinator` | SQLite DB and artifact storage root |
| `SHAREDOTS_HEARTBEAT_TIMEOUT_MS` | `15000` | Worker eviction timeout (ms) |
| `SHAREDOTS_ARTIFACT_TTL_MS` | `86400000` | Artifact auto-eviction TTL (ms) |
| `SHAREDOTS_API_KEY` | *(none)* | Optional global API key for all HTTP endpoints |
| `SHAREDOTS_TLS_CERT` | *(none)* | Path to TLS certificate (recommended in production) |
| `SHAREDOTS_TLS_KEY` | *(none)* | Path to TLS private key |

### Worker Daemon

| Variable | Default | Description |
|----------|---------|-------------|
| `SHAREDOTS_COORDINATOR` | `http://localhost:4000` | Coordinator base URL |
| `SHAREDOTS_ROOM_ID` | *(required)* | Room ID to join |
| `SHAREDOTS_TOKEN` | *(required)* | Room authentication secret |
| `SHAREDOTS_CPU_LIMIT` | *(all cores)* | Max CPU contribution percentage (1–100) |
| `SHAREDOTS_MEMORY_LIMIT` | *(all RAM)* | Max RAM contribution in MiB |
| `SHAREDOTS_CACHE_MAX_MB` | `2048` | LRU artifact cache size in MiB |
| `SHAREDOTS_GPU` | `false` | Opt-in to GPU resource contribution |
| `SHAREDOTS_HEARTBEAT_SEC` | `5` | Heartbeat interval in seconds |

### Auth Backend (`apps/web-backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `8000` | Auth REST API listen port |
| `MONGO_URI` | *(required)* | MongoDB Atlas connection string (`mern_db`) |
| `APP_ORIGIN` | `http://localhost:3000` | Allowed frontend origin (CORS & email links) |
| `JWT_SECRET` | *(required)* | Access token signing secret |
| `JWT_EXPIRES_IN` | `15m` | Access JWT lifetime |
| `JWT_REFRESH_SECRET` | *(required)* | Refresh token signing secret |
| `JWT_REFRESH_EXPIRES_IN` | `30d` | Refresh JWT lifetime |
| `RESEND_API_KEY` | *(optional)* | Resend API key for OTP / password emails |
| `MAILER_SENDER` | `onboarding@resend.dev` | Sender address for verification emails |

---

## 💻 Usage

### CLI

```bash
sharedots room create [--name NAME] [--coordinator URL]

sharedots worker join <ROOM_ID> --token <SECRET>
sharedots worker start [--cpu-limit N] [--memory-limit MB] [--gpu]
sharedots worker status | stop | leave | logs

sharedots job submit <job.json>
sharedots bench [--size N] [--partitions P]
sharedots tui
```

### TypeScript SDK

```typescript
import { Sharedots } from "sharedots";

const client = new Sharedots({ coordinator: "http://localhost:4000", token: "secret" });
const room   = await client.connect("room-abc-123");

const job = await room.submit({
  name: "matrix-multiply",
  runtime: "python",
  strategy: "row_partition",
  spec: { matrixSize: 1024, partitions: 4 },
});

job.on("progress", ({ percent }) => console.log(`${percent}%`));
const result = await job.result();
```

### Python SDK — `@remote` Decorator

```python
import numpy as np
import sharedots as sd

client = sd.Client(coordinator="http://localhost:4000", room_id="room-abc-123", token="secret")

# ① Single call → returns SharedotsFuture
@client.remote(cpu=4, memory="2GB")
def matmul(a, b):
    return np.dot(a, b)

result = matmul(np.eye(512), np.eye(512)).result(timeout=60)

# ② Sharded batch → auto-distributed across all workers
results = matmul.map([(A_i, B) for A_i in slices])

# ③ Gather multiple futures
all_results = sd.gather([matmul(A_i, B) for A_i in slices])

# ④ Local debug — no network, runs in-process
local = matmul.local(np.eye(10), np.eye(10))
```

---

## 🧪 Examples & Workloads

| Example | Description |
|---------|-------------|
| [`hello-compute`](examples/hello-compute/) | Minimal Python task via `job.json` |
| [`matrix-multiplication`](examples/matrix-multiplication/) | 2048×2048 float32 matmul, row-partition strategy |
| [`parallel-processing`](examples/parallel-processing/) | Sharded batch + SIGKILL worker-loss recovery |
| [`remote-decorator`](examples/remote-decorator/) | Python `@client.remote` + `.map()` demo |
| [`wasm-compute`](examples/wasm-compute/) | WASI sandbox + fuel metering |
| [`pytorch-training`](examples/pytorch-training/) | Distributed PyTorch job spec *(GPU required)* |
| [`tensorflow-training`](examples/tensorflow-training/) | TensorFlow job spec |
| [`video-rendering`](examples/video-rendering/) | Frame batch rendering across cluster nodes |

---

## 🧬 Testing

```bash
pnpm -r test                                  # All TypeScript Vitest suites across 5 workspaces (web-frontend: 12 files, 37 tests)
pnpm --filter @sharedots/web-frontend build   # Production Next.js build + middleware verification
pnpm --dir apps/web-backend exec tsc --noEmit # Typecheck Express Auth & 2FA backend
python -m pytest                              # Python SDK — 24 tests
cargo test --manifest-path Cargo.toml         # Rust daemon — 6 tests
bash ./scripts/e2e.sh                         # Full 8-step E2E (2 workers · 2048² matmul · SIGKILL recovery)
```

<div align="center">

| Suite | Test Files | Tests | Status |
|:------|:----------:|:-----:|:------:|
| `@sharedots/protocol`, `@sharedots/coordinator`, `@sharedots/tui`, `@sharedots/cli` (from `19_AUDIT_1.md`) | 18 | 122 | ✅ |
| `@sharedots/web-frontend` (`vitest run` + `next build`, 2026-11-28) | 12 | 37 | ✅ |
| Auth Backend (`apps/web-backend` `tsc --noEmit`) | — | Typecheck | ✅ |
| Python — pytest | 5 | 24 | ✅ |
| Rust — cargo test | — | 6 | ✅ |
| E2E acceptance suite | — | 8 steps | ✅ |

</div>

---

## 📊 Benchmarks

> **Honest measurements** — including artifact upload/download, SHA-256 verification, subprocess spawn, and row-block aggregation on a **single physical host**. Multi-machine clusters amortise transfer cost on larger workloads.

<div align="center">

**2048 × 2048 float32 Matrix Multiplication — 2 workers · 4 partitions**

| Metric | Value |
|:-------|------:|
| Single-machine NumPy baseline | `62.6 ms` |
| Distributed wall-clock | `1,591 ms` |
| Coordinator job duration | `875 ms` |
| Transfer overhead | `1,815 ms` |
| Result accuracy (`np.allclose`) | ✅ Verified |
| Max absolute error | `1.07 × 10⁻⁴` |

</div>

---

## 🗺️ Roadmap

<div align="center">

| Milestone | Scope | Status |
|:----------|:------|:------:|
| M0 | Monorepo, CI pipeline, protocol, 14 docs | ✅ |
| M1 | Coordinator, Zod protocol, HMAC auth, SQLite | ✅ |
| M2 | Rust daemon, hardware discovery, heartbeats, reconnect | ✅ |
| M3 | TypeScript SDK, resource scheduler, Python executor | ✅ |
| M4 | Chunked ArtifactStore, .npy aggregation, SIGKILL recovery | ✅ |
| M5 | Real benchmarks, Next.js dashboard, full E2E suite | ✅ |
| M6 | WASM/Wasmtime executor, OCI container executor | ✅ |
| M7 | Ink v5 TUI, daemon tuner, job studio, multi-stream log bridge | ✅ |
| M8 | Python `@remote` SDK, `.map()`, `SharedotsFuture` | ✅ |
| M9 | Dynamic work-stealing micro-chunking & lease watchdog | ✅ |
| M10 | Web Control Plane (`:3000`), Auth/2FA Backend (`:8000`), GPU/Wi-Fi telemetry & high-signal alerts | ✅ |
| M11 | GPU kernel execution (CUDA / ROCm / Metal) | 🔜 |
| M12 | Distributed ML — PyTorch / TF / JAX (data · model · pipeline parallel) | 🔜 |
| M13 | Prometheus metrics, OpenTelemetry tracing | 🔜 |
| M14 | Multi-coordinator federation / global mesh | 🔜 |

</div>

---

## 📖 Documentation

<div align="center">

| Guide | Topic |
|:------|:------|
| [`docs/01_GETTING_STARTED.md`](docs/01_GETTING_STARTED.md) | Prerequisites, 3-terminal local setup & first cluster run |
| [`docs/02_SETUP.md`](docs/02_SETUP.md) | Step-by-step installation, local launch, multi-device join & UI walkthrough |
| [`docs/03_HOSTED_VS_LOCAL.md`](docs/03_HOSTED_VS_LOCAL.md) | Render vs Local (`:4000`) Coordinator behavior & persistence guide |
| [`docs/04_MULTI_DEVICE.md`](docs/04_MULTI_DEVICE.md) | Joining laptops across LAN / Tailscale / internet meshes |
| [`docs/05_ARCHITECTURE.md`](docs/05_ARCHITECTURE.md) | Core platform & service separation architecture |
| [`docs/06_PROTOCOL.md`](docs/06_PROTOCOL.md) | MessagePack frames, Work-Stealing & HMAC authentication |
| [`docs/07_SCHEDULING.md`](docs/07_SCHEDULING.md) | Resource scoring, reservations & work-stealing leases |
| [`docs/08_WRITING_WORKLOADS.md`](docs/08_WRITING_WORKLOADS.md) | Python, WASI WASM & OCI workload authoring guide |
| [`docs/10_REMOTEDOTS_AI_GUIDE.md`](docs/10_REMOTEDOTS_AI_GUIDE.md) | RemoteDots AI desktop/mobile setup, joystick controls, multi-model & CLI subscription guide |
| [`compiled_apps/README.md`](compiled_apps/README.md) | Staged Windows `.exe` & Android `.apk` builds (`Remote-Dots` & `RemoteDots AI`) + web download routing |
| [`docs/11_SECURITY.md`](docs/11_SECURITY.md) | Trust boundary, Wasmtime/OCI sandboxing, 2FA & proxy rules |
| [`docs/13_TESTING.md`](docs/13_TESTING.md) | Automated workspace test suite matrix & E2E verification |
| [`docs/15_TROUBLESHOOTING.md`](docs/15_TROUBLESHOOTING.md) | Daemon backoff loops, ports, auth modes & Windows tips |
| [`docs/17_ROADMAP.md`](docs/17_ROADMAP.md) | Completed milestones (`M0–M9`) & upcoming hardening |
| [`docs/18_FUTURE.md`](docs/18_FUTURE.md) | Upcoming feature blueprints: Output Artifacts Preview & Everyday Workload Templates |
| [`docs/19_AUDIT_1.md`](docs/19_AUDIT_1.md) | System audit scorecard, architecture diagrams, test proof & security checklist |
| [`docs/22_SEO.md`](docs/22_SEO.md) | Google Search Console verification, `sitemap.xml`, `robots.txt` & indexing guide |

</div>

---

## 🏛️ Governance & Policies

<div align="center">

| Document | Purpose |
|:---------|:--------|
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Branching model · dev setup · commit conventions · PR workflow |
| [`SECURITY.md`](SECURITY.md) | Vulnerability disclosure · supported versions · security architecture |
| [`PRIVACY.md`](PRIVACY.md) | Data inventory · what is NOT collected · operator guidance |
| [`LICENSE`](LICENSE) | Apache License 2.0 — `2026 Sharedots Contributors` |

</div>

---

<p align="center">
  <img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=6,11,20&height=120&section=footer&animation=twinkling" width="100%"/>
</p>

<p align="center">
  <sub>Built with ❤️ by <a href="https://github.com/Rachit-Tiwari-7">Rachit Tiwari</a> and Sharedots Contributors</sub><br/>
  <sub>
    <a href="https://github.com/Rachit-Tiwari-7/SHAREDOTS">⭐ Star</a> ·
    <a href="https://github.com/Rachit-Tiwari-7/SHAREDOTS/issues">🐛 Issues</a> ·
    <a href="https://github.com/Rachit-Tiwari-7/SHAREDOTS/discussions">💬 Discussions</a> ·
    <a href="docs/01_GETTING_STARTED.md">📖 Docs</a>
  </sub>
</p>
