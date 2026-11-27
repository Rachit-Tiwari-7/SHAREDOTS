# Verification & Acceptance Matrix

Verified on `2026-11-18` on host `Rachit_ka_Lappy` (Windows `x86_64`, 12th Gen Intel i7-12700H 14C/20T, 15.70 GB RAM, Python 3.11.0, NumPy 2.1.3, Node v22.20.0, pnpm 10.31.0, rustc 1.94.0).

## Executed Commands & Results

| Command | Result | Details |
|---|---|---|
| `pnpm --filter @sharedots/protocol generate:schema` | **PASS** | Generated 22 JSON Schema files in `packages/protocol/schema/` |
| `pnpm --filter @sharedots/protocol generate:fixtures` | **PASS** | Generated 6 MessagePack golden fixtures + `crypto-vectors.json` |
| `pnpm install && pnpm -r build` | **PASS** | Built all workspaces including `@sharedots/presets`, `apps/web-frontend`, and `apps/web-backend` |
| `pnpm -r test` | **PASS** | All TypeScript Vitest suites passed across 10 workspaces (27/27 tests: protocol 8, coordinator 10 incl. `SHAREDOTS_API_KEY` & TTL eviction, sdk 2, cli 1, dashboard 1, engines 5) |
| `cargo test --manifest-path Cargo.toml` | **PASS (0 warnings)** | 6/6 Rust tests passed (6 golden MessagePack fixtures from TS, HMAC crypto vectors, 256 KB frame cap, stable worker ID, `sysinfo` hardware discovery, live Wasmtime 36 WASI sandbox + fuel-limit trap) |
| `cargo build --release --manifest-path Cargo.toml` | **PASS (0 warnings)** | Built optimized standalone daemon binary `target/release/sharedots-daemon.exe` |
| `bash ./scripts/e2e.sh` | **PASS (exit 0)** | All 8 E2E checks passed: Coordinator startup, CLI room creation, 2 Rust workers advertising `python,wasm`, 2048×2048 matmul `np.allclose` accuracy check, real benchmark report, mid-execution SIGKILL worker-loss recovery, zero leaked reservations, and live sandboxed Wasmtime WASI job (`25ms`, verified `sum_squares(1..100) = 338350`) |

## Real Benchmark Snapshot (`scripts/bench/results/2026-11-18T05-49-36-724Z-matmul-2048.json`)
- **Workload**: Dense `2048 × 2048` float32 matrix multiplication partitioned into 4 row blocks across 2 independent Rust worker daemons (`worker-e2e-1`, `worker-e2e-2`, each capped at `--cpu-limit 50 --memory-limit 4096`).
- **Numerical Accuracy**: `np.allclose = true`, `shape = [2048, 2048]`, `maxAbsError = 1.068e-4`, `meanAbsError = 1.461e-6`.
- **Single-Machine Local NumPy Baseline**: `53.94 ms`
- **Distributed Wall-Clock Time (end-to-end incl. HTTP upload/download, SHA-256, subprocess spawn, `.npy` aggregation)**: `1222.47 ms` (Coordinator job duration: `687 ms`)
- **Per-Worker Breakdown**:
  - `worker-e2e-1`: 2 tasks, `591 ms` compute, `743 ms` transfer (`1340 ms` task sum)
  - `worker-e2e-2`: 2 tasks, `585 ms` compute, `741 ms` transfer (`1331 ms` task sum)
- **Transfer Overhead (summed across tasks)**: `1484 ms`
- **Speedup / Parallel Efficiency**: `0.044x` / `2.2%` *(honestly reflects single-host loopback HTTP/disk transfer + Python process startup overhead compared to in-memory local NumPy; multi-machine networks amortize transfer on larger or longer-running workloads)*.

## Worker-Loss Recovery Verification
- Submitted 6-task parallel job (`job-9bc9c7f7-0`) across 2 Rust workers.
- Sent `SIGKILL` to `worker-e2e-2` (PID `20976`) mid-execution while tasks were active on both workers.
- Coordinator detected worker loss, marked `worker-e2e-2` offline, released all reservations (`reservedCpu=0`, `reservedMemoryBytes=0`), reassigned `worker-e2e-2`'s tasks to surviving `worker-e2e-1` (`attempts: 2,1,2,1,2,1`), and completed all 6 tasks with verified aggregated JSON output.

---

## Workspace Suite Verification (`2026-11-27` – `2026-11-28`)

See [19_AUDIT_1.md](./19_AUDIT_1.md) for historical baseline details:
- `@sharedots/protocol`: `build` + **11/11** tests passed
- `@sharedots/coordinator`: `typecheck` + `build` + **50/50** tests passed
- `@sharedots/tui`: `typecheck` + **42/42** tests passed
- `@sharedots/cli`: `build` + **19/19** tests passed
- `@sharedots/web-frontend` (`2026-11-28`): `tsc --noEmit` (0 errors) + `vitest run` (**12/12 files, 37/37 tests passed**, incl. `demo-profile.test.ts` & `middleware.test.ts`) + `next build` (22 routes + middleware `27.2 kB`) + `next start` / `next dev` SSR checks passed (`LOGIN=200`, `JUDGE_DASH=200`, `GUEST_DASH=200`, `SIGNUP=200`, `HOME_JUDGE=307`, `SESSION_API=401`)
- `apps/web-backend`: `tsc --noEmit` passed

