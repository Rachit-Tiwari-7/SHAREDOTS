#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT"

E2E_PORT="${E2E_PORT:-4199}"
COORDINATOR_URL="http://127.0.0.1:${E2E_PORT}"
TMP_DIR="${REPO_ROOT}/.e2e-tmp"
COORD_DIR="${TMP_DIR}/coordinator"
W1_STATE="${TMP_DIR}/w1-state"
W1_WORK="${TMP_DIR}/w1-work"
W2_STATE="${TMP_DIR}/w2-state"
W2_WORK="${TMP_DIR}/w2-work"

COORD_PID=""
W1_PID=""
W2_PID=""

kill_pid_safe() {
  local pid="$1"
  if [[ -n "$pid" ]]; then
    kill -9 "$pid" 2>/dev/null || true
  fi
}

cleanup() {
  local exit_code=$?
  if [[ "$exit_code" -ne 0 ]]; then
    echo "--- COORDINATOR LOG ---"
    cat "${TMP_DIR}/coordinator.log" 2>/dev/null || true
    echo "--- WORKER 1 LOG ---"
    cat "${TMP_DIR}/worker1.log" 2>/dev/null || true
    echo "--- WORKER 2 LOG ---"
    cat "${TMP_DIR}/worker2.log" 2>/dev/null || true
  fi
  echo "[e2e] Cleaning up background processes..."
  kill_pid_safe "$W1_PID"
  kill_pid_safe "$W2_PID"
  kill_pid_safe "$COORD_PID"
  if [[ -f "${W1_STATE}/daemon.pid" ]]; then
    node -e "try { process.kill(Number(require('fs').readFileSync(process.argv[1],'utf8').trim()), 'SIGKILL'); } catch {}" "${W1_STATE}/daemon.pid" 2>/dev/null || true
  fi
  if [[ -f "${W2_STATE}/daemon.pid" ]]; then
    node -e "try { process.kill(Number(require('fs').readFileSync(process.argv[1],'utf8').trim()), 'SIGKILL'); } catch {}" "${W2_STATE}/daemon.pid" 2>/dev/null || true
  fi
  rm -rf "$TMP_DIR"
  echo "[e2e] Cleanup complete (exit_code=${exit_code})."
  exit "$exit_code"
}
trap cleanup EXIT INT TERM

rm -rf "$TMP_DIR"
mkdir -p "$COORD_DIR" "$W1_STATE" "$W1_WORK" "$W2_STATE" "$W2_WORK"

# Locate Rust daemon binary (prefer release, fall back to debug)
DAEMON_BIN=""
for candidate in \
  "${REPO_ROOT}/target/release/sharedots-daemon.exe" \
  "${REPO_ROOT}/target/release/sharedots-daemon" \
  "${REPO_ROOT}/target/debug/sharedots-daemon.exe" \
  "${REPO_ROOT}/target/debug/sharedots-daemon"; do
  if [[ -x "$candidate" || -f "$candidate" ]]; then
    DAEMON_BIN="$candidate"
    break
  fi
done

if [[ -z "$DAEMON_BIN" ]]; then
  echo "[e2e] Building sharedots-daemon..."
  cargo build --release --manifest-path "${REPO_ROOT}/Cargo.toml"
  if [[ -f "${REPO_ROOT}/target/release/sharedots-daemon.exe" ]]; then
    DAEMON_BIN="${REPO_ROOT}/target/release/sharedots-daemon.exe"
  else
    DAEMON_BIN="${REPO_ROOT}/target/release/sharedots-daemon"
  fi
fi

echo "[e2e] Using daemon binary: ${DAEMON_BIN}"

