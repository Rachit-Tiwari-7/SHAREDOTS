# Getting Started

Simple step-by-step guide to run Sharedots locally (Coordinator + Worker/TUI + Dashboard + Auth Backend).

## 1. Prerequisites

- **Node.js 20+** and **pnpm**
- **Python 3.9+** with `numpy` (`pip install numpy`) for Python workloads
- **Rust stable (`cargo`)** *(optional — only needed to rebuild `crates/sharedots-daemon` from source; `@sharedots/cli` includes a Node worker fallback and prebuilt binary)*
- **MongoDB URI** *(optional — only needed for account login/2FA/saved rooms via `apps/web-backend`; `/login` includes a **Judge Bypass** button for quick evaluation, and `/dashboard` supports unauthenticated **Guest Demo** view unless `NEXT_PUBLIC_REQUIRE_AUTH=true`)*

---

## 2. Quick Setup Flow

```mermaid
flowchart LR
    A["1. pnpm install"] --> B["2. Start Coordinator (:4000)"]
    B --> C["3. Start Auth Backend (:8000)"]
    C --> D["4. Start Dashboard (:3000)"]
    D --> E["5. Launch TUI / Worker Node"]
```

### Install & Build Packages
```powershell
pnpm install
pnpm --filter @sharedots/protocol build
```

### Start Services (3 Terminals)

1. **Coordinator (`:4000`)** — mesh scheduling, rooms, and WebSocket hub:
   ```powershell
   pnpm coordinator:dev
   ```
2. **Auth & Account Backend (`:8000`)** — login, 2FA, sessions, saved rooms *(configure `apps/web-backend/.env` first)*:
   ```powershell
   pnpm --dir apps/web-backend dev
   ```
3. **Web Control Plane (`:3000`)** — landing page (`/`), RemoteDots AI guides (`/how-it-works`, `/animated-explainer`), installer downloads (`/#download`), dashboard, GPU/Wi-Fi graphs, live logs, 3D mesh:
   ```powershell
   pnpm --filter @sharedots/web-frontend dev
   ```
   Open `http://localhost:3000` (or `http://localhost:3000/dashboard`). Use `/login` to sign in or register + verify your account (or click **Judge Bypass** for immediate Judge preview without overriding real accounts).

---

## 3. Connect Your Machine & Run a Job

Launch the interactive **TUI**:
```powershell
$env:SHAREDOTS_COORDINATOR="http://127.0.0.1:4000"
pnpm --filter @sharedots/tui dev
```
Inside the TUI:
- Press **`1`–`5`** (or **`F1`–`F5`**) to switch views (`Onboarding`, `Daemon`, `Fleet`, `Jobs`, `Logs`).
- Press **`w`** at any time to open the Web Dashboard pre-connected to your active room & secret.
- Press **`q`** to cleanly detach the worker into the background (**`d`**) or stop it (**`s`**).

Or via CLI directly:
```powershell
sharedots room create --name my-mesh --coordinator http://127.0.0.1:4000
sharedots worker join <ROOM_ID> --coordinator http://127.0.0.1:4000 --token <ROOM_SECRET>
sharedots worker start --cpu-limit 75 --memory-limit 4096
sharedots run examples/hello-compute/main.py --partitions 4
```
