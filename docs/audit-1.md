# Sharedots Full System Audit #1 (`audit-1`)

**Date:** 2026-11-27  
**Overall Verdict:** **Solid Engineering (Production-Capable Core, 131/131 Automated Tests Passing)**  
All 5 TypeScript workspaces pass compilation/typechecking and unit tests. Before deploying publicly, address **1 critical secret-hygiene issue** and **2 medium operational/security hardening items** listed below.

---

## 1. Quick Audit Scorecard

| Area | Status | Details |
| :--- | :--- | :--- |
| **Core Protocol & Scheduler** | ✅ Solid | Zod + MessagePack codecs, Work-Stealing scheduler, Lease watchdog, HMAC-SHA256 signing (**61/61 tests**) |
| **CLI & Ink TUI** | ✅ Solid | Argument parser, `node-worker`, Ink v5 TUI tabs (`1-5` / `F1-F5`), Daemon supervisor (**61/61 tests**) |
| **Web Dashboard (`:3000`)** | ✅ Solid | Overview, iGPU/dGPU/Wi-Fi/Task Manager live charts, Processes, DAG, Benchmarks, Logs, Alerts (**9/9 tests**) |
| **Auth & Saved Rooms (`:8000`)** | ✅ Solid | Express + MongoDB Atlas, JWT sessions, TOTP 2FA + backup codes, email verification, saved rooms (`tsc` clean) |
| **Security & Repo Hygiene** | ⚠️ Action Needed | `atlas-credentials.env` is tracked in git; Coordinator HTTP proxy allows arbitrary upstream URL |
| **Cross-Platform Builds** | ⚠️ Minor Fix | `apps/web-backend` `build` script uses Unix `cp` (fails on Windows CMD/PowerShell) |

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
| `@sharedots/protocol` | `build` + `vitest run` | ✅ Pass (**11/11**) | MessagePack fixtures, Zod schemas, HMAC request signing |
| `@sharedots/coordinator` | `typecheck` + `build` + `vitest run` | ✅ Pass (**50/50**) | Work-stealing, micro-chunking, lease watchdog, heartbeat spoofing, retries |
| `@sharedots/tui` | `typecheck` + `vitest run` | ✅ Pass (**42/42**) | Onboarding, daemon tuner, log filter, keyboard isolation, stress fuzzing |
| `@sharedots/cli` | `tsup` build + `vitest run` | ✅ Pass (**19/19**) | CLI flags, script runner, dashboard bridge, hardware probe |
| `@sharedots/web-frontend` | `tsc --noEmit` + `vitest run` | ✅ Pass (**9/9**) | Coordinator proxy, notification deduplication, formatters, mesh data |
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
| 🔴 **Critical** | Live MongoDB Atlas credentials are tracked inside git (`git ls-files`) | `apps/web-backend/atlas-credentials.env` | Run `git rm --cached apps/web-backend/atlas-credentials.env`, add it to `.gitignore`, and **rotate the Atlas DB password**. |
| 🟠 **High** | `x-sharedots-coordinator` proxy header lets callers fetch arbitrary URLs (SSRF risk if public) | `apps/web-frontend/src/app/api/coordinator/[...path]/route.ts` | Restrict allowed targets to HTTPS allowlisted hosts or loopback `:4000` in dev. |
| 🟡 **Medium** | Remote workers (`node-worker.ts` / prebuilt `sharedots-daemon.exe`) do not yet push full GPU/Wi-Fi/Task Manager counters over WebSocket | `packages/cli/src/node-worker.ts`, `crates/sharedots-daemon` | Reuse the Windows/Unix hardware counter collector in `node-worker.ts` and rebuild/redeploy daemon & hosted Render coordinator. |
| 🟡 **Medium** | Render free-tier Coordinator resets in-memory rooms/workers whenever container sleeps/restarts | Hosted `sharedots.onrender.com` | Use a local Coordinator (`pnpm coordinator:dev`) during demos or mount persistent storage on Render. |
| 🟢 **Low** | `apps/web-backend` `build` script uses Unix `cp`, failing on Windows CMD/PowerShell | `apps/web-backend/package.json` | Replace `cp ./package.json ./dist` with `node -e "require('fs').copyFileSync('package.json','dist/package.json')"`. |
| 🟢 **Low** | `@sharedots/web-frontend` has no `lint` script configured | `apps/web-frontend/package.json` | Add ESLint script (`next lint`) for CI hygiene. |
| 🟢 **Low** | Orphaned older `sharedots-daemon.exe` processes can keep retrying deleted rooms in background | Local Windows host | Run `sharedots worker stop` or terminate old PIDs (`Stop-Process -Id ...`). |
