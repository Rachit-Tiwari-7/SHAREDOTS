# ==============================================================================
# SHAREDOTS (SHAREDOTS) — AUTONOMOUS MASTER BUILD PROMPT: TERMINAL UI (TUI)
# Interactive Terminal Suite with Tailscale Mesh Networking & Cluster Supervision
# ==============================================================================

You are acting as a principal distributed-systems engineer, staff frontend/TUI architect, networking specialist (Tailscale/WireGuard mesh), and systems engineer.

Your task is to autonomously build the **Sharedots Terminal User Interface (TUI)** (`apps/tui` and integrated into `sharedots tui` CLI).

The TUI transforms Sharedots from a command-line script runner into an immersive, state-of-the-art terminal operations cockpit. It solves the real-world friction of cross-network compute sharing: pairing remote machines across different WiFi networks/NATs using Tailscale mesh networking, tuning local worker hardware constraints on the fly, visualizing cluster health and task distribution across nodes in real-time, submitting distributed jobs via interactive wizards, and streaming live distributed logs.

Work autonomously. Inspect existing work in `packages/protocol`, `packages/sdk`, `packages/cli`, `apps/coordinator`, and `crates/sharedots-daemon`. Implement the TUI, write automated component tests, integrate it into the monorepo, and verify it with a complete end-to-end interactive simulation.

---

## 1. PRODUCT VISION & USER EXPERIENCE

When a developer runs:
```bash
sharedots tui
```
or launches the standalone binary, they enter a polished, high-density terminal dashboard (built with **Ink v5** and React 18) featuring full keyboard navigation, color-coded status badges, real-time resource dials, and multi-node coordination.

### Key Capabilities:
1. **Zero-Configuration Mesh Onboarding (Tailscale & QR Code)**:
   - Detects local Tailscale status (running, IP address, Tailnet MagicDNS).
   - If machines are on different networks, enables instant 1-click room pairing via Tailscale IPv6/IPv4 or generated terminal QR codes (`qrcode-terminal`) for remote machines.
   - Diagnoses connection path: Direct WireGuard peer-to-peer connection vs. DERP relay ping latency.
   - Falls back gracefully to local subnet LAN discovery or direct IP/domain if Tailscale is not used.
2. **Local Worker Daemon Control & Dynamic Resource Tuning**:
   - Supervise the local `sharedots-daemon` binary directly from the TUI (Start, Pause, Restart, Detach).
   - Interactive sliders to dynamically restrict or expand CPU cores (e.g., dial down to 4 cores while compiling code, or open up to all 16 cores overnight).
   - Memory ceiling allocation (RAM limit in GB/MB).
   - Dynamic toggles for hardware acceleration (CUDA / ROCm / Metal) and sandboxed execution runtimes (Python 3, Wasmtime WASI, Docker/Podman Container).
3. **Cluster & Fleet Topology View**:
   - Live visual matrix of every worker registered to the room.
   - Per-node cards showing: Hostname, Tailscale/Mesh IP, Round-trip latency, CPU/RAM/GPU load gauges, and status badges (`IDLE`, `BUSY`, `DRAINING`, `OFFLINE`).
   - Detailed inspection drawer showing hardware capabilities, active task reservations, and pinned interpreter paths.
4. **Interactive Job & Task Studio**:
   - Launch distributed compute jobs interactively without writing boilerplate scripts.
   - Built-in presets: Distributed Matrix Multiplication, Parameter Sweep / Map-Reduce, Scientific Python scripts, sandboxed WASM computation, and OCI container workloads.
   - Interactive task DAG visualizer: see row-blocks or tasks dispatched across Machine A, Machine B, and Machine C in real time with progress bars and transfer statistics.
5. **Unified Multi-Stream Log Console**:
   - Aggregated streaming logs from the coordinator, local daemon, and task execution runtimes.
   - Real-time filtering by log level (`INFO`, `WARN`, `ERROR`, `DEBUG`) and worker node.
   - Pause/resume autoscroll, search, and buffer export.

---

## 2. EXPLICIT TECHNOLOGY STACK

Use the following libraries and packages. Do not silently substitute alternatives.

