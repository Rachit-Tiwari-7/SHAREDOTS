# Sharedots Roadmap

## Implemented Core (M0–M6)
- **M0**: TypeScript strict monorepo (`pnpm workspaces`) + Rust Cargo workspace + documentation suite.
- **M1**: Versioned MessagePack/Zod protocol with cross-language golden fixtures, Coordinator with `ws`, `better-sqlite3`, HMAC-SHA256 room authentication, optional `SHAREDOTS_API_KEY` read protection, and worker registry.
- **M2**: Standalone Rust worker daemon (`sysinfo` discovery, NVIDIA/ROCm/Metal probes, Python/NumPy interpreter pinning, 5s heartbeats, exponential backoff + jitter reconnect, stable worker IDs, CLI lifecycle).
- **M3**: Generic TypeScript SDK, deterministic resource-aware scheduler with reservation accounting, Python/NumPy subprocess executor with log streaming, Unix `RLIMIT_AS`, timeouts, and process-tree cancellation.
- **M4**: Content-addressed HTTP ArtifactStore (chunked upload/download, HTTP `Range` resume, SHA-256 verification, TTL eviction, LRU-capped worker cache), task-parallel row-block partitioning, aggregation, retries, and worker-loss recovery.
- **M5**: Real benchmark harness (`scripts/bench/results/*.json`), live Next.js + Recharts dashboard, GitHub Actions CI (`.github/workflows/ci.yml`), and automated end-to-end acceptance script (`./scripts/e2e.sh`).
- **M6 (Sandboxed WASM & OCI Containers)**:
  - **WASM / Wasmtime Executor**: Real embedded Wasmtime WASI preview1 sandbox with fuel metering, linear memory `StoreLimits`, epoch timeout/cancellation preemption, and `/input` RO + `/output` RW directory isolation (verified end-to-end in `./scripts/e2e.sh`).
  - **Container Executor**: Honest host `docker`/`podman` daemon probing and OCI container execution (`--rm --network=none --cpus --memory`) with explicit NVIDIA Container Toolkit verification before `--gpus`.

## Future Phases (M7+)
- **Dedicated GPU Execution (`engines/gpu`)**: Direct CUDA/ROCm/Metal kernel dispatch beyond hardware discovery and scheduling.
- **Distributed ML Adapters (`engines/ml/pytorch`, `engines/ml/tensorflow`, JAX)**: Data-parallel DDP rendezvous, gradient synchronization, checkpointing, and pipeline/model parallelism.
- **Multi-Room Federation & NAT Traversal**: Relay / WireGuard / QUIC mesh transport for WAN deployments.
