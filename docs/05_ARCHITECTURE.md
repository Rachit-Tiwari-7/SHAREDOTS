# Sharedots Architecture

## End-to-End Platform Overview

```mermaid
flowchart LR
    subgraph CLIENTS["Operator & Developer Interfaces"]
        UI["Web Control Plane<br/>apps/web-frontend (:3000)"]
        TUI["Ink Terminal UI<br/>apps/tui (Tabs 1-5)"]
        CLI["CLI & SDKs<br/>packages/cli · packages/sdk · Python"]
    end

    subgraph AUTH_PLANE["Account & Room Persistence (:8000)"]
        BE["Express Auth Server<br/>apps/web-backend"]
        MONGO[("MongoDB Atlas<br/>users · sessions · rooms")]
        BE --> MONGO
    end

    subgraph COORD_PLANE["Mesh Control & Data Plane (:4000)"]
        COORD["Coordinator Server<br/>apps/coordinator"]
        SQLITE[("SQLite (WAL)<br/>rooms · workers · jobs · artifacts")]
        COORD --> SQLITE
    end

    subgraph WORKER_PLANE["Distributed Worker Nodes"]
        DAEMON["sharedots-daemon (Rust)<br/>or node-worker (TS)"]
        EXEC["Wasmtime WASI · Python/NumPy · OCI"]
        DAEMON --> EXEC
    end

    UI -->|"/api/v1/* (JWT + 2FA)"| BE
    UI -->|"/api/coordinator/* (HMAC)"| COORD
    TUI & CLI -->|"REST + HMAC-SHA256"| COORD
    TUI -->|"Spawns / Tails Logs"| DAEMON
    COORD <-->|"Binary MsgPack WS (<= 256 KB)<br/>+ Chunked HTTP Artifacts (SHA-256)"| DAEMON
```

---

## Core Packages & Responsibilities

1. **Protocol (`packages/protocol`)**: Single source of truth for Zod schemas, generated JSON Schemas, MessagePack codecs (`msgpackr` with `useRecords: false`), shared route constants, and HMAC-SHA256 request/manifest signing shared across TypeScript and Rust.
2. **Presets (`packages/presets`)**: Shared built-in workload scripts (`monte_carlo.py`, `workload.py`, `matrix_block.py`), declarative job specs, dashboard bridge builders, and cross-platform daemon/home path resolvers used by CLI, TUI, and runners.
3. **Coordinator (`apps/coordinator`)**: Stateful orchestration server (`ws`, `better-sqlite3`, `pino`). Manages rooms, dynamic work-stealing micro-chunking scheduler, heartbeat/lease watchdog eviction, SHA-256 content-addressed artifact transfers, and `/api/daemon-logs`.
4. **Worker Daemon (`crates/sharedots-daemon` & fallback `packages/cli/src/node-worker.ts`)**: Independent compute agent enforcing `--cpu-limit`, `--memory-limit`, `--cache-max-mb` LRU cache, process-tree cleanup, and isolated execution across Wasmtime WASI, Python/NumPy, and Docker/Podman containers.
5. **Terminal UI (`apps/tui`)**: Ink v5 keyboard-driven console with 5 views (`1: Onboarding`, `2: Daemon`, `3: Fleet`, `4: Jobs`, `5: Logs`), streaming logs persisted cleanly to `~/.sharedots/tui-stream.jsonl` and relayed to Coordinator.
6. **Web Control Plane (`apps/web-frontend`)**: Next.js 14 + Tailwind + GSAP/Lenis + Recharts on `:3000`:
   - Landing page (`/`), light-themed `#download` installer section serving staged **Standard Remote-Dots** & **RemoteDots AI** binaries (`public/downloads/` + `compiled_apps/`), `/how-it-works` interactive showcase, and `/animated-explainer` GSAP ScrollTrigger walkthrough
   - Hydration-safe 3-way session model (`resolveAuthPresentation` in `src/lib/demo-profile.ts`) cleanly isolating real authenticated users, **Judge Bypass** (`Judge`), and unauthenticated **Guest Demo** views
   - Live CPU, RAM, Integrated/Dedicated GPU, Wi-Fi throughput, Disk I/O, and OS Process/Service inspection
   - Unified `>_ Logs` terminal (merging Coordinator, local `worker.log`, and `tui-stream.jsonl`)
   - High-signal **Notifications**, **Resource Quota**, **Job Shards**, **Benchmarks**, **Interactive 3D Mesh**, **Account Security & Sessions**, and **Settings**
7. **Auth & Account Backend (`apps/web-backend`)**: Express + MongoDB backend on `:8000` providing registration with email OTP verification, JWT access/refresh cookies, TOTP 2FA with single-use backup codes, session management, newsletter subscriptions, and saved compute rooms.
8. **SDK & CLI (`packages/sdk`, `packages/cli`)**: Programmatic TypeScript SDK (`import { Sharedots } from "sharedots"`) and `sharedots` CLI for `up`, `join`, `tui`, `worker`, `run`, `job`, and `bench`.
9. **Execution Engines (`engines/*`)**: Pluggable runtime adapters (`python` and `wasm` implemented; `container`, `gpu`, `ml/pytorch`, `ml/tensorflow` structured adapters).
