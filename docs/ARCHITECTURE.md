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

1. **Protocol (`packages/protocol`)**: Single source of truth for Zod schemas, JSON schemas, MessagePack codecs (`msgpackr` with `useRecords: false`), and HMAC-SHA256 request/manifest signing shared across TypeScript and Rust.
2. **Coordinator (`apps/coordinator`)**: Stateful orchestration server (`ws`, `better-sqlite3`, `pino`). Manages rooms, dynamic work-stealing micro-chunking scheduler, heartbeat/lease watchdog eviction, SHA-256 content-addressed artifact transfers, and `/api/daemon-logs`.
3. **Worker Daemon (`crates/sharedots-daemon` & fallback `packages/cli/src/node-worker.ts`)**: Independent compute agent enforcing `--cpu-limit`, `--memory-limit`, `--cache-max-mb` LRU cache, process-tree cleanup, and isolated execution across Wasmtime WASI, Python/NumPy, and Docker/Podman containers.
4. **Terminal UI (`apps/tui`)**: Ink v5 keyboard-driven console with 5 views (`1: Onboarding`, `2: Daemon`, `3: Fleet`, `4: Jobs`, `5: Logs`), streaming logs persisted cleanly to `~/.sharedots/tui-stream.jsonl` and relayed to Coordinator.
5. **Web Control Plane (`apps/web-frontend`)**: Next.js + Tailwind + Recharts dashboard on `:3000`:
   - Live CPU, RAM, Integrated/Dedicated GPU, Wi-Fi throughput, Disk I/O, and OS Process/Service inspection
   - Unified `>_ Logs` terminal (merging Coordinator, local `worker.log`, and `tui-stream.jsonl`)
   - High-signal **Notifications**, **Resource Quota**, **Job Shards**, **Benchmarks**, **Interactive 3D Mesh**, **Account Security & Sessions**, and **Settings**
6. **Auth & Account Backend (`apps/web-backend`)**: Express + MongoDB backend on `:8000` providing registration with email OTP verification, JWT access/refresh cookies, TOTP 2FA with single-use backup codes, session management, and saved compute rooms.
7. **SDK & CLI (`packages/sdk`, `packages/cli`)**: Programmatic TypeScript SDK (`import { Sharedots } from "sharedots"`) and `sharedots` CLI for `up`, `join`, `tui`, `worker`, `run`, `job`, and `bench`.
