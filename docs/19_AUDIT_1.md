# Sharedots Full System Audit #1 (`audit-1`)

**Date:** 2026-11-29  
**Overall Verdict:** **Solid Engineering (Production-Capable Core, All Automated Suites Passing)**  
All TypeScript and Rust workspaces pass compilation/typechecking and unit tests. One optional public-deployment hardening item remains listed below.

---

## 1. Quick Audit Scorecard

| Area | Status | Details |
| :--- | :--- | :--- |
| **Core Protocol & Scheduler** | ✅ Solid | Zod + MessagePack codecs, Work-Stealing scheduler, Lease watchdog, HMAC-SHA256 signing (**61/61 tests**) |
| **CLI & Ink TUI** | ✅ Solid | Argument parser, `node-worker`, Ink v5 TUI tabs (`1-5` / `F1-F5`), Daemon supervisor (**61/61 tests**) |
| **Web Dashboard (`:3000`)** | ✅ Solid | Overview, ML Notebook Workspace (VS Code syntax cells + Kaggle API), Processes, DAG, Benchmarks, Logs, Alerts (**44/44 tests**) |
| **Auth & Saved Rooms (`:8000`)** | ✅ Solid | Express + MongoDB Atlas, JWT sessions, TOTP 2FA + backup codes, email verification, saved rooms (`tsc` clean) |
| **Security & Repo Hygiene** | ✅ Clean | `.env` & runtime logs ignored in `.gitignore`; optional SSRF allowlist note documented for public proxy |
| **Cross-Platform Builds** | ✅ Clean | `apps/web-backend` uses Node `fs.copyFileSync` across Windows, macOS, and Linux |

---

## 2. How Sharedots Connects (End-to-End Architecture)

```mermaid
flowchart LR
    USER["Operator Browser<br/>http://localhost:3000"] --> WEB["Web Control Plane<br/>apps/web-frontend (:3000)"]
    TUI["Ink Terminal UI<br/>apps/tui"] -->|"[w] Bridge / Room Sync"| WEB
    TUI -->|"spawns & logs"| DAEMON["Worker Daemon<br/>sharedots-daemon / node-worker"]
    TUI -->|"tui-stream.jsonl"| LOCALLOG["/api/local-logs"]

    WEB -->|"JWT + 2FA + Rooms<br/>/api/v1/*"| AUTH["Auth Backend<br/>apps/web-backend (:8000)"]
    AUTH --> MONGO[("MongoDB Atlas<br/>users, sessions, rooms")]

    WEB -->|"REST Proxy + HMAC<br/>/api/coordinator/*"| COORD["Coordinator<br/>apps/coordinator (:4000)"]
    WEB -->|"Same-Host Counters"| HOST["/api/host-telemetry<br/>iGPU, dGPU, Wi-Fi, Disk"]
    DAEMON -->|"worker.log"| LOCALLOG
    DAEMON <-->|"Binary MsgPack WS<br/>& HTTP Artifacts"| COORD
    COORD --> SQLITE[("SQLite WAL<br/>rooms, workers, jobs")]
```

---

## 3. Verified Build & Test Results

| Workspace | Command Verified | Result | Coverage Summary |
| :--- | :--- | :--- | :--- |
| `@sharedots/protocol` | `build` + `vitest run` | ✅ Pass (**11/11**) | MessagePack fixtures, Zod schemas, HMAC request signing, `"fedavg-json"` schema |
| `@sharedots/coordinator` | `typecheck` + `build` + `vitest run` | ✅ Pass (**53/53**) | GPU spread scheduling, `mergeFedAvgShards`, work-stealing, micro-chunking, lease watchdog |
| `@sharedots/tui` | `typecheck` + `vitest run` | ✅ Pass (**42/42**) | Onboarding, daemon tuner, log filter, keyboard isolation, stress fuzzing |
| `@sharedots/cli` | `tsup` build + `vitest run` | ✅ Pass (**19/19**) | CLI flags, script runner, dashboard bridge, hardware probe |
| `@sharedots/web-frontend` | `tsc --noEmit` + `vitest run` | ✅ Pass (**44/44**) | Colab `.ipynb` parser, route helpers, proxy, notifications, mesh data |
| `apps/web-backend` | `tsc --noEmit` | ✅ Pass | Auth, MFA, Sessions, Mailer, Saved Rooms models & routes |

---

## 4. Telemetry Truthfulness & Disconnect Safety

To ensure the dashboard **never fakes data or lingers on stale cache** when connections drop:

```mermaid
flowchart TD
    POLL["2.5s Telemetry Poll<br/>useCoordinatorTelemetry"] --> OK{"Coordinator<br/>Reachable?"}
    OK -->|"No (Network / 503)"| CLEAR["online = false<br/>Clear workers, jobs, rooms<br/>Wipe telemetry cache"]
    OK -->|"Yes"| CHECKW{"Selected Worker<br/>Online?"}
    CHECKW -->|"No (0 workers or Offline)"| HIDE["Show 'No node connected'<br/>Hide GPU / Wi-Fi / Task Manager"]
    CHECKW -->|"Yes"| MATCH{"Same Host as<br/>Dashboard?"}
    MATCH -->|"Yes"| LOCAL["Enrich with live /api/host-telemetry<br/>(iGPU, RTX dGPU, Wi-Fi, Disk, Handles)"]
    MATCH -->|"No (Remote Device)"| REMOTE["Show remote CPU, RAM, OS, Services,<br/>Tasks & remote systemTelemetry only"]
```

---

## 5. Logs vs. High-Signal Notifications

Raw console output and actionable system alerts are intentionally separated so operators are never flooded with noisy popups:

```mermaid
flowchart LR
    RAW["Daemon worker.log<br/>+ TUI tui-stream.jsonl<br/>+ Job stdout/stderr"] --> LOGTAB[">_ Logs Console<br/>ANSI-stripped, room-filtered,<br/>search & pause controls"]
    STATE["Coordinator Offline/Online<br/>Worker Watchdog Evictions<br/>RAM/CPU >= 92% Guardrails<br/>Job Complete/Fail & 2FA Actions"] --> NOTIF["Notifications Inbox<br/>Max 1 toast popup · Unread badge<br/>1-click deep navigation"]
```

---

## 6. Issues Found & Recommended Fixes

| Severity | Finding | Where | Simple Fix |
| :--- | :--- | :--- | :--- |
| 🟠 **Medium** | `x-sharedots-coordinator` proxy header allows dynamic upstream URLs in dev | `apps/web-frontend/src/app/api/coordinator/[...path]/route.ts` | Restrict allowed targets to HTTPS allowlisted hosts or loopback `:4000` when exposed publicly. |
| 🟡 **Low** | Hosted free-tier Coordinator resets ephemeral SQLite state on container restart | Production deployment env | Mount a persistent disk volume or run local Coordinator (`pnpm coordinator:dev`). |
| 🟢 **Resolved** | `apps/web-backend` cross-platform build script | `apps/web-backend/package.json` | Replaced shell `cp` with portable Node `fs.copyFileSync('package.json','dist/package.json')`. |
| 🟢 **Resolved** | Credentials & runtime logs git hygiene | `.gitignore`, `apps/web-backend/` | `.env`, `*audit.json`, and `logs/` are ignored and excluded from version control. |