| Package / Tool | Purpose & Responsibility |
|---|---|
| `ink` (v5.x) | React-based terminal UI renderer utilizing Yoga layout engine for terminal Flexbox layouts. |
| `react` (v18.x) | Component tree, lifecycle hooks (`useEffect`, `useState`, `useReducer`), custom context providers. |
| `ink-tab` / custom tabs | Clean keyboard-navigable view switching (Tabs 1 through 5). |
| `ink-text-input` | Interactive form inputs for room IDs, tokens, coordinator URLs, and job parameters. |
| `ink-select-input` | Dropdown and list selectors for runtimes, execution strategies, and presets. |
| `ink-spinner` | Animated terminal loading states during network handshakes and worker discovery. |
| `chalk` / `kleur` | High-contrast terminal styling (dark slate surfaces, cyan accents, emerald success, amber warning, rose error). |
| `qrcode-terminal` | ASCII QR code rendering inside the terminal for rapid mobile/remote machine room connection. |
| `tailscale` CLI & LocalAPI | Integration with local `tailscale status --json`, `tailscale ip -4`, `tailscale ping` to establish peer mesh. |
| `@sharedots/protocol` | Message schemas, capability models, and MessagePack codecs. |
| `@sharedots/sdk` | Coordinator client, room management, job handle event listeners, and artifact upload APIs. |
| `execa` / Node `child_process` | Asynchronous daemon supervisor, binary discovery, signal handling (`SIGTERM`, `SIGINT`). |
| `ink-testing-library` & `vitest` | Headless terminal unit and integration testing without spawning raw TTYs. |

---

## 3. ARCHITECTURE & MONOREPO INTEGRATION

### 3.1 Project Location
Implement the TUI within the monorepo at `apps/tui`:
```
apps/tui/
├── package.json
├── tsconfig.json
├── src/
│   ├── index.tsx                  # CLI entry point, terminal size check, alternate screen buffer
│   ├── app.tsx                    # Root React component, Global State, Layout & Navigation
│   ├── context/
│   │   ├── ClusterContext.tsx     # Coordinator WebSocket connection, room state, worker list
│   │   ├── DaemonContext.tsx      # Local daemon subprocess lifecycle, PID, resource dials
│   │   ├── TailscaleContext.tsx   # Tailscale network state, local Tailnet IP, peer ping health
│   │   └── LogContext.tsx         # Circular multi-stream log buffer (in-memory, up to 1000 lines)
│   ├── components/
│   │   ├── common/
│   │   │   ├── Header.tsx         # App brand, active room token, Tailnet status, clock
│   │   │   ├── Footer.tsx         # Keyboard shortcuts cheat-sheet, status ticker
│   │   │   ├── ProgressBar.tsx    # High-resolution ASCII/Unicode progress bars
│   │   │   ├── Gauge.tsx          # Resource utilization dials ([====    ] 45%)
│   │   │   └── Badge.tsx          # Status badges (ONLINE, BUSY, ERROR, MESH)
│   │   ├── tabs/
│   │   │   ├── OnboardingView.tsx # Mesh setup, Tailscale detection, QR code, Room Create/Join
│   │   │   ├── DaemonTunerView.tsx# Local worker governor, CPU slider, RAM ceiling, GPU toggle
│   │   │   ├── ClusterView.tsx    # Grid of worker cards, resource telemetry, node details
│   │   │   ├── JobStudioView.tsx  # Interactive job submission wizard & task DAG progress
│   │   │   └── LogStreamerView.tsx# Multi-channel colorized log stream with regex filtering
│   └── services/
│       ├── tailscale.ts           # Tailscale CLI wrapper (status, ip, ping, qr)
│       ├── daemon-process.ts      # Subprocess spawn, stdout/stderr parsing, IPC control
│       └── presets.ts             # Built-in compute job presets (NumPy matrix, WASM, Python)
└── test/
    ├── onboarding.test.tsx
    ├── daemon-tuner.test.tsx
    ├── cluster-view.test.tsx
    └── job-studio.test.tsx
```

### 3.2 Monorepo Workspace Integration
- Link `apps/tui` in root `pnpm-workspace.yaml`.
- Wire `apps/tui` to `@sharedots/protocol: workspace:*` and `@sharedots/sdk: workspace:*`.
- Expose `sharedots tui` in `packages/cli/src/index.ts` to dynamically launch the TUI bundle.

---

## 4. DETAILED SPECIFICATION FOR EACH VIEW

### TAB 1: MESH ONBOARDING & NETWORK PAIRING (`<OnboardingView />`)
- **Tailscale Detection**:
  - Executes `tailscale status --json` or probes the Tailscale LocalAPI socket (`/localapi/v0/status`).
  - If installed and connected: Displays Tailnet name, user account, local MagicDNS node name, and 100.x.y.z IP.
  - If installed but disconnected: Displays 1-click `tailscale up` prompt or QR code.
  - If not installed: Prompts optional Tailscale installation or switches to standard LAN / Coordinator IP mode with clear instructions.
