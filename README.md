<div align="center">

# ⚡ SHAREDOTS

### *Universal Distributed Compute Network*

> **Pool idle CPU, RAM & GPU across your machines into an authenticated compute mesh — run Python, WASM, and containerized workloads from a single SDK and CLI.**

---

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue?style=for-the-badge&logo=apache&logoColor=white)](LICENSE)
[![Version](https://img.shields.io/badge/Version-0.1.0-brightgreen?style=for-the-badge&logo=semver&logoColor=white)](https://github.com/Rachit-Tiwari-7/SHAREDOTS/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/Rachit-Tiwari-7/SHAREDOTS/ci.yml?branch=main&label=CI&style=for-the-badge&logo=github-actions&logoColor=white)](https://github.com/Rachit-Tiwari-7/SHAREDOTS/actions)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Rust](https://img.shields.io/badge/Rust-stable-CE422B?style=for-the-badge&logo=rust&logoColor=white)](https://www.rust-lang.org/)
[![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://www.python.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![pnpm](https://img.shields.io/badge/pnpm-workspace-F69220?style=for-the-badge&logo=pnpm&logoColor=white)](https://pnpm.io/)
[![SQLite](https://img.shields.io/badge/SQLite-embedded-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://sqlite.org/)
[![Wasmtime](https://img.shields.io/badge/Wasmtime-WASI-6935D3?style=for-the-badge&logo=webassembly&logoColor=white)](https://wasmtime.dev/)
[![Tailscale](https://img.shields.io/badge/Tailscale-mesh-243C4F?style=for-the-badge&logo=tailscale&logoColor=white)](https://tailscale.com/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=for-the-badge&logo=github&logoColor=white)](CONTRIBUTING.md)
[![Stars](https://img.shields.io/github/stars/Rachit-Tiwari-7/SHAREDOTS?style=for-the-badge&logo=github&color=yellow)](https://github.com/Rachit-Tiwari-7/SHAREDOTS/stargazers)

</div>

---

## 📋 Table of Contents

| Section | Description |
|---------|-------------|
| [🧠 Multi-Agent Orchestration](#-multi-agent-orchestration-engine) | How the distributed execution pipeline works end-to-end |
| [✨ Core Subsystems](#-core-subsystems) | Coordinator, Scheduler, Daemon, ArtifactStore deep-dives |
| [🏛️ System Architecture](#%EF%B8%8F-system-architecture) | Architecture diagram, execution flowchart, state machine |
| [⚡ Tech Stack](#-tech-stack) | Full table of every technology and its role |
| [📁 Monorepo Structure](#-monorepo-structure) | Complete directory map |
| [🚀 Quick Start](#-quick-start) | Prerequisites, install steps, run commands |
| [🔧 Configuration](#-configuration) | All environment variables for Coordinator and Daemon |
| [🛠️ Usage](#%EF%B8%8F-usage) | CLI reference, TypeScript SDK, Python `@remote` decorator, REST API |
| [🧪 Examples & Workloads](#-examples--workloads) | 8 runnable example workloads |
| [🧬 Testing](#-testing) | Test commands and status table |
| [📊 Benchmarks](#-benchmarks) | Honest E2E benchmark results |
| [🗺️ Roadmap](#%EF%B8%8F-roadmap) | Completed milestones and future plans |
| [🏛️ Governance & Policies](#%EF%B8%8F-governance--policies) | CONTRIBUTING, SECURITY, PRIVACY, LICENSE links |

---

## 🧠 Multi-Agent Orchestration Engine

> Sharedots turns any collection of machines into an **authenticated, resource-aware compute mesh**. Connect machines into a *Room*, submit Python/NumPy, WASM, or containerised workloads via SDK or CLI, and the network automatically partitions, schedules, executes, and aggregates results — with HMAC-SHA256 authentication, chunked artifact transfer, process-tree sandboxing, and heartbeat-driven fault recovery built in from the ground up.

```mermaid
flowchart TD
    DEV(["Developer / Researcher"])

    subgraph CLIENTS["Client Layer"]
        SDK["TypeScript SDK\n(sharedots npm)"]
        PYSDK["Python SDK\n(@client.remote decorator)"]
        CLI["CLI\n(sharedots)"]
        TUI["Terminal UI\n(sharedots tui · Ink v5 · Tailscale)"]
    end

    subgraph COORD["Coordinator  ·  Node.js  ·  :4000"]
        RM["Room Manager\nrooms · secrets · membership"]
        WR["Worker Registry\ncapabilities · heartbeats · health"]
        SCH["Resource Scheduler\nfilter · score · reservation ledger"]
        JM["Job & Task Manager\npartition · retry · recovery · .npy aggregation"]
        AS["Artifact Store\nchunked HTTP · Range resume · SHA-256 · TTL eviction"]
        DB[("SQLite\nbetter-sqlite3\npersistent state")]
    end

    subgraph DASH["Dashboard  ·  Next.js  ·  :3000"]
        UI["React + Tailwind + Recharts\nLive Observability Console"]
    end

    subgraph WORKERS["Rust Worker Daemons  (N machines)"]
        HW["Hardware Discovery\nsysinfo · nvidia-smi · Python probe"]
        GUARD["Resource Guard\nCPU · RAM · GPU contribution limits"]
        CACHE["Artifact Cache\nSHA-256 · LRU · --cache-max-mb"]
        subgraph ENG["Pluggable Executors"]
            PY["Python / NumPy ✅"]
            WA["WASM / Wasmtime ✅"]
            CT["OCI Container ✅"]
            GP["GPU 🔜"]
            ML["ML / PyTorch / JAX 🔜"]
        end
    end

    DEV --> CLIENTS
    SDK -->|"HTTP REST + Binary\nMessagePack WS\n(HMAC-SHA256)"| COORD
    PYSDK --> SDK
    CLI --> SDK
    TUI -->|"Tailscale LocalAPI\nP2P peer latency"| WORKERS
    TUI --> SDK

    RM & WR & JM & AS <--> DB
    SCH --> JM

    COORD -->|"Binary MsgPack WS\nControl Plane ≤ 256 KB"| WORKERS
    COORD -->|"Chunked HTTP\nArtifact Data Plane"| CACHE

    UI -->|"REST polling"| COORD

    HW --> GUARD --> ENG
    CACHE --> ENG
```

---

## ✨ Core Subsystems

### Room & Authentication

Each compute room is provisioned with a **cryptographically random HMAC-SHA256 secret**. All SDK and worker interactions are signed with this secret. An optional global `SHAREDOTS_API_KEY` adds a second authentication layer for internet-exposed Coordinators.

### Resource Scheduler

The `ResourceScheduler` (pure TypeScript, fully unit-tested, zero side-effects) implements:

| Step | Action |
|------|--------|
| **1. Eligibility Filter** | Runtime match (Python/WASM/Container), GPU requirement check, minimum free CPU/RAM fit |
| **2. Scoring** | Free CPU weight + free RAM weight + GPU availability; warm-cache bonus for high-completion workers |
| **3. Reservation Ledger** | Atomically reserves CPU/RAM/GPU slots preventing over-commitment across concurrent dispatches |
| **4. Release** | Reservations released on task completion, task error, or worker heartbeat eviction |

### Artifact Store & Data Plane

| Feature | Detail |
|---------|--------|
| **Upload** | `POST /artifacts` — chunked, `Content-Range` support, `X-SHA256` integrity header |
| **Download** | `GET /artifacts/:id` — `Range` request support (resumable) |
| **Deduplication** | Artifacts stored by SHA-256 hash path — identical content = zero extra disk |
| **Eviction** | Configurable TTL auto-eviction + LRU worker-side cache prevents redundant re-downloads |

### Rust Worker Daemon

The daemon is a **standalone safe Rust binary** (`tokio` async runtime) that:

1. Discovers real hardware via `sysinfo` — CPU cores, RAM, GPU via `nvidia-smi` / ROCm / Metal probes.
2. Pins the Python interpreter + NumPy version at startup; sends pinned identity in capabilities.
3. Maintains 5 s `PING`/`PONG` heartbeats with exponential backoff + jitter reconnect.
4. Verifies every task spec HMAC-signature before execution begins.
5. Launches each task in an isolated subprocess with scrubbed environment + process-tree watchdog.
6. Maintains a content-addressed SHA-256 LRU disk cache with configurable max size.

### Execution Engines

| Engine | Status | Description |
|--------|--------|-------------|
| `engines/python` | ✅ Active | Python subprocess with `RLIMIT_AS` / RSS watchdog; `cloudpickle` function serialisation |
| `engines/wasm` | ✅ Active | Wasmtime WASI — fuel metering, `StoreLimits`, epoch preemption, isolated `/input`+`/output` |
| `engines/container` | ✅ Active | Probes Docker/Podman + NVIDIA Container Toolkit; runs OCI images |
| `engines/gpu` | 🔜 Stub | Explicit `NOT_IMPLEMENTED` — interface defined for future CUDA kernels |
| `engines/ml/pytorch` | 🔜 Stub | Distributed PyTorch adapter interface |
| `engines/ml/tensorflow` | 🔜 Stub | TensorFlow adapter interface |
| `engines/ml/jax` | 🔜 Stub | JAX / data/model/pipeline parallel interfaces |

---

## 🏛️ System Architecture

### End-to-End Execution Flow

```mermaid
flowchart TD
    A(["room.submit(jobSpec)\nor @client.remote(fn)(args)"]) --> B["SDK serialises + signs\nHMAC-SHA256 auth header"]
    B --> C["POST /rooms/:id/jobs\nCoordinator REST API"]
    C --> D{"Valid auth?"}
    D -->|No| E["401 Unauthorized"]
    D -->|Yes| F["Job created in SQLite\nstatus: queued"]
    F --> G["Scheduler: partition tasks\nrow-block strategy"]
    G --> H{"Available workers\nmatch requirements?"}
    H -->|No workers yet| I["Job waits in queue"]
    H -->|Match found| J["Score + rank workers\nfree CPU · free RAM · GPU"]
    J --> K["Reserve resources\nin ledger"]
    K --> L["TASK_ASSIGN via\nMsgPack WS ≤ 256 KB"]
    L --> M["Worker pulls input artifact\nSHA-256 verified"]
    M --> N["Executor launches\nisolated subprocess"]
    N --> O{"Task completes?"}
    O -->|Yes| P["Upload output artifact\nchunked HTTP + SHA-256"]
    O -->|Error + retryable| Q["Re-queue\nattempt < maxAttempts"]
    Q --> H
    O -->|Fatal error| R["Job: failed\nSiblings cancelled"]
    P --> S{"All tasks done?"}
    S -->|No| T["Await remaining\nheartbeat watchdog active"]
    T --> U{"Heartbeat\ntimeout 15 s?"}
    U -->|Timeout| V["Evict worker\nRequeue its tasks"]
    V --> H
    U -->|OK| T
    S -->|Yes| W["Aggregate .npy row-blocks\npure TypeScript"]
    W --> X["Job: completed\nResult artifact stored"]
    X --> Y(["job.result() resolves\nSharedotsFuture.result()"])
```

### Worker Lifecycle State Diagram

```mermaid
stateDiagram-v2
    [*] --> Connecting: daemon start / room join

    Connecting --> Registering: WS handshake established
    Connecting --> Connecting: backoff + jitter reconnect

    Registering --> Online: WORKER_REGISTERED ack
    Registering --> Connecting: auth failure / timeout

    Online --> Busy: TASK_ASSIGN received\nresources reserved
    Online --> Offline: WS disconnect / SIGTERM
    Online --> Online: 5 s heartbeat PING/PONG

    Busy --> Online: task complete\noutput artifact uploaded\nreservation released
    Busy --> Online: task error (retryable)\nreservation released
    Busy --> Offline: WS disconnect during task\nCoordinator re-queues task

    Offline --> Connecting: auto-reconnect\nexponential backoff + jitter
    Offline --> [*]: worker leave command
```

### ASCII Topology

```text
┌───────────────────────────────────────────────────────────────────────┐
│                        SHAREDOTS CLUSTER                              │
│                                                                       │
│  ┌──────────────────┐   HTTP REST + MsgPack  ┌─────────────────────┐ │
│  │  SDK / CLI / TUI │ ──────────────────────▶│    COORDINATOR      │ │
│  │  Python @remote  │ ◀──────────────────────│  :4000  Node.js     │ │
│  └──────────────────┘                        │                     │ │
│                                              │  Scheduler  JobMgr  │ │
│  ┌──────────────────┐   REST polling         │  ArtStore   SQLite  │ │
│  │ Next.js Dashboard│ ──────────────────────▶│                     │ │
│  │      :3000       │                        └──────────┬──────────┘ │
│  └──────────────────┘                                   │            │
│                                    Binary MsgPack WS Control Plane   │
│                                    Chunked HTTP Artifact Data Plane   │
│                                                   │                  │
│          ┌────────────────────────┬───────────────┘                  │
│          ▼                        ▼                        ▼         │
│  ┌──────────────┐      ┌──────────────────┐      ┌──────────────┐   │
│  │ RUST DAEMON  │      │  RUST DAEMON     │      │  DAEMON ...  │   │
│  │  Machine 1   │      │   Machine 2      │      │  Machine N   │   │
│  │ ───────────  │      │ ───────────      │      │              │   │
│  │ sysinfo HW   │      │ sysinfo HW       │      │  Any OS with │   │
│  │ SHA-256 cache│      │ SHA-256 cache    │      │  Rust stable │   │
│  │ Python exec  │      │ Python exec      │      │              │   │
│  │ WASM/Wasmtime│      │ WASM/Wasmtime    │      │              │   │
│  │ OCI containers│     │ OCI containers   │      │              │   │
│  └──────────────┘      └──────────────────┘      └──────────────┘   │
└───────────────────────────────────────────────────────────────────────┘
```

---

## ⚡ Tech Stack

### Core Infrastructure

| Layer / Category | Technology | Version | Role | Rationale |
|---|---|---|---|---|
| **Control Protocol** | <img src="https://img.shields.io/badge/-Zod-3E67B1?logo=zod&logoColor=white&style=flat-square" height="18"/> TypeScript + Zod | 5.7 / 3.x | Schema validation & JSON Schema codegen | Single source of truth for all message types |
| **Wire Format** | <img src="https://img.shields.io/badge/-MessagePack-000000?style=flat-square" height="18"/> msgpackr | 1.x | Binary control-plane frames ≤ 256 KB | ~30% smaller than JSON; deterministic field order |
| **Auth** | <img src="https://img.shields.io/badge/-HMAC--SHA256-DC2626?logo=letsencrypt&logoColor=white&style=flat-square" height="18"/> HMAC-SHA256 | built-in | Message signing & API key auth | Zero external auth dependency |
| **Coordinator** | <img src="https://img.shields.io/badge/-Node.js-339933?logo=nodedotjs&logoColor=white&style=flat-square" height="18"/> Node.js + TypeScript | 20+ / 5.7 | Stateful orchestration plane | Excellent async I/O; native WS support |
| **WebSocket** | <img src="https://img.shields.io/badge/-ws-000000?style=flat-square" height="18"/> ws | 8.x | Control-plane channel | Minimal overhead; well-tested |
| **Persistence** | <img src="https://img.shields.io/badge/-SQLite-003B57?logo=sqlite&logoColor=white&style=flat-square" height="18"/> SQLite (better-sqlite3) | 12.x | Job/task/worker/artifact state | Zero-dependency embedded DB; ACID; survives restarts |
| **Logging** | <img src="https://img.shields.io/badge/-Pino-green?style=flat-square" height="18"/> Pino | 9.x | Coordinator structured JSON logs | Fastest Node.js JSON logger |

### Worker Daemon

| Layer / Category | Technology | Version | Role | Rationale |
|---|---|---|---|---|
| **Runtime** | <img src="https://img.shields.io/badge/-Rust-CE422B?logo=rust&logoColor=white&style=flat-square" height="18"/> Rust + Tokio | stable | Daemon runtime | Memory safe; near-zero overhead; true parallelism |
| **WS Client** | <img src="https://img.shields.io/badge/-tokio--tungstenite-CE422B?logo=rust&logoColor=white&style=flat-square" height="18"/> tokio-tungstenite | 0.x | Daemon WS connection | Async, non-blocking |
| **MsgPack (Rust)** | <img src="https://img.shields.io/badge/-rmp--serde-CE422B?logo=rust&logoColor=white&style=flat-square" height="18"/> rmp-serde | 1.x | Daemon protocol decode | Compatible with TypeScript `msgpackr` golden fixtures |
| **Hardware Discovery** | <img src="https://img.shields.io/badge/-sysinfo-CE422B?logo=rust&logoColor=white&style=flat-square" height="18"/> sysinfo | 0.x | CPU/RAM/GPU capabilities | Cross-platform; no native bindings |
| **WASM Runtime** | <img src="https://img.shields.io/badge/-Wasmtime-6935D3?logo=webassembly&logoColor=white&style=flat-square" height="18"/> Wasmtime | latest | WASI sandbox execution | Fuel metering + epoch preemption |
| **HTTP Client** | <img src="https://img.shields.io/badge/-reqwest-CE422B?logo=rust&logoColor=white&style=flat-square" height="18"/> reqwest | 0.x | Artifact download/upload | Async; chunked transfer |

### SDK & Developer Experience

| Layer / Category | Technology | Version | Role | Rationale |
|---|---|---|---|---|
| **Python Serialisation** | <img src="https://img.shields.io/badge/-cloudpickle-3776AB?logo=python&logoColor=white&style=flat-square" height="18"/> cloudpickle | 3.x | Remote function serialisation | Serialises closures & lambdas that `pickle` cannot |
| **Python Compute** | <img src="https://img.shields.io/badge/-NumPy-013243?logo=numpy&logoColor=white&style=flat-square" height="18"/> NumPy | 1.24+ | Numerical compute engine | De-facto standard; `.npy` format for aggregation |
| **TypeScript SDK** | <img src="https://img.shields.io/badge/-sharedots-F69220?logo=npm&logoColor=white&style=flat-square" height="18"/> sharedots npm | 0.1.0 | Developer API | Room/Job/Artifact abstraction |
| **CLI** | <img src="https://img.shields.io/badge/-@sharedots/cli-F69220?logo=npm&logoColor=white&style=flat-square" height="18"/> @sharedots/cli | 0.1.0 | Operator tooling | `room`, `worker`, `job`, `bench` commands |
| **Dashboard** | <img src="https://img.shields.io/badge/-Next.js-black?logo=nextdotjs&logoColor=white&style=flat-square" height="18"/> Next.js + Recharts | 14.x | Observability console | Live polling of Coordinator REST APIs |
| **Terminal UI** | <img src="https://img.shields.io/badge/-Ink_v5-61DAFB?logo=react&logoColor=black&style=flat-square" height="18"/> Ink v5 + React 18 | 5.x / 18.x | Interactive terminal dashboard | Full keyboard nav; Tailscale integration |
| **Build** | <img src="https://img.shields.io/badge/-pnpm-F69220?logo=pnpm&logoColor=white&style=flat-square" height="18"/> pnpm workspaces + Cargo | 10+ | Monorepo | Shared cache; workspace hoisting |
| **CI** | <img src="https://img.shields.io/badge/-GitHub_Actions-2088FF?logo=github-actions&logoColor=white&style=flat-square" height="18"/> GitHub Actions | — | Test, build, release matrix | 3-job pipeline: TS+Python → Rust → E2E |

---

## 📁 Monorepo Structure

```
SHAREDOTS/
├── apps/
│   ├── coordinator/        # Node.js Coordinator server (ws · better-sqlite3 · pino · zod)
│   ├── dashboard/          # Next.js 14 observability dashboard (Recharts · Tailwind)
│   └── tui/                # Ink v5 terminal UI (Tailscale · daemon tuner · job studio)
│
├── crates/
│   └── sharedots-daemon/   # Rust worker daemon binary (tokio · wasmtime · sysinfo · reqwest)
│
├── engines/
│   ├── python/             # Python/NumPy executor ✅
│   ├── wasm/               # Wasmtime WASI executor ✅
│   ├── container/          # OCI container executor ✅
│   ├── gpu/                # GPU execution stub 🔜
│   └── ml/                 # ML engine stubs (pytorch / tensorflow / jax) 🔜
│
├── packages/
│   ├── protocol/           # Zod schemas · MsgPack codecs · HMAC · 22 JSON Schemas · golden fixtures
│   ├── sdk/                # TypeScript SDK (sharedots npm)
│   ├── cli/                # sharedots CLI (room · worker · job · bench · tui)
│   └── sdk-python/         # Python SDK (@client.remote · .map() · SharedotsFuture)
│
├── examples/
│   ├── hello-compute/      # Minimal Python task via job.json
│   ├── matrix-multiplication/  # 2048×2048 float32 matmul
│   ├── parallel-processing/    # Sharded batch + SIGKILL recovery
│   ├── remote-decorator/   # @client.remote + .map() demo
│   ├── wasm-compute/       # WASI sandbox + fuel metering
│   ├── pytorch-training/   # GPU training job spec (requires GPU)
│   ├── tensorflow-training/ # TF training spec
│   └── video-rendering/    # Frame batch rendering
│
├── scripts/
│   ├── bench/              # Matrix benchmark runner + JSON results
│   │   └── results/        # Real benchmark JSON outputs
│   ├── e2e.sh              # 8-step E2E acceptance suite
│   └── simulate_cluster.py # Cluster simulation helper
│
├── docs/
│   ├── ARCHITECTURE.md
│   └── GETTING_STARTED.md
│
├── Cargo.toml              # Rust workspace (resolver = "2")
├── package.json            # pnpm workspace root
├── pnpm-workspace.yaml
└── vitest.config.ts
```

---

## 🚀 Quick Start

### Prerequisites

| Tool | Min Version | Purpose |
|------|-------------|---------|
| <img src="https://img.shields.io/badge/-Node.js-339933?logo=nodedotjs&logoColor=white&style=flat-square" height="18"/> Node.js | 20.0.0 | Coordinator, Dashboard, CLI, TUI |
| <img src="https://img.shields.io/badge/-pnpm-F69220?logo=pnpm&logoColor=white&style=flat-square" height="18"/> pnpm | 10.x | Monorepo package manager |
| <img src="https://img.shields.io/badge/-Rust-CE422B?logo=rust&logoColor=white&style=flat-square" height="18"/> Rust | stable | Worker Daemon binary |
| <img src="https://img.shields.io/badge/-Python-3776AB?logo=python&logoColor=white&style=flat-square" height="18"/> Python | 3.11+ | Python executor engine |
| <img src="https://img.shields.io/badge/-NumPy-013243?logo=numpy&logoColor=white&style=flat-square" height="18"/> numpy | 1.24+ | NumPy compute engine |
| <img src="https://img.shields.io/badge/-cloudpickle-3776AB?logo=python&logoColor=white&style=flat-square" height="18"/> cloudpickle | 3.0+ | Python SDK function serialisation |

> Docker or Podman is optional — only required for OCI container workloads.

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/Rachit-Tiwari-7/SHAREDOTS.git
cd SHAREDOTS

# 2. Install all workspace dependencies
pnpm install

# 3. Build all TypeScript packages
pnpm -r build

# 4. Install Python dependencies
pip install numpy cloudpickle

# 5. Build the Rust worker daemon
cargo build --release --manifest-path Cargo.toml

# 6. Link the CLI globally (optional but recommended)
cd packages/cli && npm link && cd ../..
```

### Running Locally

```bash
# Terminal 1 — Start the Coordinator (http://localhost:4000)
pnpm coordinator:start

# Terminal 2 — Create a compute room
sharedots room create --coordinator http://localhost:4000
# → Prints: ROOM_ID and ROOM_SECRET

# Terminal 3 — Join and start a worker
sharedots worker join <ROOM_ID> --token <ROOM_SECRET>
sharedots worker start --cpu-limit 50 --memory-limit 4096

# Terminal 4 — Open the interactive Terminal UI
sharedots tui --coordinator http://localhost:4000

# Terminal 5 — Open the web dashboard (optional)
pnpm dashboard:dev
# → Visit http://localhost:3000
```

---

## 🔧 Configuration

### Coordinator Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | `4000` | HTTP + WS listen port |
| `HOST` | No | `0.0.0.0` | Bind address |
| `SHAREDOTS_DATA_DIR` | No | `.sharedots/coordinator` | SQLite DB and artifact storage root |
| `SHAREDOTS_BENCH_DIR` | No | `scripts/bench/results` | Benchmark results directory |
| `SHAREDOTS_HEARTBEAT_TIMEOUT_MS` | No | `15000` | Worker eviction timeout |
| `SHAREDOTS_ARTIFACT_TTL_MS` | No | `86400000` (24 h) | Artifact auto-eviction TTL |
| `SHAREDOTS_API_KEY` | No | *(none)* | Optional global API key for HTTP endpoints |
| `SHAREDOTS_TLS_CERT` | No | *(none)* | Path to TLS certificate (recommended for production) |
| `SHAREDOTS_TLS_KEY` | No | *(none)* | Path to TLS private key |

### Worker Daemon Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `SHAREDOTS_COORDINATOR` | Yes* | `http://localhost:4000` | Coordinator base URL |
| `SHAREDOTS_ROOM_ID` | Yes | *(none)* | Room ID to join |
| `SHAREDOTS_TOKEN` | Yes | *(none)* | Room authentication secret |
| `SHAREDOTS_STATE_DIR` | No | `.sharedots/state` | Persistent worker ID storage |
| `SHAREDOTS_WORK_DIR` | No | `.sharedots/work` | Ephemeral task workspace & artifact cache |
| `SHAREDOTS_CPU_LIMIT` | No | *(all cores)* | Max percentage of CPU cores to contribute (1–100) |
| `SHAREDOTS_MEMORY_LIMIT` | No | *(all RAM)* | Max RAM contribution in MiB |
| `SHAREDOTS_CACHE_MAX_MB` | No | `2048` | LRU artifact cache size in MiB |
| `SHAREDOTS_GPU` | No | `false` | Opt-in to GPU resource contribution |
| `SHAREDOTS_HEARTBEAT_SEC` | No | `5` | Heartbeat interval in seconds |
| `SHAREDOTS_WORKER_ID` | No | *(auto-generated)* | Override stable worker identity |
| `SHAREDOTS_DAEMON_BIN` | No | *(auto-detected)* | Explicit path to daemon binary |

---

## 🛠️ Usage

### CLI Reference

```bash
# Room management
sharedots room create [--name NAME] [--coordinator URL]

# Worker lifecycle
sharedots worker join <ROOM_ID> --token <SECRET> [--coordinator URL]
sharedots worker start [--cpu-limit N] [--memory-limit MB] [--gpu] [--foreground]
sharedots worker status
sharedots worker stop
sharedots worker leave
sharedots worker logs [--lines N]

# Job submission
sharedots job submit <job.json> [--coordinator URL] [--room ROOM_ID] [--token SECRET]

# Benchmarking
sharedots bench [--size N] [--partitions P] [--coordinator URL] [--room ROOM_ID] [--token SECRET]

# Terminal UI
sharedots tui [--coordinator URL]
```

### TypeScript SDK

```typescript
import { Sharedots } from "sharedots";

const client = new Sharedots({ coordinator: "http://localhost:4000", token: "room-secret" });
const room = await client.connect("room-abc-123");

// Submit a partitioned job
const job = await room.submit({
  name: "matrix-multiply",
  runtime: "python",
  strategy: "row_partition",
  spec: { matrixSize: 1024, partitions: 4 },
});

job.on("progress", ({ percent, completedTasks, totalTasks }) => {
  console.log(`${percent}% — ${completedTasks}/${totalTasks} tasks`);
});

const result = await job.result();
```

### Python SDK — `@remote` Decorator

```python
import numpy as np
import sharedots as sd

client = sd.Client(coordinator="http://localhost:4000", room_id="room-abc-123", token="secret")

# 1. Single remote call → returns SharedotsFuture
@client.remote(cpu=4, memory="2GB", gpu=False)
def matrix_multiply(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    return np.dot(a, b)

result = matrix_multiply(np.eye(512), np.eye(512)).result(timeout=60)

# 2. Sharded batch execution via .map()
@client.remote(cpu=2, memory="1GB")
def evaluate(trial_id, params):
    return {"trial": trial_id, "score": sum(params)}

results = evaluate.map([(i, [i * 0.1]) for i in range(100)])  # auto-sharded

# 3. Gather multiple futures
futures = [matrix_multiply(A_i, B) for A_i in row_slices]
all_results = sd.gather(futures)

# 4. Local debugging — no network, runs in-process
local = matrix_multiply.local(np.eye(10), np.eye(10))
```

### REST API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `POST` | `/rooms` | API Key (opt) | Create a new compute room |
| `GET` | `/rooms/:id` | HMAC token | Room info and worker list |
| `POST` | `/rooms/:id/jobs` | HMAC token | Submit a job |
| `GET` | `/rooms/:id/jobs/:jobId` | HMAC token | Poll job status and result |
| `POST` | `/artifacts` | HMAC token | Upload artifact (chunked, Range-resumable) |
| `GET` | `/artifacts/:id` | HMAC token | Download artifact (supports `Range`) |
| `GET` | `/health` | None | Coordinator liveness probe |

---

## 🧪 Examples & Workloads

| Example | Description | Path |
|---------|-------------|------|
| `hello-compute` | Minimal Python task submission via job.json | [`examples/hello-compute/`](examples/hello-compute/) |
| `matrix-multiplication` | 2048×2048 float32 matmul with row-partition strategy | [`examples/matrix-multiplication/`](examples/matrix-multiplication/) |
| `parallel-processing` | Sharded batch tasks + SIGKILL worker-loss recovery | [`examples/parallel-processing/`](examples/parallel-processing/) |
| `remote-decorator` | Python `@client.remote` + `.map()` demo | [`examples/remote-decorator/`](examples/remote-decorator/) |
| `wasm-compute` | WASI sandbox demo with fuel metering | [`examples/wasm-compute/`](examples/wasm-compute/) |
| `pytorch-training` | PyTorch distributed training job spec (GPU required) | [`examples/pytorch-training/`](examples/pytorch-training/) |
| `tensorflow-training` | TensorFlow training job spec | [`examples/tensorflow-training/`](examples/tensorflow-training/) |
| `video-rendering` | Frame batch rendering across cluster nodes | [`examples/video-rendering/`](examples/video-rendering/) |

---

## 🧬 Testing

```bash
# TypeScript + TUI tests (vitest)
pnpm test

# Python SDK tests
python -m pytest

# Rust daemon unit tests
cargo test --manifest-path Cargo.toml

# Run everything in one shot
pnpm run test:all

# Full 8-step E2E acceptance suite
# (spawns 2 Rust workers · 2048×2048 matmul · SIGKILL recovery)
bash ./scripts/e2e.sh
```

| Suite | Files | Tests | Status |
|-------|-------|-------|--------|
| TypeScript (vitest) | 21 | 89 | ✅ All pass |
| Python (pytest) | 5 | 24 | ✅ All pass |
| Rust (cargo test) | — | 6 | ✅ All pass |
| E2E (`e2e.sh`) | — | 8 steps | ✅ All pass |

---

## 📊 Benchmarks

> **Important:** These are honest end-to-end measurements — including artifact upload/download, SHA-256 verification, subprocess spawn, and row-block aggregation on a **single physical host** running multiple daemon processes. Multi-machine clusters amortise transfer cost on larger workloads.

**2048 × 2048 float32 Matrix Multiplication — 2 workers, 4 partitions**

| Metric | Value |
|--------|-------|
| Workers | 2 |
| Partitions | 4 |
| Single-machine NumPy baseline | 62.6 ms |
| Distributed wall-clock | 1,591 ms |
| Coordinator job duration | 875 ms |
| Transfer overhead | 1,815 ms |
| Result accuracy (`np.allclose`) | ✅ Verified |
| Max absolute error | 1.07 × 10⁻⁴ |
| Mean absolute error | 1.46 × 10⁻⁶ |

---

## 🗺️ Roadmap

| Milestone | Scope | Status |
|-----------|-------|--------|
| **M0** | Monorepo, CI pipeline, protocol, 14 docs | ✅ Complete |
| **M1** | Coordinator, Zod protocol schemas, HMAC auth, SQLite persistence | ✅ Complete |
| **M2** | Rust daemon, hardware discovery, heartbeats, exponential backoff reconnect | ✅ Complete |
| **M3** | TypeScript SDK, resource-aware scheduler, Python executor, log streaming | ✅ Complete |
| **M4** | Chunked ArtifactStore, .npy aggregation, SIGKILL recovery, 2048×2048 matmul E2E | ✅ Complete |
| **M5** | Real benchmarks, Next.js dashboard, full 8-step E2E acceptance suite | ✅ Complete |
| **M6** | WASM/Wasmtime executor (fuel metering), OCI container executor | ✅ Complete |
| **M7** | Ink v5 TUI, Tailscale mesh, daemon tuner, job studio, task DAG visualiser | ✅ Complete |
| **M8** | Python `@remote` decorator SDK, `.map()`, `SharedotsFuture`, `sd.gather()` | ✅ Complete |
| **M9** | GPU execution (CUDA / ROCm / Metal) | 🔜 Planned |
| **M10** | Distributed ML adapters (PyTorch / TensorFlow / JAX) — data, model, pipeline parallel | 🔜 Planned |
| **M11** | Prometheus metrics, OpenTelemetry tracing | 🔜 Planned |
| **M12** | Multi-coordinator federation / global mesh | 🔜 Planned |

---

## 🏛️ Governance & Policies

| Document | Purpose | GitHub Surface |
|----------|---------|----------------|
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Branching model, dev setup, commit conventions, PR workflow, code review expectations | Shown in PR/Issue creation prompts & Community profile |
| [`SECURITY.md`](SECURITY.md) | Supported versions, private vulnerability disclosure, response timeline, security architecture | Shown in GitHub **Security** tab → Security policy |
| [`PRIVACY.md`](PRIVACY.md) | Per-component data inventory, what is NOT collected, operator guidance, compliance notes | Linked in community and security pages |
| [`LICENSE`](LICENSE) | Apache License 2.0 — full text, `2026 Sharedots Contributors` | Shown in GitHub sidebar |

---

<div align="center">

**Built with ❤️ by [Rachit Tiwari](https://github.com/Rachit-Tiwari-7) and Sharedots Contributors**

[⭐ Star this repo](https://github.com/Rachit-Tiwari-7/SHAREDOTS) · [🐛 Report a bug](https://github.com/Rachit-Tiwari-7/SHAREDOTS/issues) · [💡 Request a feature](https://github.com/Rachit-Tiwari-7/SHAREDOTS/discussions) · [📖 Read the docs](docs/GETTING_STARTED.md)

</div>
