# Sharedots Roadmap

## Completed Milestones

- **M0–M1 (Protocol & Coordinator):** Versioned MessagePack + Zod protocol, SQLite WAL Coordinator, HMAC-SHA256 room signing, and worker registry.
- **M2–M4 (Rust Daemon, Python & Data Plane):** `sharedots-daemon` hardware discovery, Python/NumPy pinned subprocesses, resource guardrails, chunked HTTP + SHA-256 content-addressed artifacts, and LRU disk cache.
- **M5–M6 (WASM/OCI Isolation & Benchmarks):** Embedded Wasmtime WASI sandbox (`consume_fuel`, memory limits), Docker/Podman OCI executor, CI pipeline, and real `scripts/bench/` harness.
- **M7 (Dynamic Work-Stealing & Lease Watchdog):** Heterogeneous work-stealing micro-chunking scheduler, heartbeat spoofing prevention, and zero-worker recovery (`53/53` coordinator tests passing).
- **M8 (Unified Control Plane, Telemetry & Security):**
  - Full Next.js Web Dashboard (`apps/web-frontend`) with Integrated/Dedicated GPU, Wi-Fi TX/RX speed, Disk I/O, Task Manager counters, OS Process/Service Inspector, Interactive 3D Mesh, and live TUI/daemon log streaming (`>_ Logs`).
  - Ink v5 Terminal UI (`apps/tui`) with input-safe tab switching (`F1-F5`), persistent log bridge, and clean daemon exit dialog.
  - High-signal **Notifications Inbox** separated cleanly from raw console logs, plus persistent SPA state across Home and Dashboard.
  - Full account security backend (`apps/web-backend` + MongoDB) supporting email OTP verification, TOTP 2FA, recovery backup codes, active session management, and saved compute rooms.

- **M9 (Web Explainers, Download Matrix & Auth Separation):**
  - Public landing `#download` section (light theme + violet `#CF9FFF` accents) exposing all 5 staged Windows `.exe` and Android `.apk` builds (`Remote-Dots` and `RemoteDots AI` Stable/Beta + Universal APK).
  - Dedicated `/how-it-works` showcase, `/animated-explainer` GSAP ScrollTrigger + Lenis interactive flow, and cross-page navbar hash routing.
  - Hydration-safe separation of real MongoDB/JWT sessions, **Judge Bypass** (`Judge`), and **Guest Demo** modes across SSR, middleware, and dashboard panels, plus login/signup loading states.

## Upcoming / Recommended Hardening

1. **Proxy Allowlist Hardening (from [19_AUDIT_1.md](./19_AUDIT_1.md)):** Enforce an explicit allowlist on the `/api/coordinator` proxy target header for public internet deployments.
2. **In-Browser Output Previews & Workload Templates (from [18_FUTURE.md](./18_FUTURE.md)):** Visual artifact preview drawer (`.png`, `.csv`, `.json`, `.npy`) + everyday plug-and-play templates (Batch Media, PDF/OCR, ONNX/ML Sweep).
3. **Remote Hardware Telemetry Parity:** Port full iGPU/dGPU/Wi-Fi/Task Manager collection into `packages/cli/src/node-worker.ts` and `crates/sharedots-daemon` so all remote laptops stream extended hardware graphs over WebSocket.
4. **Distributed ML Workspace & FedAvg (Completed in M10):** Google Colab-style Notebook IDE (`WorkspacePanel`), VS Code Dark+ cell syntax highlighting, `!pip`/`!kaggle` runtime directives, GPU spread scheduling, and Coordinator `fedavg-json` multi-GPU model weight reduction.