- **Room Management**:
  - Option to **Host New Room**: Generates Room ID, displays HMAC room token, and automatically binds coordinator URL to the Tailscale IP (e.g. `http://100.82.14.30:4000`) so any Tailnet peer can connect without port forwarding.
  - Generates ASCII QR code using `qrcode-terminal` encoding the exact `sharedots worker join <ROOM_ID> --coordinator <TAILSCALE_URL> --token <TOKEN>` command.
  - Option to **Join Existing Room**: Interactive text inputs for Coordinator URL, Room ID, and Room Token with real-time handshake validation and ping test.
- **Mesh Peer Latency Health**:
  - Displays peer-to-peer latency table for all connected nodes.
  - Indicates connection mode: `DIRECT (P2P WireGuard)` vs. `RELAY (DERP)` with round-trip latency in ms.

### TAB 2: LOCAL DAEMON TUNER & SUPERVISOR (`<DaemonTunerView />`)
- **Lifecycle Management**:
  - Displays local daemon status: `STOPPED`, `SPAWNING`, `RUNNING (PID 18420)`, or `DETACHED`.
  - Action hotkeys: `[S]` Start, `[X]` Stop, `[R]` Restart, `[D]` Detach (keeps daemon running in background when TUI closes).
- **Interactive Resource Allocation Controls**:
  - **CPU Core Allocation**: Stepper control allowing user to increase/decrease dedicated CPU cores (1 to Max System Cores).
  - **Memory Ceiling**: Stepper control adjusting RAM limit in 512MB increments up to system total.
  - **Hardware Acceleration Switches**:
    - CUDA GPU toggle (probes `nvidia-smi` capability).
    - ROCm / Metal toggles for AMD / Apple Silicon.
  - **Runtime Backend Flags**:
    - Enable/disable Python 3 runtime executor.
    - Enable/disable Wasmtime WASI sandboxed executor.
    - Enable/disable OCI Container executor (Docker / Podman).
- Dynamic argument serialization passed to `sharedots-daemon`:
  `--cpu-limit <N> --memory-limit <MB> --coordinator <URL> --room-id <ID> --room-token <TOKEN> --cache-max-mb <MB>`

### TAB 3: CLUSTER TOPOLOGY & FLEET MONITOR (`<ClusterView />`)
- **Fleet Summary Bar**:
  - Total Nodes Connected | Total Available CPU Cores | Total Available RAM (GB) | GPU Accelerators Active.
- **Node Cards (Grid/List)**:
  - Each node rendered as a distinct terminal card with borders:
    ```
    ┌─ [● ONLINE] worker-node-charlie (100.94.12.5) ──────┐
    │ OS/Arch:   Linux x86_64        Latency: 18ms (DIRECT)│
    │ CPU:       [========        ] 8/16 Cores (50%)      │
    │ RAM:       [===========     ] 11.2/16.0 GB (70%)    │
    │ GPU:       NVIDIA RTX 4090 (24GB VRAM) [IDLE]       │
    │ Runtimes:  python 3.11, wasmtime-wasi, container     │
    │ Status:    ACTIVE (Executing Task #task-003)        │
    └─────────────────────────────────────────────────────┘
    ```
- **Live Updating**:
  - Subscribes to Coordinator WebSocket events (`worker_registered`, `worker_heartbeat`, `worker_left`, `task_started`, `task_completed`).
  - Offline nodes highlighted in red with grace-period countdown before removal.

### TAB 4: JOB & TASK STUDIO (`<JobStudioView />`)
- **Preset Selection Wizard**:
  - Preset 1: **Distributed Matrix Multiplication** (Configurable Matrix Dim N, splits into K row blocks across nodes, verifies `.npy` product).
  - Preset 2: **Monte Carlo Simulation / Parameter Sweep** (Distributes 10,000 parameter trials across available cores).
  - Preset 3: **Wasmtime WASI Sandboxed Compute** (Executes compiled `.wasm` bytecode across workers with CPU fuel limits).
  - Preset 4: **Custom Python Script** (User enters path to script and input dataset).
- **Task Dispatch DAG & Live Progress**:
  - Visual display of partitioned tasks:
    - Task 1 -> Machine A (100.82.14.30) [====================] 100% (Done in 1.2s)
    - Task 2 -> Machine B (100.94.12.5)  [============        ]  62% (Running)
    - Task 3 -> Machine C (100.77.8.91)  [====                ]  20% (Running)
  - Result Aggregation Summary: Live updates as tasks complete, displaying transfer throughput (MB/s), duration, and final result verification banner.

### TAB 5: MULTI-STREAM LOG STREAMER (`<LogStreamerView />`)
- Multi-source log routing into a synchronized, color-coded virtual terminal buffer.
- Filtering hotkeys:
  - `[A]` All Logs | `[C]` Coordinator Only | `[D]` Daemon Only | `[T]` Active Tasks Only.
  - `[L]` Filter by Log Level (`ALL`, `INFO`, `WARN`, `ERROR`).
  - `[/]` Search string / regex.
  - `[Space]` Pause / Resume auto-scrolling.

