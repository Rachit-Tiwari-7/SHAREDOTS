# Architecture & Engineering Decisions (ADR Log)

## ADR-001: MessagePack Struct-as-Map Encoding (`msgpackr` + `rmp-serde`)
- **Decision**: Use `msgpackr` with `useRecords: false` in TypeScript and `rmp_serde::to_vec_named` / `from_slice` in Rust.
- **Rationale**: `rmp_serde::to_vec` encodes structs as positional arrays, which breaks forward compatibility and diverges from JS objects. Named map encoding matches `msgpackr` plain objects identically and allows optional fields to evolve cleanly.

## ADR-002: Control Plane vs. Data Plane Separation
- **Decision**: Cap WebSocket control frames at 256 KB and serve all artifacts over HTTP with SHA-256 verification and `Range` resume.
- **Rationale**: Large tensors/matrices over WebSockets block heartbeats and cause false worker-loss timeouts. HTTP `Range` enables resumable chunked transfers and content-addressed worker caching (e.g., broadcasting matrix `B` once per worker).

## ADR-003: Single-Node SQLite Coordinator (`better-sqlite3`)
- **Decision**: Use embedded `better-sqlite3` with WAL mode instead of Redis/Kafka/Postgres.
- **Rationale**: Zero external operational dependencies for local and LAN clusters while providing ACID persistence for rooms, workers, jobs, tasks, and audit logs.

## ADR-004: Explicit Python Interpreter Verification & Pinning
- **Decision**: Probe candidate Python executables (`python3`, `python`, `py -3`), run `import sys, numpy; print(sys.executable)`, and pin the exact verified executable path before advertising `"python"`.
- **Rationale**: Avoids broken Windows Microsoft Store `python3` stubs and virtualenv mismatches on Linux/macOS.

## ADR-005: `wasmtime` Crate Integration Strategy
- **Decision**: Include `wasmtime` in `crates/sharedots-daemon` wired to the `WasmExecutor` backend interface (currently returning `NOT_IMPLEMENTED` for execution while validating engine initialization readiness), using minimal default features where helpful to keep native compilation reliable across Windows/Linux/macOS.
- **Rationale**: Preserves the mandated technology stack while keeping the initial scope honest and avoiding unverified sandbox claims.

## ADR-006: Package Naming for Developer Ergonomics
- **Decision**: Name `packages/sdk` as `sharedots` so developer code uses `import { Sharedots } from "sharedots"`, while internal packages use `@sharedots/*` (`@sharedots/protocol`, `@sharedots/presets`, `@sharedots/cli`, `@sharedots/coordinator`, `@sharedots/web-frontend`, `@sharedots/web-backend`).
