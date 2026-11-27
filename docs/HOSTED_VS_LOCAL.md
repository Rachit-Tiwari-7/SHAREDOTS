# Hosted (`Render`) vs Local Coordinator (`:4000`)

Explains why `https://sharedots.onrender.com` drops connected workers after container restarts/idle periods and how to fix it both locally and in production.

---

## Why Connected Laptops Disappear on Hosted Render

```mermaid
sequenceDiagram
    participant L as Laptop Daemon (PID)
    participant R as Render Coordinator (sharedots.onrender.com)
    participant DB as Container Disk (Ephemeral SQLite)
    participant W as Web Dashboard (:3000)

    L->>R: Create room-ac73e8f1 + Register Laptop
    R->>DB: Store room & worker in SQLite
    W->>R: Poll /api/workers -> Shows "Mausam Online"

    Note over R,DB: Render restarts / spins down container
    DB--xR: Container filesystem wiped (0 rooms, 0 workers)

    L->>R: Reconnect WS to room-ac73e8f1
    R--xL: Reject WS (room-ac73e8f1 no longer exists in DB)
    W->>R: Poll /api/workers -> Returns [] ("No node connected")
```

### Root Cause
- The Coordinator stores rooms, worker registrations, jobs, and artifact metadata in **embedded SQLite** (`better-sqlite3`).
- On hosted **Render free/ephemeral instances without a Persistent Disk**, every spin-down, redeploy, or container restart **resets the container filesystem**, deleting active rooms (`rooms: []`) and connected workers (`workers: []`).
- Because your worker daemon remembers the old `roomId` (e.g., `room-ac73e8f1`), its exponential-backoff reconnect loop fails against the newly reset server until a new room is created.
- Similarly, older Render deployments may not yet include newer coordinator endpoints such as `/api/daemon-logs` until redeployed.

---

## Solution A: Reliable Local Coordinator (Recommended for Testing & LAN)

Run `apps/coordinator` locally so SQLite persists on your own machine (`:4000`) with zero unexpected resets or cold starts:

1. Clean up any older stuck daemons trying to reconnect to dead rooms:
   ```powershell
   Get-Process sharedots-daemon -ErrorAction SilentlyContinue | Stop-Process
   ```
2. Start Local Coordinator (Terminal 1):
   ```powershell
   pnpm coordinator:dev
   ```
3. Launch the TUI pointed at Local Coordinator (Terminal 2):
   ```powershell
   $env:SHAREDOTS_COORDINATOR="http://127.0.0.1:4000"
   pnpm --filter @sharedots/tui dev
   ```
4. Press **`w`** inside the TUI, or go to Web Dashboard **Settings** and click **Use Local (:4000)**.

---

## Solution B: Production / Render Deployment Fix

To keep the hosted Coordinator (`sharedots.onrender.com`) stable across restarts without losing rooms or workers:
1. **Attach a Render Persistent Disk** (e.g., mounted at `/data`) and set `SHAREDOTS_DATA_DIR=/data/coordinator` so `<SHAREDOTS_DATA_DIR>/coordinator.db` (SQLite) and uploaded artifacts persist across restarts.
2. **Disable auto-sleep** (use an always-on instance tier) so WebSocket worker heartbeats do not drop mid-job due to idle container suspension.
3. **Redeploy Coordinator** from the latest repository build so newer routes (`/api/daemon-logs` and extended `systemTelemetry` forwarding) are live.
4. *(Optional multi-laptop LAN/Internet alternative)* Share local port `4000` over **Tailscale** or a reverse tunnel (e.g., `cloudflared`) to keep SQLite state local on your host while allowing remote laptops to join directly.