---

## 5. GLOBAL KEYBOARD NAVIGATION & UX GUIDELINES

The TUI must feel responsive, predictable, and clean:
- **Tab Switching**:
  - `1` or `F1`: Mesh & Onboarding
  - `2` or `F2`: Local Daemon Tuner
  - `3` or `F3`: Cluster Fleet Monitor
  - `4` or `F4`: Job Studio
  - `5` or `F5`: Log Streamer
  - `Tab` / `Shift+Tab`: Cycle through tabs sequentially.
- **Global Actions**:
  - `q` / `Ctrl+C`: Graceful shutdown dialog ("Stop daemon and exit" vs "Detach daemon and exit").
  - `?`: Toggle help & keyboard shortcut overlay.
  - `r`: Force instant refresh of all node metrics and health checks.
- **Terminal Sizing**:
  - Check `process.stdout.columns` and `process.stdout.rows`.
  - If terminal is smaller than 80x24: Render a polite, responsive warning:
    `"Terminal window too small (current: WxH, required: 80x24). Please resize your terminal."`
- **Clean Terminal Teardown**:
  - Enter alternate screen buffer (`\x1b[?1049h`) on mount; restore main screen (`\x1b[?1049l`) on exit.
  - Ensure cursor is restored (`\x1b[?25h`) and terminal state is never left corrupted.

---

## 6. IMPLEMENTATION MILESTONES & VERIFICATION PLAN

### Milestone 1: Workspace Scaffold & Layout Shell
- Create `apps/tui` with `package.json`, `tsconfig.json`, and dependencies.
- Implement `Header`, `Footer`, `Tabs`, and responsive alternate screen buffer lifecycle.
- Verify with `pnpm --filter @sharedots/tui build`.

### Milestone 2: Tailscale LocalAPI & Mesh Integration
- Implement `src/services/tailscale.ts` wrapping `tailscale status --json`, `tailscale ip -4`, and `tailscale ping`.
- Implement `<OnboardingView />` with instant room hosting, QR code output, and live peer latency table.
- Unit test with mocked Tailscale outputs (connected state, disconnected state, missing binary).

### Milestone 3: Local Daemon Supervision & Tuner
- Implement `src/services/daemon-process.ts` to locate `target/release/sharedots-daemon` (or debug/system PATH).
- Implement `<DaemonTunerView />` with reactive CPU, RAM, and runtime toggles.
- Verify process spawn, dynamic argument generation, and SIGTERM/SIGINT teardown.

### Milestone 4: Real-Time Cluster Observability
- Implement `ClusterContext` connecting via WebSocket to Coordinator using `@sharedots/protocol`.
- Implement `<ClusterView />` rendering high-density cards for connected workers, live load gauges, and status badges.
- Verify automatic card addition on `worker_registered` and removal on disconnect.

### Milestone 5: Job Studio & Task DAG Visualizer
- Implement `<JobStudioView />` with presets (NumPy matrix multiplication, WASM, parameter sweep).
- Connect to `@sharedots/sdk` to submit jobs and listen to `job.on("task_started")`, `job.on("progress")`, `job.on("task_completed")`.
- Render real-time progress bars and aggregation status.

### Milestone 6: Log Streamer & CLI Wiring
- Implement `<LogStreamerView />` with circular in-memory buffer, level filtering, and regex search.
- Wire `sharedots tui` command into `packages/cli`.
- Write headless UI integration tests using `ink-testing-library`.
- Run a live two-node demonstration test verifying full cluster onboarding, tuning, and task execution inside the TUI.

---

## 7. ACCEPTANCE CRITERIA
1. `pnpm --filter @sharedots/tui test` passes all component and service tests.
2. `sharedots tui` boots cleanly without flicker, displays the alternate screen, and responds instantaneously to keyboard input.
3. Tailscale status is accurately reflected, displaying Tailnet IP and peer mesh ping latencies.
4. Launching the local daemon from the TUI starts `sharedots-daemon` with the specified CPU/RAM limits, registers with the coordinator, and appears on the cluster fleet board.
5. Submitting a distributed job from the Job Studio dispatches tasks across workers, updates task progress bars in real time, and prints the verified output.
6. Pressing `q` or `Ctrl+C` cleans up subprocesses, restores terminal cursor and screen buffer, and exits cleanly with code 0.

Build the TUI completely, robustly, and with zero placeholders. Let's make Sharedots an absolute joy to operate!
