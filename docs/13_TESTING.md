# Sharedots Testing & Quality Verification

All core TypeScript workspaces include automated unit and integration suites verified with `vitest` and `tsc`.

## Workspace Test Suite Matrix

| Workspace | Command | Scope Covered |
| :--- | :--- | :--- |
| **`@sharedots/protocol`** | `pnpm --filter @sharedots/protocol test` | Zod schemas, MessagePack serialization, HMAC request & manifest verification |
| **`@sharedots/coordinator`** | `pnpm --filter @sharedots/coordinator test` | Resource scheduler, work-stealing, micro-chunking, heartbeat eviction, retries |
| **`@sharedots/tui`** | `pnpm --filter @sharedots/tui test` | Onboarding, Daemon tuner, Live log filters, keyboard isolation, fuzz tests |
| **`@sharedots/cli`** | `pnpm --filter @sharedots/cli test` | CLI flag parser, script packager, dashboard bridge, OS telemetry probes |
| **`@sharedots/web-frontend`** | `pnpm --filter @sharedots/web-frontend test` | Auth/Judge Bypass/Guest separation (`demo-profile.test.ts`), Next middleware (`middleware.test.ts`), Coordinator proxy, `.ipynb` Colab parser & Kaggle directives (`colabParser.test.ts`), notification store, mesh topology, formatting utilities (13 files, 44 tests) + `next build` |
| **`apps/web-backend`** | `pnpm --dir apps/web-backend exec tsc --noEmit` | Express routes, Mongoose models, JWT + MFA verification types |
| **Rust Worker Daemon** | `cargo test --manifest-path Cargo.toml` | Native daemon executors, hardware probes, cache eviction |
| **Full E2E Suite** | `./scripts/e2e.sh` | 2048×2048 distributed float32 matmul + `np.allclose` accuracy + worker kill failover |

## Run Everything in One Pass

```powershell
pnpm --filter @sharedots/protocol build
pnpm -r typecheck
pnpm -r test
```

See [19_AUDIT_1.md](./19_AUDIT_1.md) for the full verification audit report.