# 1. Start Coordinator on clean port and fresh SQLite database
echo "[e2e] Step 1: Starting Coordinator on ${COORDINATOR_URL}..."
HOST="127.0.0.1" \
PORT="${E2E_PORT}" \
SHAREDOTS_DATA_DIR="${COORD_DIR}" \
SHAREDOTS_BENCH_DIR="${REPO_ROOT}/scripts/bench/results" \
SHAREDOTS_HEARTBEAT_TIMEOUT_MS="4000" \
LOG_LEVEL="info" \
node "${REPO_ROOT}/apps/coordinator/dist/index.js" > "${TMP_DIR}/coordinator.log" 2>&1 &
COORD_PID=$!

# Wait for Coordinator health
for i in $(seq 1 40); do
  if node -e "fetch('${COORDINATOR_URL}/api/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"; then
    break
  fi
  if [[ "$i" -eq 40 ]]; then
    echo "[e2e] ERROR: Coordinator failed to become healthy"
    cat "${TMP_DIR}/coordinator.log"
    exit 1
  fi
  sleep 0.25
done
echo "[e2e] Coordinator is healthy."

# 2. Create a Room via CLI
echo "[e2e] Step 2: Creating room via Sharedots CLI..."
ROOM_JSON="$(node "${REPO_ROOT}/packages/cli/dist/index.js" room create --coordinator "${COORDINATOR_URL}" --name "e2e-room" --json)"
ROOM_ID="$(node -e "const d = JSON.parse(process.argv[1]); console.log(d.roomId)" "$ROOM_JSON")"
ROOM_SECRET="$(node -e "const d = JSON.parse(process.argv[1]); console.log(d.secret)" "$ROOM_JSON")"
echo "[e2e] Created room ${ROOM_ID}"

# 3. Start two separate Rust worker daemons with isolated state/work dirs & resource limits
echo "[e2e] Step 3: Starting 2 independent Rust worker daemons..."
"$DAEMON_BIN" \
  --coordinator "${COORDINATOR_URL}" \
  --room-id "${ROOM_ID}" \
  --token "${ROOM_SECRET}" \
  --worker-id "worker-e2e-1" \
  --state-dir "${W1_STATE}" \
  --work-dir "${W1_WORK}" \
  --cpu-limit 50 \
  --memory-limit 4096 \
  --heartbeat-interval-sec 2 > "${TMP_DIR}/worker1.log" 2>&1 &
W1_PID=$!

"$DAEMON_BIN" \
  --coordinator "${COORDINATOR_URL}" \
  --room-id "${ROOM_ID}" \
  --token "${ROOM_SECRET}" \
  --worker-id "worker-e2e-2" \
  --state-dir "${W2_STATE}" \
  --work-dir "${W2_WORK}" \
  --cpu-limit 50 \
  --memory-limit 4096 \
  --heartbeat-interval-sec 2 > "${TMP_DIR}/worker2.log" 2>&1 &
W2_PID=$!

