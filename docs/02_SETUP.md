# Complete Setup & Usage Guide (`setup.md`)

Everything you need to install, start, connect multiple laptops, and use every feature of **Sharedots** cleanly.

---

## 1. System Overview & Ports

```mermaid
flowchart LR
    TUI["Ink TUI / CLI<br/>Terminal Window"] -->|"Connects & Sends Jobs"| COORD["Coordinator (:4000)<br/>Rooms · Scheduler · WebSockets"]
    WEB["Web Dashboard (:3000)<br/>http://localhost:3000"] -->|"/api/coordinator/* Proxy"| COORD
    WEB -->|"/api/v1/* Auth & 2FA"| AUTH["Auth Backend (:8000)<br/>MongoDB · JWT · 2FA · Rooms"]
    WEB -->|"/api/host-telemetry<br/>& /api/local-logs"| HOST["Your Laptop<br/>iGPU · dGPU · Wi-Fi · worker.log"]
    W2["Other Laptops<br/>sharedots join <CODE>"] <-->|"MsgPack WebSocket + HTTP"| COORD
```

| Service / App | Default Port / Path | Purpose |
| :--- | :--- | :--- |
| **Coordinator** (`apps/coordinator`) | `http://127.0.0.1:4000` | Rooms, work-stealing scheduler, WebSocket worker hub, SQLite state |
| **Auth Backend** (`apps/web-backend`) | `http://127.0.0.1:8000` | Signup, email OTP verification, TOTP 2FA, backup codes, active sessions, saved rooms |
| **Web Dashboard** (`apps/web-frontend`) | `http://localhost:3000` | Browser control plane, live GPU/Wi-Fi graphs, processes, logs, alerts, 3D mesh |
| **TUI & CLI** (`apps/tui`, `packages/cli`) | Terminal | Node onboarding, daemon tuner, live multi-stream logs, `[w]` web bridge |

---

## 2. One-Time Installation

### Prerequisites
- **Node.js 20+** and **pnpm** (`npm install -g pnpm`)
- **Python 3.9+** with NumPy & cloudpickle (`pip install numpy cloudpickle`)
- **MongoDB Atlas URI** *(for full auth/2FA/sessions; `/login` also includes a **Judge Bypass** button showing the `Judge` profile, and `/dashboard` works cleanly in **Guest Demo** mode without bypass)*
- **Rust stable (`cargo`)** *(optional — only needed to recompile `crates/sharedots-daemon` from source)*

### Install & Build Protocol
```powershell
pnpm install
pnpm --filter @sharedots/protocol build
```

### Configure Auth Backend `.env`
Copy `apps/web-backend/.env.example` to `apps/web-backend/.env` and set your secrets:
```env
PORT=8000
NODE_ENV=development

MONGO_URI="mongodb+srv://<username>:<password>@<cluster>.mongodb.net/mern_db"
APP_ORIGIN="http://localhost:3000"
JWT_SECRET="replace-with-strong-random-hex"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_SECRET="replace-with-strong-refresh-key"
JWT_REFRESH_EXPIRES_IN="30d"

RESEND_API_KEY=""
MAILER_SENDER="onboarding@resend.dev"
```

> Never commit `.env` files or credential files to GitHub.

---

## 3. Starting the Platform (3 Terminals)

Run each core service in its own terminal from the repo root:

**Terminal 1 — Coordinator (`:4000`)**
```powershell
pnpm coordinator:dev
```

**Terminal 2 — Auth & Account Backend (`:8000`)**
```powershell
pnpm --dir apps/web-backend dev
```

**Terminal 3 — Web Control Plane (`:3000`)**
```powershell
pnpm dashboard:dev
```

Now open **`http://localhost:3000`** in your browser:
- Explore **RemoteDots AI** on `/how-it-works` or `/animated-explainer`, and download desktop/mobile binaries from `/#download`.
- Click **Sign up** (or **Log in**) to register, verify your email via OTP, and enable **TOTP 2FA + Backup Recovery Codes** (your actual account name/email always takes precedence over demo/bypass profiles).
- Alternatively, click **Judge Bypass** on `/login` to open `/dashboard` immediately as the hardcoded `Judge` profile (`judge@sharedots.dev`), or visit `/dashboard` directly without bypass for read-only **Guest Demo** preview (`Sharedots Demo`).

---

## 4. Connecting Your Laptop & Other Devices

```mermaid
sequenceDiagram
    participant U as Laptop 1 (Host / You)
    participant C as Coordinator (:4000 or Render)
    participant L2 as Laptop 2 (Friend / Server)

    U->>C: Create room (TUI Tab 1 or `sharedots room create`)
    C-->>U: Returns ROOM_ID + ROOM_SECRET + sd_join_... invite code
    U->>C: Starts worker daemon (PID tracked)
    L2->>C: `sharedots join <sd_join_CODE>`
    C-->>U: Both laptops appear in Dashboard "Active servers"
```

### Method A: Using the Interactive Ink TUI (Recommended)
```powershell
# Point TUI to your local Coordinator (omit to use hosted Render)
$env:SHAREDOTS_COORDINATOR="http://127.0.0.1:4000"
pnpm --filter @sharedots/tui dev
```

