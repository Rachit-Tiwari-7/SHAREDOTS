# Verification & Acceptance Matrix

Verified on `2026-11-29` (`Windows x86_64`, Python 3.11+, NumPy, Node v22+, pnpm 10.31.0, rustc 1.94.0).

## Executed Commands & Results

| Command | Result | Details |
|---|---|---|
| `pnpm --filter @sharedots/protocol generate:schema` | **PASS** | Generated 22 JSON Schema files in `packages/protocol/schema/` |
| `pnpm --filter @sharedots/protocol generate:fixtures` | **PASS** | Generated 6 MessagePack golden fixtures + `crypto-vectors.json` |
| `pnpm install && pnpm -r build` | **PASS** | Built all workspaces including `@sharedots/presets`, `apps/web-frontend`, and `apps/web-backend` |
| `pnpm --filter @sharedots/coordinator test` | **PASS** | **6 files, 53/53** tests passed (scheduler, GPU spread affinity, `fedavg-json` reducer, work-stealing, `SHAREDOTS_API_KEY`, TTL eviction) |
| `pnpm --filter @sharedots/web-frontend test` | **PASS** | **13 files, 44/44** tests passed (`colabParser.test.ts`, `demo-profile.test.ts`, `middleware.test.ts`, `routes.test.ts`, proxy & notifications) |
| `cargo test -p sharedots-daemon -p sharedots-desktop` | **PASS (0 warnings)** | **11 + 3** Rust tests passed (golden MsgPack fixtures, HMAC vectors, GPU masking, `sysinfo` discovery, Wasmtime 36 WASI sandbox + fuel-limit trap, Desktop supervisor) |
| `cargo build --release --manifest-path Cargo.toml` | **PASS (0 warnings)** | Built optimized standalone daemon binary `target/release/sharedots-daemon.exe` |
| `bash ./scripts/e2e.sh` | **PASS (exit 0)** | All 8 E2E checks passed: Coordinator startup, CLI room creation, 2 Rust workers advertising `python,wasm`, 2048×2048 matmul `np.allclose` accuracy check, real benchmark report, mid-execution SIGKILL worker-loss recovery, zero leaked reservations, and live sandboxed Wasmtime WASI job (`25ms`, verified `sum_squares(1..100) = 338350`) |

## Distributed Benchmark Execution (`pnpm bench`)
- **Workload**: Dense `2048 × 2048` float32 matrix multiplication partitioned into 4 row blocks across 2 independent Rust worker daemons (`worker-e2e-1`, `worker-e2e-2`, each capped at `--cpu-limit 50 --memory-limit 4096`).
- **Numerical Accuracy**: `np.allclose = true`, `shape = [2048, 2048]`, `maxAbsError = 1.068e-4`, `meanAbsError = 1.461e-6`.
- **Execution Notes**: Includes HTTP artifact chunk transfer, SHA-256 verification, subprocess spawn, and `.npy` row-block aggregation; outputs JSON snapshots to `scripts/bench/results/`.

## Worker-Loss Recovery Verification
- Submitted 6-task parallel job across 2 Rust workers.
- Terminated `worker-e2e-2` mid-execution while tasks were active on both workers.
- Coordinator detected worker loss, marked `worker-e2e-2` offline, released all reservations (`reservedCpu=0`, `reservedMemoryBytes=0`), reassigned `worker-e2e-2`'s tasks to surviving `worker-e2e-1`, and completed all 6 tasks with verified aggregated JSON output.

---

## Workspace Suite Verification (`2026-11-28` – `2026-11-29`)

See [19_AUDIT_1.md](./19_AUDIT_1.md) for system audit details:
- `@sharedots/protocol`: `build` + **11/11** tests passed
- `@sharedots/coordinator`: `typecheck` + `build` + **53/53** tests passed
- `@sharedots/tui`: `typecheck` + **42/42** tests passed
- `@sharedots/cli`: `build` + **19/19** tests passed
- `@sharedots/web-frontend` (`2026-11-29`): `tsc --noEmit` (0 errors) + `vitest run` (**13/13 files, 44/44 tests passed**) + Playwright E2E checks on Desktop & `375px` Mobile (`scrollW === clientW === 375`, `0` console/page errors)
- `apps/web-backend`: `tsc --noEmit` passed

