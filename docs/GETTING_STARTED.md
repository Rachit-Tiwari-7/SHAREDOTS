# Getting Started

## Prerequisites
- Node.js 20+ and `pnpm`
- Rust toolchain (`rustc` + `cargo`)
- Python 3 with `numpy` installed (`pip install numpy`)

## Build Everything
```bash
pnpm install
pnpm -r build
cargo build --release --manifest-path Cargo.toml
```

## Run Locally (Coordinator + Workers + Dashboard)
1. **Start the Coordinator**:
   ```bash
   pnpm coordinator:start
   ```
   The Coordinator listens on `http://localhost:4000` (REST + `/ws` WebSocket) by default.

2. **Create a Room**:
   ```bash
   pnpm --filter @sharedots/cli exec sharedots room create --coordinator http://localhost:4000
   ```
   Save the printed `ROOM_ID` and `ROOM_SECRET`.

3. **Join & Start Workers**:
   ```bash
   sharedots worker join <ROOM_ID> --coordinator http://localhost:4000 --token <ROOM_SECRET>
   sharedots worker start --cpu-limit 50 --memory-limit 4096
   ```

4. **Submit a Job** (CLI or SDK):
   ```bash
   sharedots job submit examples/hello-compute/job.json
   ```

5. **Open the Real-Time Dashboard**:
   ```bash
   pnpm dashboard:dev
   ```
   Visit `http://localhost:3000`.

## Run End-to-End Acceptance Suite
```bash
./scripts/e2e.sh
```
