# Security & Trust Model

## Trust Boundary
**Authorized room members are trusted to execute code on workers that join that room.**
Sharedots uses OS process isolation, environment variable scrubbing, temporary directory isolation, resource limits, and timeouts to reduce blast radius and prevent accidental host interference. However, native Python subprocess execution is **not** VM-level or microVM sandboxing. Do not join rooms controlled by untrusted parties on machines holding sensitive credentials.

## Cryptographic Controls
1. **High-Entropy Room Secrets**: Room creation generates a 256-bit cryptographically random `roomSecret` (`crypto.randomBytes(32).toString('hex')`).
2. **Transport Authentication**: All WebSocket handshakes and HTTP API/artifact calls carrying room scope authenticate via `HMAC-SHA256` over `(method, path, timestamp, roomId)` with a replay window (default ±300s) and constant-time comparison (`crypto.timingSafeEqual` / `hmac::Mac::verify_slice`).
3. **Signed Job Manifests**: Before dispatching `task.assign`, the Coordinator computes `manifestSignature = HMAC-SHA256(roomSecret, canonicalTaskManifest)`. Workers verify this signature before downloading artifacts or spawning any executor.
4. **Artifact Integrity**: Every uploaded/downloaded artifact and chunk is verified with `SHA-256`. Corrupted transfers fail closed and are discarded.
5. **TLS Support**: The Coordinator supports TLS via `SHAREDOTS_TLS_CERT` and `SHAREDOTS_TLS_KEY` (`https://` / `wss://`). When running without TLS (`http://` / `ws://`), the Coordinator logs a prominent security warning on startup.

## Worker Isolation & Resource Enforcement
- **Sandboxed WebAssembly / Wasmtime (`runtime: "wasm"`)**: Executes WASI modules inside an embedded Wasmtime sandbox with strict linear memory limits (`StoreLimits`), CPU instruction fuel metering (`consume_fuel`), epoch-based timeout/cancellation preemption, read-only `/input` + read-write `/output` preopened directory isolation, zero host network sockets, and zero host environment variable access.
- **OCI Container Isolation (`runtime: "container"`)**: When a host Docker/Podman daemon is running, executes container tasks with `--rm --network=none --cpus --memory` and explicit NVIDIA Container Toolkit verification before enabling `--gpus`.
- **Environment Scrubbing (Python)**: Task subprocesses receive a minimal allowlisted environment (`PATH`, `SYSTEMROOT`/`TMP`/`TEMP` on Windows, `HOME`/`TMPDIR` on Unix, plus explicit `SHAREDOTS_TASK_*` variables), stripping host secrets (AWS keys, SSH agents, tokens, etc.).
- **Optional Read-API Protection (`SHAREDOTS_API_KEY`)**: When `SHAREDOTS_API_KEY` is configured on the Coordinator, all read/management endpoints (`/api/overview`, `/api/rooms`, `/api/workers`, `/api/jobs`, `/api/benchmarks`) require `x-sharedots-api-key` or `Authorization: Bearer <key>`.
- **Artifact TTL & Worker LRU Cache Eviction**: The Coordinator periodically evicts expired artifacts (`SHAREDOTS_ARTIFACT_TTL_MS`, default 24h) and unreferenced blobs; Rust workers cap their content-addressed cache via `--cache-max-mb` (default 2048 MiB) using LRU eviction.
- **Temporary Directory Cleanup**: Each task runs inside an isolated per-task directory `<work-dir>/tasks/<taskId>`, removed unconditionally after completion, failure, timeout, or cancellation.
- **Process Tree Termination**: On timeout or `job.cancel`, the worker kills the entire child process group (POSIX `killpg` / Windows `taskkill /F /T`) so orphaned subprocesses cannot linger.
- **OS Enforcement Honesty**:
  - **Linux**: Process groups (`setpgid`), `RLIMIT_AS` via `setrlimit` when `--memory-limit` is configured, and optional cgroups v2 quotas.
  - **macOS**: Process groups + `RLIMIT_AS` + `sysinfo` memory watchdog.
  - **Windows**: Process tree termination + `sysinfo` memory watchdog (no Linux cgroups/RLIMIT_AS).
- **GPU Opt-In**: Workers never advertise or schedule GPUs unless started explicitly with `--gpu`.

## Web Dashboard & Account Security (`apps/web-backend` & `apps/web-frontend`)
- **Account Authentication (`apps/web-backend`)**: Passwords hashed with `bcrypt`, JWT access + refresh tokens (`HttpOnly` cookies), email verification OTP codes, TOTP 2FA authenticator setup with single-use backup recovery codes, per-device session tracking/revocation, and account-scoped saved rooms.
- **Strict Session vs. Judge Bypass / Guest Separation (`apps/web-frontend`)**:
  - `resolveAuthPresentation` (`src/lib/demo-profile.ts`) guarantees authenticated `/api/v1/session` users always see their real account (`user.name`, `user.email`, MFA badge) and clears any stale `judgeMode` cookie on login, signup, email confirmation, MFA verification, and session load.
  - `useAuth` defers reading browser cookies until post-hydration mount to prevent SSR/client hydration mismatches.
  - **Judge Bypass** (`judgeMode=1`) only displays the read-only `Judge` evaluation identity when unauthenticated, clears any lingering backend session on activation, is permanently blocked from `/home` and `/sessions` by `src/middleware.ts`, and can be disabled completely in production with `NEXT_PUBLIC_ALLOW_JUDGE_LOGIN=false` (paired with `NEXT_PUBLIC_REQUIRE_AUTH=true` to require real login on `/dashboard`).
- **Secret & Proxy Hygiene**: Never commit `.env` or credential files (such as `atlas-credentials.env`, ignored in `.gitignore` — see [19_AUDIT_1.md](./19_AUDIT_1.md)). Before exposing the dashboard publicly over the internet, enforce an allowlist on the `x-sharedots-coordinator` target header in `apps/web-frontend/src/app/api/coordinator/[...path]/route.ts`.
- **Host Telemetry Boundary**: `/api/host-telemetry` only enriches `Overview` when the selected connected worker's hostname matches the dashboard host and the worker is online.
