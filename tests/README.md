# Sharedots Integration & Acceptance Tests

- **Protocol & Golden Fixtures**: `packages/protocol/src/protocol.test.ts` + `crates/sharedots-daemon/src/protocol/mod.rs` (cross-language MessagePack & HMAC verification).
- **Scheduler & Coordinator**: `apps/coordinator/src/scheduler/scheduler.test.ts` & `apps/coordinator/src/coordinator.test.ts`.
- **SDK, CLI, Dashboard, Engines**: `pnpm -r test`.
- **Rust Worker Daemon**: `cargo test --manifest-path Cargo.toml`.
- **Full Distributed E2E Suite**: `./scripts/e2e.sh` (Coordinator + 2 Rust worker daemons + 2048×2048 float32 distributed matrix multiplication verified with `np.allclose` + real benchmark report + mid-execution SIGKILL worker-loss recovery).
