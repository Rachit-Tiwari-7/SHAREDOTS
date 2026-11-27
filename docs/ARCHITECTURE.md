# Sharedots Architecture

## High-Level Flow
```text
Developer App / CLI
        │
        ▼
  Sharedots SDK (packages/sdk)
        │  HTTP REST + Binary MessagePack WS (HMAC-SHA256)
        ▼
   Coordinator (apps/coordinator)
   ├── Room Manager        (rooms, secrets, membership)
   ├── Worker Registry     (capabilities, heartbeats, health)
   ├── Resource Scheduler  (filtering, scoring, reservation ledger)
   ├── Job & Task Manager  (partitioning, retries, recovery, aggregation)
   ├── Artifact Store      (chunked HTTP, Range resume, SHA-256)
   └── SQLite Store        (better-sqlite3 persistent state)
        │
        ├── Binary MessagePack WS Control Plane (<= 256 KB frames)
        └── Chunked HTTP Artifact Data Plane (reqwest)
        │
        ▼
Rust Worker Daemons (crates/sharedots-daemon)
   ├── Hardware Discovery  (sysinfo, nvidia-smi, Python/NumPy probe)
   ├── Local Resource Guard (CPU/RAM/GPU contribution limits)
   ├── Artifact Cache      (content-addressed SHA-256 disk cache)
   └── Pluggable Executors (Python/NumPy active; Container/WASM/GPU stubs)
```

## Separation of Responsibilities
1. **Protocol (`packages/protocol`)**: Single source of truth for Zod schemas, generated JSON Schemas, MessagePack codecs (`msgpackr` with `useRecords: false`), HMAC signing helpers, and golden binary fixtures verified across TypeScript and Rust.
2. **Coordinator (`apps/coordinator`)**: Stateful orchestration plane built on Node.js (`ws`, `better-sqlite3`, `pino`, `zod`). Engine-agnostic: dispatches generic task descriptors without embedding workload-specific runtime logic.
3. **Worker Daemon (`crates/sharedots-daemon`)**: Independent safe Rust binary (`tokio`, `tokio-tungstenite`, `rmp-serde`, `sysinfo`, `reqwest`, `wasmtime`, `clap`). Discovers real hardware, enforces resource caps, verifies signed manifests, pulls/caches artifacts over HTTP, and supervises isolated subprocess execution.
4. **SDK & CLI (`packages/sdk`, `packages/cli`)**: Ergonomic TypeScript SDK (`sharedots`) and CLI (`sharedots room/worker/job/bench`) hiding transport, authentication, artifact uploads, and worker daemon lifecycle management.
5. **Execution Engines (`engines/*`)**: Pluggable runtime adapters (`python` implemented; `container`, `wasm`, `gpu`, `ml/pytorch`, `ml/tensorflow` clean `NOT_IMPLEMENTED` interfaces).
6. **Web Frontend (`apps/web-frontend`) & Web Backend (`apps/web-backend`)**: Next.js 14 landing portal, auth/MFA UI, and live Cluster Control Plane wired to Coordinator REST APIs via `/api/coordinator/*` and auth services via `/api/v1/*`.
