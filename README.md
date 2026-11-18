# Sharedots — Universal Distributed Compute Network

Sharedots pools available CPU, memory, and GPU resources across connected computers into authenticated compute rooms, enabling developers to run partitioned Python/NumPy and future containerized/WASM/ML workloads from a single SDK and CLI.

## Architecture
- **`packages/protocol`** (`@sharedots/protocol`): Zod schemas, generated JSON Schemas, binary MessagePack (`msgpackr` `useRecords: false`) codecs with 256 KB control-plane cap, HMAC-SHA256 auth/manifest signing, and cross-language golden fixtures.
- **`packages/sdk`** (`sharedots`): Generic TypeScript SDK (`Sharedots`, `Room`, `JobHandle`, chunked artifact upload/download, progress/log events).
- **`packages/cli`** (`@sharedots/cli`): `sharedots` CLI (`room create`, `worker join/start/status/stop/leave/logs`, `job submit`, `bench`).
- **`apps/coordinator`** (`@sharedots/coordinator`): Node.js + TypeScript Coordinator (`ws`, `better-sqlite3`, `pino`, `zod`), independent resource-aware scheduler with reservation ledger, chunked HTTP ArtifactStore (Range resume + SHA-256), and pure TypeScript `.npy` row-block aggregator.
- **`crates/sharedots-daemon`**: Standalone safe Rust worker daemon (`tokio`, `tokio-tungstenite`, `rmp-serde`, `sysinfo`, `reqwest`, `wasmtime`, `clap`, `sha2`, `hmac`) with genuine hardware discovery, verified Python/NumPy pinning, content-addressed artifact cache, signed manifest verification, and process-tree timeout/cancellation cleanup.
- **`apps/dashboard`** (`@sharedots/dashboard`): Next.js + React + Tailwind CSS + Recharts dark-first live observability dashboard wired strictly to live Coordinator APIs and real benchmark reports.
- **`engines/*`**: Pluggable execution engine interfaces (`python` implemented; `container`, `wasm`, `gpu`, `ml/pytorch`, `ml/tensorflow`, `ml/jax` explicit `NOT_IMPLEMENTED` interfaces).

## Quick Start
```bash
pnpm install
pnpm -r build
pnpm -r test
cargo build --release --manifest-path Cargo.toml
cargo test --manifest-path Cargo.toml

# Run the complete end-to-end acceptance suite (2 Rust workers + 2048x2048 matmul + SIGKILL recovery)
./scripts/e2e.sh
```

See [`docs/GETTING_STARTED.md`](docs/GETTING_STARTED.md) and [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for full documentation.
