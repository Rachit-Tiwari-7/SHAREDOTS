<div align="center">

# ⚡ Sharedots

### Universal Distributed Compute Network

*Pool idle CPU, RAM & GPU across your machines into an authenticated compute mesh — run Python, WASM, and containerized workloads from a single SDK and CLI.*

---

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache--2.0-blue.svg?style=flat-square)](LICENSE)
[![Version](https://img.shields.io/badge/version-0.1.0-brightgreen?style=flat-square)](https://github.com/Rachit-Tiwari-7/SHAREDOTS/releases)
[![CI](https://img.shields.io/github/actions/workflow/status/Rachit-Tiwari-7/SHAREDOTS/ci.yml?branch=main&label=CI&style=flat-square&logo=github-actions&logoColor=white)](https://github.com/Rachit-Tiwari-7/SHAREDOTS/actions)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org/)
[![Rust](https://img.shields.io/badge/Rust-stable-CE422B?style=flat-square&logo=rust&logoColor=white)](https://www.rust-lang.org/)
[![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?style=flat-square&logo=python&logoColor=white)](https://www.python.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![pnpm](https://img.shields.io/badge/pnpm-workspace-F69220?style=flat-square&logo=pnpm&logoColor=white)](https://pnpm.io/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen?style=flat-square)](CONTRIBUTING.md)
[![Stars](https://img.shields.io/github/stars/Rachit-Tiwari-7/SHAREDOTS?style=flat-square&logo=github)](https://github.com/Rachit-Tiwari-7/SHAREDOTS/stargazers)
[![Issues](https://img.shields.io/github/issues/Rachit-Tiwari-7/SHAREDOTS?style=flat-square&logo=github)](https://github.com/Rachit-Tiwari-7/SHAREDOTS/issues)

</div>

---

## 📋 Table of Contents

1. [Overview](#1-overview)
2. [Architecture](#2-architecture)
   - 2.1 [System Architecture Diagram](#21-system-architecture-diagram)
   - 2.2 [End-to-End Execution Flowchart](#22-end-to-end-execution-flowchart)
   - 2.3 [Worker Lifecycle State Diagram](#23-worker-lifecycle-state-diagram)
   - 2.4 [ASCII Topology Snapshot](#24-ascii-topology-snapshot)
3. [How It Works](#3-how-it-works)
   - 3.1 [Protocol Layer](#31-protocol-layer)
   - 3.2 [Coordinator Internals](#32-coordinator-internals)
   - 3.3 [Rust Worker Daemon](#33-rust-worker-daemon)
   - 3.4 [Artifact Store & Data Plane](#34-artifact-store--data-plane)
   - 3.5 [Resource Scheduler](#35-resource-scheduler)
   - 3.6 [Execution Engines](#36-execution-engines)
   - 3.7 [SDK & CLI](#37-sdk--cli)
   - 3.8 [Terminal UI (TUI)](#38-terminal-ui-tui)
4. [Tech Stack](#4-tech-stack)
5. [Quick Start](#5-quick-start)
   - 5.1 [Prerequisites](#51-prerequisites)
   - 5.2 [Installation](#52-installation)
   - 5.3 [Running Locally](#53-running-locally)
6. [Configuration & Environment Variables](#6-configuration--environment-variables)
7. [Usage](#7-usage)
   - 7.1 [CLI Reference](#71-cli-reference)
   - 7.2 [TypeScript SDK](#72-typescript-sdk)
   - 7.3 [Python SDK — `@remote` Decorator](#73-python-sdk--remote-decorator)
   - 7.4 [REST API Endpoints](#74-rest-api-endpoints)
8. [Examples & Workloads](#8-examples--workloads)
9. [Monorepo Structure](#9-monorepo-structure)
10. [Testing](#10-testing)
11. [Benchmarks](#11-benchmarks)
12. [Roadmap](#12-roadmap)
13. [Repository Governance & Policies](#13-repository-governance--policies)
14. [Contributing](#14-contributing)
15. [License](#15-license)

---

## 1. Overview

**Sharedots** solves a universal problem for developers and researchers: *idle hardware*. Most teams have laptops, workstations, lab machines, and cloud VMs sitting mostly idle while compute jobs queue up on a single machine or on expensive managed clusters.

Sharedots turns any collection of machines into an **authenticated, resource-aware compute mesh**. Connect your machines into a *Room*, submit Python/NumPy, WASM, or containerised workloads via a single SDK or CLI, and the network automatically partitions, schedules, executes, and aggregates results — with HMAC-SHA256 authentication, chunked artifact transfer with SHA-256 verification, process-tree sandboxing, and heartbeat-driven fault recovery built in.

**Who is it for?**
- 🔬 **Researchers** running parameter sweeps, Monte Carlo simulations, or matrix workloads across lab machines.
- 🛠️ **Developers** building distributed systems who need a lightweight, self-hosted alternative to managed compute platforms.
- 🏗️ **Platform engineers** wanting a composable, open-source foundation for internal distributed compute infrastructure.

---

## 2. Architecture

### 2.1 System Architecture Diagram

```mermaid
flowchart TB
    subgraph Clients["Client Layer"]
        SDK["TypeScript SDK\n(sharedots npm)"]
        PySdk["Python SDK\n(@client.remote)"]
        CLI["CLI\n(sharedots)"]
        TUI["Terminal UI\n(sharedots tui / Ink v5)"]
    end

    subgraph Coordinator["Coordinator  ·  Node.js  ·  :4000"]
        RoomMgr["Room Manager\n(rooms · secrets · membership)"]
        WorkerReg["Worker Registry\n(capabilities · heartbeats · health)"]
        Scheduler["Resource Scheduler\n(filter · score · reservation ledger)"]
        JobMgr["Job & Task Manager\n(partition · retry · recovery · aggregate)"]
        ArtStore["Artifact Store\n(chunked HTTP · Range resume · SHA-256 · TTL)"]
        SQLite[("SQLite\n(better-sqlite3)")]
        Logger["Pino Logger"]
    end

    subgraph Dashboard["Dashboard  ·  Next.js  ·  :3000"]
        UI["React + Tailwind + Recharts\nLive Observability Console"]
    end

    subgraph Workers["Rust Worker Daemons  (N machines)"]
        HW["Hardware Discovery\n(sysinfo · nvidia-smi · Python probe)"]
        Guard["Resource Guard\n(CPU / RAM / GPU limits)"]
        Cache["Artifact Cache\n(SHA-256 · LRU · --cache-max-mb)"]
        subgraph Engines["Pluggable Executors"]
            PyEng["Python / NumPy ✅"]
            WASM["WASM / Wasmtime ✅"]
            Container["OCI Container ✅"]
            GPU["GPU (stub)"]
            ML["ML / PyTorch / JAX (stub)"]
        end
    end

    SDK -->|"HTTP REST + Binary\nMessagePack WS\n(HMAC-SHA256)"| Coordinator
    PySdk --> SDK
    CLI --> SDK
    TUI -->|"Tailscale LocalAPI +\nP2P peer latency"| Workers
    TUI --> SDK

    RoomMgr <--> SQLite
    WorkerReg <--> SQLite
    JobMgr <--> SQLite
    ArtStore -->|"disk"| SQLite
    Scheduler --> JobMgr

    Coordinator -->|"Binary MessagePack WS\nControl Plane ≤ 256 KB"| Workers
    Coordinator -->|"Chunked HTTP\nArtifact Data Plane"| Cache

    UI -->|"REST polling"| Coordinator

    HW --> Guard
    Guard --> Engines
    Cache --> Engines
```

### 2.2 End-to-End Execution Flowchart

```mermaid
flowchart TD
    A["Developer calls\nroom.submit(jobSpec)\nor @client.remote(fn)(args)"] --> B["SDK serialises spec\n+ signs HMAC-SHA256 auth header"]
    B --> C["POST /rooms/:id/jobs\nCoordinator REST API"]
    C --> D{"Valid auth?"}
    D -->|No| E["401 Unauthorized\n→ Client error"]
    D -->|Yes| F["Job created in SQLite\nstatus: queued"]
    F --> G["Scheduler: partition tasks\nrow-block strategy"]
    G --> H{"Available workers\nmatch resource requirements?"}
    H -->|No workers| I["Job waits in queue\nuntil worker joins"]
    H -->|Workers available| J["Scheduler scores + ranks workers\n(free CPU · free RAM · GPU match)"]
    J --> K["Reserve resources\nin ledger"]
    K --> L["Send TASK_ASSIGN via\nMessagePack WS ≤ 256 KB"]
    L --> M["Worker pulls input artifact\nfrom Artifact Store\nSHA-256 verified"]
    M --> N["Executor launches\nisolated subprocess\n(Python / WASM / Container)"]
    N --> O{"Task completes\nsuccessfully?"}
    O -->|Yes| P["Worker uploads output artifact\nchunked HTTP + SHA-256"]
    O -->|Error + retryable| Q["Task re-queued\nretryAttempt < maxAttempts"]
    Q --> H
    O -->|Fatal error| R["Job status: failed\nSiblings cancelled"]
    P --> S{"All tasks\ncomplete?"}
    S -->|No| T["Await remaining tasks\nheartbeat watchdog active"]
    T --> U{"Worker heartbeat\ntimeout 15 s?"}
    U -->|Timeout| V["Evict worker\nRequeue its tasks"]
    V --> H
    U -->|Heartbeat OK| T
    S -->|Yes| W["Coordinator aggregates\n.npy row-blocks → result matrix"]
    W --> X["Job status: completed\nResult artifact stored"]
    X --> Y["SDK: job.result() resolves\nor SharedotsFuture.result()"]
```

### 2.3 Worker Lifecycle State Diagram

```mermaid
stateDiagram-v2
    [*] --> Connecting: daemon start / room join

    Connecting --> Registering: WS handshake established
    Connecting --> Connecting: backoff + jitter reconnect

    Registering --> Online: WORKER_REGISTERED ack
    Registering --> Connecting: auth failure / timeout

    Online --> Busy: TASK_ASSIGN received\nresources reserved
    Online --> Offline: WS disconnect / SIGTERM

    Busy --> Online: task complete\noutput artifact uploaded\nreservation released
    Busy --> Online: task error (retryable)\nreservation released
    Busy --> Offline: WS disconnect during task\n→ Coordinator re-queues task

    Offline --> Connecting: auto-reconnect with\nexponential backoff + jitter
    Offline --> [*]: worker leave command

    Online --> Online: 5 s heartbeat PING/PONG
```

### 2.4 ASCII Topology Snapshot

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                        SHAREDOTS CLUSTER                                │
│                                                                         │
│  ┌──────────────────┐     HTTP REST     ┌────────────────────────────┐  │
│  │  Developer / SDK │ ─────────────────▶│       COORDINATOR          │  │
│  │  Python @remote  │ ◀─────────────────│  :4000  Node.js + SQLite   │  │
│  │  CLI / TUI       │   JSON / MsgPack  │                            │  │
│  └──────────────────┘                  │  ┌──────────┐ ┌─────────┐  │  │
│                                        │  │ Scheduler│ │ JobMgr  │  │  │
│  ┌──────────────────┐                  │  └──────────┘ └─────────┘  │  │
│  │  Next.js         │   REST polling   │  ┌──────────┐ ┌─────────┐  │  │
│  │  Dashboard :3000 │ ─────────────────▶│  ArtStore  │ │ SQLite  │  │  │
│  └──────────────────┘                  │  └──────────┘ └─────────┘  │  │
│                                        └──────────┬─────────────────┘  │
│                                                   │                     │
│                               Binary MsgPack WS Control Plane           │
│                               Chunked HTTP Artifact Data Plane           │
│                                                   │                     │
│          ┌────────────────────────────────────────┼──────────────────┐  │
│          │                                        │                  │  │
│          ▼                                        ▼                  ▼  │
│  ┌──────────────────┐              ┌──────────────────┐  ┌─────────────┐│
│  │  WORKER DAEMON   │              │  WORKER DAEMON   │  │  WORKER...  ││
│  │  Rust / tokio    │              │  Rust / tokio    │  │             ││
│  │  ───────────     │              │  ───────────     │  │             ││
│  │  sysinfo HW      │              │  sysinfo HW      │  │  Machine N  ││
│  │  SHA-256 cache   │              │  SHA-256 cache   │  │             ││
│  │  Python executor │              │  Python executor │  │             ││
│  │  WASM/Wasmtime   │              │  WASM/Wasmtime   │  │             ││
│  │  OCI containers  │              │  OCI containers  │  │             ││
│  └──────────────────┘              └──────────────────┘  └─────────────┘│
└─────────────────────────────────────────────────────────────────────────┘
```

> **How data moves through the system:**
> 1. The SDK uploads serialised input artifacts over HTTP (chunked, Range-resumable, SHA-256 verified).
> 2. The Coordinator persists job/task state to SQLite, then dispatches `TASK_ASSIGN` MessagePack messages via WebSocket.
> 3. Workers pull input artifacts into their local LRU content-addressed cache, spawn isolated subprocesses, and upload output chunks back.
> 4. The Coordinator aggregates `.npy` row-blocks in pure TypeScript and stores the final result artifact.
> 5. The SDK polls/subscribes until `job.result()` resolves.

---

## 3. How It Works

### 3.1 Protocol Layer

[`packages/protocol`](packages/protocol/) is the **single source of truth** for all inter-component communication:

- **Zod schemas** define every message type (22 JSON Schemas generated from them).
- **MessagePack codecs** (`msgpackr`, `useRecords: false`) serialise control-plane frames with a hard 256 KB cap.
- **HMAC-SHA256** signs job manifests and authenticates worker registrations. The coordinator optionally requires a global `SHAREDOTS_API_KEY` for all HTTP endpoints.
- **Golden binary fixtures** are cross-verified between TypeScript and Rust test suites to guarantee wire-format compatibility.

### 3.2 Coordinator Internals

The Coordinator ([`apps/coordinator`](apps/coordinator/)) is a **stateful orchestration plane** built on Node.js with no embedded workload logic:

| Subsystem | Responsibility |
|---|---|
| **Room Manager** | Creates rooms with HMAC secrets; validates membership |
| **Worker Registry** | Tracks online workers, capabilities, 5 s heartbeat health |
| **Resource Scheduler** | Filters eligible workers, scores by free CPU/RAM/GPU, maintains a reservation ledger to prevent double-booking |
| **Job & Task Manager** | Partitions jobs into tasks (row-block strategy), dispatches via WS, retries up to `maxAttempts`, cancels siblings on fatal errors, aggregates `.npy` results |
| **Artifact Store** | Accepts chunked uploads, supports `Range` resume, SHA-256 integrity check, TTL-based automatic eviction |
| **SQLite Store** | `better-sqlite3` persistent state — rooms, workers, jobs, tasks, artifacts — survives coordinator restarts |

**Heartbeat watchdog**: Every 15 s (configurable), the coordinator scans for workers that have not sent a heartbeat. Stale workers are evicted and their in-flight tasks re-queued automatically.

### 3.3 Rust Worker Daemon

The daemon ([`crates/sharedots-daemon`](crates/sharedots-daemon/)) is a **standalone safe Rust binary** (`tokio` async runtime):

1. **Hardware discovery** via `sysinfo`: CPU cores, total/available RAM, logical topology.
2. **GPU probing**: `nvidia-smi` for CUDA, ROCm detection, Metal probe on macOS.
3. **Python/NumPy pinning**: subprocess probe locks the exact interpreter and NumPy version at startup; pinned identity is sent in capabilities so the Coordinator can match task requirements.
4. **WS control plane**: connects to Coordinator, registers capabilities, maintains 5 s `PING`/`PONG` heartbeats, exponential backoff + jitter reconnect on disconnect.
5. **Resource guard**: enforces `--cpu-limit` (percentage of cores) and `--memory-limit` (MiB cap). Live host available memory is checked every assignment.
6. **Artifact cache**: content-addressed SHA-256 disk cache with configurable LRU eviction (`--cache-max-mb`).
7. **Signed manifest verification**: every task spec is HMAC-verified before execution begins.
8. **Process supervision**: each task runs in an isolated subprocess with scrubbed environment. A process-tree watchdog enforces timeouts via `SIGKILL` and cleans up all child processes on cancellation.

### 3.4 Artifact Store & Data Plane

The HTTP artifact data plane is intentionally **separate** from the WS control plane:

- Uploads: `POST /artifacts` with `Content-Range` support and `X-SHA256` header.
- Downloads: `GET /artifacts/:id` with `Range` request support (Range-resumable).
- Each artifact is stored on disk with a path derived from its `sha256` hash — deduplication is free.
- TTL eviction runs periodically; LRU worker-side cache prevents redundant re-downloads.

### 3.5 Resource Scheduler

The `ResourceScheduler` class (pure TypeScript, zero side-effects, fully unit-tested) implements:

1. **Eligibility filter** — runtime match (Python/WASM/Container), GPU requirement check, minimum CPU/RAM fit.
2. **Scoring** — free CPU weight + free RAM weight + GPU availability; workers with more tasks completed get a small bonus (warm-cache heuristic).
3. **Reservation ledger** — atomically reserves CPU/RAM/GPU slots so concurrent task dispatches do not over-commit a single worker.
4. **Release** — reservations are released on task completion, task error, or worker eviction.

### 3.6 Execution Engines

| Engine | Status | Description |
|---|---|---|
| `engines/python` | ✅ Implemented | Launches Python subprocess with `RLIMIT_AS` / RSS watchdog; executes `cloudpickle`-serialised functions |
| `engines/wasm` | ✅ Implemented | Wasmtime WASI — fuel metering, `StoreLimits`, epoch preemption, `/input` RO + `/output` RW isolation |
| `engines/container` | ✅ Implemented | Probes Docker/Podman daemon + NVIDIA Container Toolkit; runs OCI images |
| `engines/gpu` | 🔜 Stub | Explicit `NOT_IMPLEMENTED` — interface defined for future CUDA kernels |
| `engines/ml/pytorch` | 🔜 Stub | Distributed PyTorch adapter interface |
| `engines/ml/tensorflow` | 🔜 Stub | TensorFlow adapter interface |
| `engines/ml/jax` | 🔜 Stub | JAX / data-parallel / model-parallel / pipeline-parallel interfaces |

### 3.7 SDK & CLI

The TypeScript SDK ([`packages/sdk`](packages/sdk/)) exposes:
- `Sharedots` — top-level client, manages coordinator connections and auth.
- `Room` — `submit()`, `getJob()`, `uploadArtifact()`, `downloadArtifact()`, progress/log event emitters.
- `JobHandle` — awaitable result, progress events, `cancel()`.

The Python SDK ([`packages/sdk-python`](packages/sdk-python/)) adds:
- `@client.remote(cpu, memory, gpu)` — decorator that makes any Python function execute remotely.
- `.map(inputs)` — shards a list of inputs across all available workers in a single job.
- `.local(*args)` — runs locally for debugging without touching the network.
- `SharedotsFuture` and `sd.gather([futures])`.

### 3.8 Terminal UI (TUI)

`apps/tui` is a full Ink v5 + React 18 terminal dashboard launched via `sharedots tui`:

- **Cluster Fleet Board** — live worker list with CPU/RAM/GPU utilisation bars.
- **Job Studio** — interactive job presets (NumPy matmul, Monte Carlo, WASM, Python), task DAG visualiser.
- **Daemon Tuner** — real-time CPU/RAM contribution dials without restarting the daemon.
- **Log Streamer** — multi-channel colourised log viewer.
- **Tailscale Integration** — LocalAPI probe, WireGuard P2P peer latency diagnostics, terminal QR code room-pairing.

---

## 4. Tech Stack

| Layer / Category | Technology / Tool | Role in System | Key Rationale / Notes |
|---|---|---|---|
| **Control Protocol** | TypeScript + Zod | Schema validation & codegen | Single source of truth for all message types |
| **Wire Format** | MessagePack (`msgpackr`) | Binary control-plane frames | ~30% smaller than JSON; deterministic field order |
| **Auth** | HMAC-SHA256 | Message signing & API key auth | Zero external auth dependency |
| **Coordinator Runtime** | Node.js 20+ + TypeScript 5.7 | Stateful orchestration | Excellent async I/O; native WS support |
| **WebSocket Server** | `ws` | Control-plane channel | Minimal overhead; well-tested |
| **Persistence** | SQLite (`better-sqlite3`) | Job/task/worker/artifact state | Zero-dependency embedded DB; ACID; survives restarts |
| **Logging** | Pino | Coordinator structured logs | Fastest Node.js JSON logger |
| **Worker Runtime** | Rust stable + Tokio | Worker daemon | Memory safe; near-zero overhead; true parallelism |
| **WS Client (Rust)** | `tokio-tungstenite` | Daemon WS connection | Async, non-blocking |
| **MsgPack (Rust)** | `rmp-serde` | Daemon protocol decode | Compatible with TypeScript `msgpackr` golden fixtures |
| **Hardware Discovery** | `sysinfo` | CPU/RAM/GPU capabilities | Cross-platform; no native bindings |
| **WASM Runtime** | Wasmtime | WASI sandbox execution | Fuel metering + epoch preemption |
| **HTTP Client (Rust)** | `reqwest` | Artifact download/upload | Async; supports chunked transfer |
| **Python Serialisation** | `cloudpickle` | Remote function serialisation | Serialises closures & lambdas that `pickle` cannot |
| **Python NumPy** | `numpy` | Numerical compute engine | De-facto standard; `.npy` format for aggregation |
| **TypeScript SDK** | `sharedots` npm package | Developer API | Room/Job/Artifact abstraction |
| **CLI** | `@sharedots/cli` | Operator tooling | `room`, `worker`, `job`, `bench` commands |
| **Dashboard** | Next.js 14 + React 18 + Tailwind + Recharts | Observability console | Live polling of Coordinator REST APIs |
| **Terminal UI** | Ink v5 + React 18 | Interactive terminal dashboard | Full keyboard navigation; Tailscale integration |
| **Build** | pnpm workspaces + Cargo workspace | Monorepo | Shared cache; workspace dependency hoisting |
| **CI** | GitHub Actions | Test, build, release matrix | 3-job pipeline: TS+Python → Rust → E2E |
| **Containerisation** | Docker / Podman | OCI executor + deployment | Coordinator & Dashboard each have `Dockerfile` |

---

## 5. Quick Start

### 5.1 Prerequisites

| Tool | Version | Purpose |
|---|---|---|
| Node.js | ≥ 20.0.0 | Coordinator, Dashboard, CLI, TUI |
| pnpm | ≥ 10.x | Monorepo package manager |
| Rust toolchain | stable | Worker Daemon binary |
| Python | ≥ 3.11 | Python executor engine |
| numpy | ≥ 1.24 | NumPy compute engine |
| cloudpickle | ≥ 3.0 | Python SDK serialisation |

> **Note:** Docker or Podman is optional — only needed if you want to run OCI container workloads.

### 5.2 Installation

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

# 6. (Optional) Link the CLI globally
cd packages/cli && npm link && cd ../..
```

### 5.3 Running Locally

```bash
# Terminal 1 — Start the Coordinator (listens on http://localhost:4000)
pnpm coordinator:start

# Terminal 2 — Create a compute room
sharedots room create --coordinator http://localhost:4000
# → Prints ROOM_ID and ROOM_SECRET

# Terminal 3 — Join and start a worker (uses the ROOM_ID and ROOM_SECRET above)
sharedots worker join <ROOM_ID> --token <ROOM_SECRET> --coordinator http://localhost:4000
sharedots worker start --cpu-limit 50 --memory-limit 4096

# Terminal 4 — Open the interactive Terminal UI
sharedots tui --coordinator http://localhost:4000

# Terminal 5 — Open the web dashboard (optional)
pnpm dashboard:dev
# → Visit http://localhost:3000
```

---

## 6. Configuration & Environment Variables

### Coordinator

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `4000` | Coordinator HTTP + WS listen port |
| `HOST` | No | `0.0.0.0` | Coordinator bind address |
| `SHAREDOTS_DATA_DIR` | No | `.sharedots/coordinator` | SQLite DB and artifact storage root |
| `SHAREDOTS_BENCH_DIR` | No | `scripts/bench/results` | Benchmark results directory |
| `SHAREDOTS_HEARTBEAT_TIMEOUT_MS` | No | `15000` | Worker heartbeat eviction timeout |
| `SHAREDOTS_ARTIFACT_TTL_MS` | No | `86400000` (24 h) | Artifact auto-eviction TTL |
| `SHAREDOTS_API_KEY` | No | *(none)* | Optional global API key for HTTP endpoints |
| `SHAREDOTS_TLS_CERT` | No | *(none)* | Path to TLS certificate file |
| `SHAREDOTS_TLS_KEY` | No | *(none)* | Path to TLS private key file |

### Worker Daemon

| Variable | Required | Default | Description |
|---|---|---|---|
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

## 7. Usage

### 7.1 CLI Reference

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

### 7.2 TypeScript SDK

```typescript
import { Sharedots } from "sharedots";

const client = new Sharedots({
  coordinator: "http://localhost:4000",
  token: "room-secret",
});

const room = await client.connect("room-abc-123");

// Submit a job spec
const job = await room.submit({
  name: "matrix-multiply",
  runtime: "python",
  strategy: "row_partition",
  spec: { matrixSize: 1024, partitions: 4 },
});

// Listen to progress events
job.on("progress", ({ percent, completedTasks, totalTasks }) => {
  console.log(`${percent}% — ${completedTasks}/${totalTasks} tasks`);
});

// Await final result
const result = await job.result();
console.log("Result artifact:", result);

// Upload/download artifacts
const artifact = await room.uploadArtifact(buffer, "input.bin");
const data = await room.downloadArtifact(artifact.artifactId);
```

### 7.3 Python SDK — `@remote` Decorator

```python
import numpy as np
import sharedots as sd

client = sd.Client(
    coordinator="http://localhost:4000",
    room_id="room-abc-123",
    token="room-secret"
)

# 1. Single remote call → returns SharedotsFuture
@client.remote(cpu=4, memory="2GB", gpu=False)
def matrix_multiply(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    return np.dot(a, b)

future = matrix_multiply(np.eye(512), np.eye(512))
result = future.result(timeout=60)

# 2. Sharded batch execution via .map()
@client.remote(cpu=2, memory="1GB")
def evaluate(trial_id, params):
    return {"trial": trial_id, "score": sum(params)}

trials = [(i, [i * 0.1, i * 0.2]) for i in range(100)]
results = evaluate.map(trials)   # automatically sharded across all workers

# 3. Gather multiple futures
futures = [matrix_multiply(A_i, B) for A_i in row_slices]
all_results = sd.gather(futures)

# 4. Local debugging (no network)
local = matrix_multiply.local(np.eye(10), np.eye(10))
```

### 7.4 REST API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/rooms` | API Key (optional) | Create a new compute room |
| `GET` | `/rooms/:id` | HMAC token | Get room info and worker list |
| `POST` | `/rooms/:id/jobs` | HMAC token | Submit a job |
| `GET` | `/rooms/:id/jobs/:jobId` | HMAC token | Poll job status and result |
| `POST` | `/artifacts` | HMAC token | Upload artifact (chunked, Range-resumable) |
| `GET` | `/artifacts/:id` | HMAC token | Download artifact (supports `Range`) |
| `GET` | `/health` | None | Coordinator liveness probe |
| `GET` | `/metrics` | API Key (optional) | Prometheus-compatible metrics [TBD] |

---

## 8. Examples & Workloads

| Example | Description | Path |
|---|---|---|
| `hello-compute` | Minimal Python task submission via job.json | [`examples/hello-compute/`](examples/hello-compute/) |
| `matrix-multiplication` | 2048×2048 float32 matmul with row-partition strategy | [`examples/matrix-multiplication/`](examples/matrix-multiplication/) |
| `parallel-processing` | Sharded batch tasks + SIGKILL worker-loss recovery test | [`examples/parallel-processing/`](examples/parallel-processing/) |
| `remote-decorator` | Python `@client.remote` + `.map()` demo | [`examples/remote-decorator/`](examples/remote-decorator/) |
| `wasm-compute` | WASI sandbox demo with fuel metering | [`examples/wasm-compute/`](examples/wasm-compute/) |
| `pytorch-training` | PyTorch distributed training job spec (requires GPU) | [`examples/pytorch-training/`](examples/pytorch-training/) |
| `video-rendering` | Frame batch rendering across cluster nodes | [`examples/video-rendering/`](examples/video-rendering/) |

---

## 9. Monorepo Structure

```
SHAREDOTS/
├── apps/
│   ├── coordinator/        # Node.js Coordinator server
│   ├── dashboard/          # Next.js observability dashboard
│   └── tui/                # Ink v5 terminal UI
├── crates/
│   └── sharedots-daemon/   # Rust worker daemon binary
├── engines/
│   ├── python/             # Python/NumPy executor (active)
│   ├── wasm/               # Wasmtime WASI executor (active)
│   ├── container/          # OCI container executor (active)
│   ├── gpu/                # GPU stub
│   └── ml/                 # ML engine stubs (pytorch / tensorflow / jax)
├── packages/
│   ├── protocol/           # Zod schemas, MsgPack codecs, HMAC, golden fixtures
│   ├── sdk/                # TypeScript SDK (sharedots npm)
│   ├── cli/                # sharedots CLI
│   └── sdk-python/         # Python SDK (@client.remote)
├── examples/               # Runnable workload examples
├── scripts/
│   ├── bench/              # Matrix benchmark runner + JSON results
│   └── e2e.sh              # 8-step end-to-end acceptance suite
├── docs/
│   ├── ARCHITECTURE.md
│   └── GETTING_STARTED.md
├── Cargo.toml              # Rust workspace
├── Cargo.lock
├── package.json            # pnpm workspace root
├── pnpm-workspace.yaml
└── vitest.config.ts
```

---

## 10. Testing

```bash
# Run all TypeScript + TUI tests (vitest)
pnpm test

# Run Python SDK tests
python -m pytest

# Run Rust daemon unit tests
cargo test --manifest-path Cargo.toml

# Run all tests in one command
pnpm run test:all

# Run the full 8-step end-to-end acceptance suite
#   (spawns 2 Rust workers, runs 2048×2048 matmul, tests SIGKILL recovery)
bash ./scripts/e2e.sh
```

**Current test status:** 21 TypeScript test files · **89 tests passed** · 24 Python tests passed · 6 Rust unit tests passed.

| Suite | Files | Tests | Status |
|---|---|---|---|
| TypeScript (vitest) | 21 | 89 | ✅ All pass |
| Python (pytest) | 5 | 24 | ✅ All pass |
| Rust (cargo test) | — | 6 | ✅ All pass |
| E2E (`e2e.sh`) | — | 8 steps | ✅ All pass |

---

## 11. Benchmarks

> **Important:** These are honest measurements from real end-to-end runs — including artifact upload/download, SHA-256 verification, subprocess spawn, and row-block aggregation. Benchmark numbers are **not** synthetic.

**2048 × 2048 float32 Matrix Multiplication — 2 workers, 4 partitions**

| Metric | Value |
|---|---|
| Workers | 2 |
| Partitions | 4 |
| Single-machine NumPy (baseline) | 62.6 ms |
| Distributed wall-clock | 1,591 ms |
| Coordinator job duration | 875 ms |
| Artifact transfer overhead | 1,815 ms |
| Result accuracy (`np.allclose`) | ✅ Verified |
| Max absolute error | 1.07 × 10⁻⁴ |

> **Note:** On a single physical host running multiple daemon processes, shared-CPU contention and disk I/O make small/medium matrices slower than in-process NumPy. Multi-machine clusters amortise transfer cost on larger workloads and higher partition counts. GPU execution (when implemented) will fundamentally change the compute-to-transfer ratio.

---

## 12. Roadmap

| Milestone | Description | Status |
|---|---|---|
| **M0** | Monorepo, CI, protocol, 14 docs | ✅ Complete |
| **M1** | Coordinator, protocol schemas, HMAC auth, SQLite | ✅ Complete |
| **M2** | Rust daemon, hardware discovery, heartbeats, reconnect | ✅ Complete |
| **M3** | SDK, resource-aware scheduler, Python executor, log streaming | ✅ Complete |
| **M4** | Chunked ArtifactStore, .npy aggregation, SIGKILL recovery, 2048×2048 matmul | ✅ Complete |
| **M5** | Benchmarks, Next.js dashboard, full E2E suite | ✅ Complete |
| **M6** | WASM/Wasmtime executor, OCI container executor | ✅ Complete |
| **M7** | Ink v5 TUI, Tailscale mesh, daemon tuner, job studio | ✅ Complete |
| **M8** | Python `@remote` decorator SDK, `.map()`, `SharedotsFuture` | ✅ Complete |
| **M9** | GPU execution (CUDA / ROCm / Metal) | 🔜 Planned |
| **M10** | Distributed ML adapters (PyTorch / TensorFlow / JAX) — data, model, pipeline parallel | 🔜 Planned |
| **M11** | Prometheus metrics, OpenTelemetry tracing | 🔜 Planned |
| **M12** | Multi-coordinator federation / global mesh | 🔜 Planned |

---

## 13. Repository Governance & Policies

| Document | Purpose | GitHub Surface |
|---|---|---|
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Branching model, dev setup, commit conventions, PR workflow | Shown in PR/Issue creation prompts & Community profile |
| [`SECURITY.md`](SECURITY.md) | Vulnerability reporting, supported versions, disclosure process | Shown in GitHub Security tab |
| [`PRIVACY.md`](PRIVACY.md) | Data collection, retention, user rights, compliance notes | Linked in security/community pages |
| [`LICENSE`](LICENSE) | Apache-2.0 full license text | Shown in GitHub sidebar |

---

## 14. Contributing

We welcome contributions of all kinds — bug fixes, new execution engines, documentation improvements, and feature proposals.

Please read [`CONTRIBUTING.md`](CONTRIBUTING.md) for the complete guide covering:
- Branching model and Git conventions
- Local development environment setup
- Coding standards and commit message format
- Pull request process and review expectations
- Issue reporting templates

---

## 15. License

Sharedots is released under the **Apache License, Version 2.0**.

See [`LICENSE`](LICENSE) for the full license text.

```
Copyright 2026 Sharedots Contributors

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this software except in compliance with the License.
```