# Wait for both workers to register with genuine hardware discovery & python runtime
echo "[e2e] Waiting for both workers to register and advertise 'python' runtime..."
node -e "
const url = '${COORDINATOR_URL}/api/workers?roomId=${ROOM_ID}';
(async () => {
  const deadline = Date.now() + 20000;
  while (Date.now() < deadline) {
    const res = await fetch(url);
    const data = await res.json();
    const online = (data.workers || []).filter(w => w.status !== 'offline');
    if (online.length >= 2) {
      for (const w of online) {
        if (!w.capabilities.cpu.cores || w.capabilities.cpu.cores < 1) {
          throw new Error('Invalid CPU discovery for ' + w.workerId);
        }
        if (!w.capabilities.memory.total || w.capabilities.memory.total <= 0) {
          throw new Error('Invalid RAM discovery for ' + w.workerId);
        }
        if (!w.capabilities.supportedRuntimes.includes('python')) {
          throw new Error('Worker ' + w.workerId + ' did not advertise python runtime');
        }
        console.log('[e2e] Registered ' + w.workerId + ': host=' + w.capabilities.hostname + ' os=' + w.capabilities.operatingSystem + '/' + w.capabilities.architecture + ' cores=' + w.capabilities.cpu.cores + ' runtimes=' + w.capabilities.supportedRuntimes.join(',') + ' gpus=' + w.capabilities.gpus.length);
      }
      process.exit(0);
    }
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error('Timed out waiting for 2 online workers');
})().catch(e => { console.error(e); process.exit(1); });
"

# 4. Run 2048x2048 float32 distributed matrix multiplication across both workers + benchmark report
echo "[e2e] Step 4: Running 2048x2048 float32 distributed matrix multiplication..."
node "${REPO_ROOT}/examples/matrix-multiplication/run.mjs" \
  --coordinator "${COORDINATOR_URL}" \
  --room "${ROOM_ID}" \
  --token "${ROOM_SECRET}" \
  --size 2048 \
  --partitions 4 \
  --bench-dir "${REPO_ROOT}/scripts/bench/results" \
  --require-multi-worker

# 5. Verify Coordinator /api/benchmarks returns real recorded benchmark
echo "[e2e] Step 5: Verifying real benchmark report via Coordinator API..."
node -e "
(async () => {
  const res = await fetch('${COORDINATOR_URL}/api/benchmarks');
  const data = await res.json();
  if (!data.benchmarks || data.benchmarks.length === 0) {
    throw new Error('Expected at least 1 benchmark report from /api/benchmarks');
  }
  const latest = data.benchmarks[0];
  if (!latest.verifiedAccurate || latest.matrixSize !== 2048) {
    throw new Error('Latest benchmark report failed validation: ' + JSON.stringify(latest));
  }
  console.log('[e2e] Benchmark API verified: file=' + latest.file + ' speedup=' + latest.speedup + 'x');
})().catch(e => { console.error(e); process.exit(1); });
"

# 6. Worker-loss recovery test (SIGKILL worker-e2e-2 mid-execution)
echo "[e2e] Step 6: Running mid-execution SIGKILL worker-loss recovery test..."
W2_OS_PID="$(cat "${W2_STATE}/daemon.pid")"
echo "[e2e] Target victim worker-e2e-2 OS PID: ${W2_OS_PID}"
node "${REPO_ROOT}/examples/parallel-processing/worker_loss_test.mjs" \
  --coordinator "${COORDINATOR_URL}" \
  --room "${ROOM_ID}" \
  --token "${ROOM_SECRET}" \
  --kill-pid "${W2_OS_PID}" \
  --kill-worker-id "worker-e2e-2"

# 7. Verify Coordinator marked worker-e2e-2 offline and released all reservations
echo "[e2e] Step 7: Verifying final coordinator state & reservation release..."
node -e "
(async () => {
  const ovRes = await fetch('${COORDINATOR_URL}/api/overview');
  const ov = await ovRes.json();
  if (ov.reservedCpu !== 0 || ov.reservedMemoryBytes !== 0) {
    throw new Error('Leaked reservations detected: ' + JSON.stringify(ov));
  }
  const wRes = await fetch('${COORDINATOR_URL}/api/workers/worker-e2e-2');
  const w2 = await wRes.json();
  if (w2.status !== 'offline') {
    throw new Error('Expected worker-e2e-2 to be offline after SIGKILL, got ' + w2.status);
  }
  console.log('[e2e] Recovery state verified: reservedCpu=0, worker-e2e-2=offline, jobs.completed=' + ov.jobs.completed);
})().catch(e => { console.error(e); process.exit(1); });
"

# 8. Sandboxed WebAssembly / Wasmtime execution on surviving worker-e2e-1
echo "[e2e] Step 8: Running sandboxed WebAssembly (Wasmtime WASI) job on surviving worker..."
node "${REPO_ROOT}/examples/wasm-compute/run.mjs" \
  --coordinator "${COORDINATOR_URL}" \
  --room "${ROOM_ID}" \
  --token "${ROOM_SECRET}"

echo "================================================================"
echo "[e2e] ALL SHAREDOTS END-TO-END ACCEPTANCE CHECKS PASSED!"
echo "================================================================"