**Keyboard Controls inside TUI:**
- **`1`–`5`** *(or **`F1`–`F5`** / **`Alt+1`–`5`** while typing)*:
  1. `1: Mesh / Onboarding` — Create a new room (prints QR + `sd_join_` code) or join an existing room
  2. `2: Daemon` — Inspect daemon status, PID, and start/restart worker
  3. `3: Fleet` — Live connected laptops, CPU cores, RAM, and tasks
  4. `4: Jobs` — Launch built-in compute presets (`Monte Carlo`, `Matrix Multiply`, `Stress`, etc.)
  5. `5: Logs` — Multi-stream console (`[A] ALL`, `[C] COORD`, `[D] DAEMON`, `[T] TASKS`, `/` regex filter, `Space` pause)
- **`w`**: Opens `http://localhost:3000/dashboard?room=...&token=...&coordinator=...` in Chrome with your room and secret already filled in!
- **`r`**: Instant peer refresh.
- **`?`**: Toggle keyboard help overlay.
- **`q`**: Opens Exit Dialog — press **`d`** to **detach** (keep worker running in background) or **`s`** to **stop & exit**.

### Method B: Using CLI Commands Directly
```powershell
# 1. Interactive wizard
sharedots up

# OR manually create + join + start:
sharedots room create --name my-mesh --coordinator http://127.0.0.1:4000
sharedots worker join <ROOM_ID> --coordinator http://127.0.0.1:4000 --token <ROOM_SECRET>
sharedots worker start --cpu-limit 75 --memory-limit 4096

# Manage background worker later:
sharedots worker status
sharedots worker logs
sharedots worker stop
```

### Connecting a Second / Remote Device
On Laptop #2 (Windows PowerShell or Linux/macOS Bash):
1. Click **`+ Add Server`** in the Web Dashboard (or copy the `sd_join_...` code from TUI Tab 1).
2. Run the 1-line installer command on Laptop #2, or run `sharedots join <sd_join_CODE>`.
3. Click the new laptop inside **Active servers** on the dashboard to inspect its dedicated **Node Info**, **CPU/RAM charts**, **Services**, and **Mesh Tasks**.

---

## 5. How to Use Each Section in the Web Dashboard

- **Overview (`Servers` -> `Overview`):**
  - **Node Info, CPU usage, RAM usage** for whichever connected server you selected.
  - **Integrated GPU (iGPU)**, **Dedicated GPU (dGPU)**, **Wi-Fi Speed (`TX`/`RX` + SSID/signal)**, and **Task Manager Hardware Counters** (CPU clock, processes, threads, OS handles, committed RAM, Disk R/W, uptime).
  - **Node Services & Process Inspector** (bottom panel): Switch between **Node Services**, **OS Processes**, and **Mesh Tasks**.
- **Processes / Firewall / DAG Topology (`Processes`, `Firewall / Mesh`, `DAG Topology`):**
  - Inspect room isolation, participating workers, task shard distribution, work-stealing assignments, and custom Python jobs submitted via **Job Shards** (`Job Studio`).
- **Reports & Bench (`Benchmarks`):**
  - View end-to-end recorded benchmark JSONs (`scripts/bench/results/`) comparing single-machine baseline vs distributed wall-clock + transfer overhead, and export **CSV / JSON**.
- **`>_ Logs`:**
  - Unified macOS-style live log viewer combining Coordinator logs, TUI logs (`~/.sharedots/tui-stream.jsonl`), and local `sharedots-daemon` output (`~/.sharedots/worker.log`), with `ALL | DAEMON | COORD | TASKS` filters and ANSI-stripped formatting.
- **Interactive mesh:**
  - Full-screen interactive 2D/3D compute topology canvas exploring rooms, clusters, kernels, and execution flows.
- **Notifications:**
  - High-signal alerts only (Coordinator disconnects, offline nodes, `>=92%` RAM/CPU guardrails, job completions/failures, security/settings changes) with 1-click jump links and toast mute toggle.
- **Resource Quota:**
  - Adjust safe `--cpu-limit`, `--memory-limit`, and `--cache-max-mb` CLI sliders and copy the ready-to-run worker command.
- **Account (`Security & 2FA` / `Sessions`):**
  - Enable/revoke TOTP Authenticator 2FA, regenerate single-use backup codes, verify email, and inspect/revoke active browser sessions.
- **Settings:**
  - Switch cleanly between **Local (`http://127.0.0.1:4000`)** and **Hosted (`https://sharedots.onrender.com`)**, copy/update Room Secret, and save/bookmark rooms to your Sharedots account.

---

## 6. Clean Shutdown & Daily Checks

- Always stop background workers cleanly when finished testing:
  ```powershell
  sharedots worker stop
  ```
- If older orphaned `sharedots-daemon.exe` processes were left behind from previous rooms, terminate them cleanly:
  ```powershell
  Get-Process sharedots-daemon -ErrorAction SilentlyContinue | Stop-Process
  ```
- Run the automated test verification suite anytime:
  ```powershell
  pnpm --filter @sharedots/protocol test
  pnpm --filter @sharedots/coordinator test
  pnpm --filter @sharedots/tui test
  pnpm --filter @sharedots/cli test
  pnpm --filter @sharedots/web-frontend test
  ```
