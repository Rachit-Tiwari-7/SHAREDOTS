#!/usr/bin/env python3
"""Sustained 30-Second Heavy Compute Load Simulation for Sharedots V2.

Boots a fresh Coordinator + 2 Worker Daemons and maps heavy mathematical workloads
across all CPU cores for ~25-35 seconds, producing visible sustained Task Manager spikes.
"""

import argparse
import json
import math
import os
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

REPO_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO_ROOT / "packages" / "sdk-python"))

import sharedots as sd


def get_free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def find_daemon_binary() -> Path:
    ext = ".exe" if os.name == "nt" else ""
    candidates = [
        REPO_ROOT / "target" / "release" / f"sharedots-daemon{ext}",
        REPO_ROOT / "target" / "debug" / f"sharedots-daemon{ext}",
    ]
    for c in candidates:
        if c.is_file():
            return c
    raise FileNotFoundError("sharedots-daemon binary not found. Run 'cargo build --release' first.")


def terminate_process(proc: subprocess.Popen, name: str, timeout: float = 5.0):
    if proc.poll() is not None:
        return
    print(f"[{name}] Terminating process PID {proc.pid}...")
    try:
        proc.terminate()
        proc.wait(timeout=timeout)
    except subprocess.TimeoutExpired:
        if os.name == "nt":
            subprocess.run(
                ["taskkill", "/F", "/T", "/PID", str(proc.pid)],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        else:
            proc.kill()
        proc.wait()


def wait_for_coordinator_health(url: str, timeout: float = 15.0) -> bool:
    start = time.time()
    while time.time() - start < timeout:
        try:
            req = urllib.request.Request(f"{url}/api/health", method="GET")
            with urllib.request.urlopen(req, timeout=1.0) as resp:
                if resp.status == 200:
                    data = json.loads(resp.read().decode("utf-8"))
                    if data.get("status") in ("ok", "healthy"):
                        return True
        except (urllib.error.URLError, TimeoutError, OSError):
            time.sleep(0.2)
    return False


def wait_for_workers(url: str, room_id: str, expected_count: int = 2, timeout: float = 20.0) -> list:
    start = time.time()
    while time.time() - start < timeout:
        try:
            req = urllib.request.Request(f"{url}/api/workers?roomId={room_id}", method="GET")
            with urllib.request.urlopen(req, timeout=1.0) as resp:
                if resp.status == 200:
                    body = json.loads(resp.read().decode("utf-8"))
                    workers = body.get("workers", [])
                    online = [w for w in workers if w.get("status") in ("online", "busy")]
                    if len(online) >= expected_count:
                        return online
        except (urllib.error.URLError, TimeoutError, OSError):
            pass
        time.sleep(0.3)
    return []


def heavy_math_workload(seed_val: int) -> dict:
    """Heavy computation running 70M iterations to sustain ~25-30 seconds of high CPU utilization."""
    import math
    import os
    import time
    t0 = time.time()
    total = 0.0
    for i in range(70_000_000):
        total += math.sin(i + seed_val) * math.cos(i - seed_val) * math.sqrt(i + 1.0)
    return {
        "shard": seed_val,
        "pid": os.getpid(),
        "elapsed_sec": round(time.time() - t0, 2),
        "val": round(total % 1000, 3),
    }


def main():
    port = get_free_port()
    coordinator_url = f"http://127.0.0.1:{port}"
    daemon_bin = find_daemon_binary()

    print("=" * 65)
    print(" SHAREDOTS V2 - SUSTAINED COMPUTE BENCHMARK (~30 SECONDS)")
    print("=" * 65)
    print(f"[Simulation] Coordinator Port: {port}")
    print(f"[Simulation] Daemon binary: {daemon_bin}")
    print("\n👉 OPEN TASK MANAGER NOW (Ctrl + Shift + Esc) -> Performance -> CPU")
    print("👉 Watch your CPU graph and worker process utilization climb!\n")

    sim_dir = Path(tempfile.mkdtemp(prefix="sharedots-heavy-"))
    coord_data_dir = sim_dir / "coordinator"
    w1_state = sim_dir / "w1-state"
    w1_work = sim_dir / "w1-work"
    w2_state = sim_dir / "w2-state"
    w2_work = sim_dir / "w2-work"
    for d in (coord_data_dir, w1_state, w1_work, w2_state, w2_work):
        d.mkdir(parents=True, exist_ok=True)

    coord_proc = None
    w1_proc = None
    w2_proc = None

    try:
        # Step 1: Launch Coordinator
        print(f"[1/4] Starting Coordinator on {coordinator_url}...")
        coord_env = os.environ.copy()
        coord_env.update(
            {
                "HOST": "127.0.0.1",
                "PORT": str(port),
                "SHAREDOTS_DATA_DIR": str(coord_data_dir),
                "SHAREDOTS_HEARTBEAT_TIMEOUT_MS": "15000",
                "LOG_LEVEL": "warn",
            }
        )
        coord_log = open(sim_dir / "coordinator.log", "w", encoding="utf-8")
        coord_js = REPO_ROOT / "apps" / "coordinator" / "dist" / "index.js"

        coord_proc = subprocess.Popen(
            ["node", str(coord_js)],
            env=coord_env,
            stdout=coord_log,
            stderr=subprocess.STDOUT,
        )

        if not wait_for_coordinator_health(coordinator_url, timeout=12.0):
            raise RuntimeError(f"Coordinator failed to report healthy on {coordinator_url}")
        print("  ✓ Coordinator is healthy!")

        # Step 2: Create room via Python SDK
        print("[2/4] Creating Compute Room...")
        client = sd.Client(coordinator=coordinator_url)
        room = client.create_room("heavy-stress-room")
        room_id = room.room_id
        room_token = room.token
        print(f"  ✓ Room created: {room_id}")

        # Step 3: Spawn 2 Rust worker daemons
        print("[3/4] Spawning 2 Rust Worker Daemons...")
        w1_log = open(sim_dir / "worker1.log", "w", encoding="utf-8")
        w2_log = open(sim_dir / "worker2.log", "w", encoding="utf-8")

        w1_args = [
            str(daemon_bin),
            "--coordinator", coordinator_url,
            "--room-id", room_id,
            "--token", room_token,
            "--worker-id", "worker-sim-1",
            "--state-dir", str(w1_state.resolve()),
            "--work-dir", str(w1_work.resolve()),
            "--heartbeat-interval-sec", "2",
        ]
        w2_args = [
            str(daemon_bin),
            "--coordinator", coordinator_url,
            "--room-id", room_id,
            "--token", room_token,
            "--worker-id", "worker-sim-2",
            "--state-dir", str(w2_state.resolve()),
            "--work-dir", str(w2_work.resolve()),
            "--heartbeat-interval-sec", "2",
        ]

        w1_proc = subprocess.Popen(w1_args, stdout=w1_log, stderr=subprocess.STDOUT)
        w2_proc = subprocess.Popen(w2_args, stdout=w2_log, stderr=subprocess.STDOUT)

        # Step 4: Wait for workers online
        print("  Waiting for both workers to register online...")
        online_workers = wait_for_workers(coordinator_url, room_id, expected_count=2, timeout=15.0)
        if len(online_workers) < 2:
            raise RuntimeError(f"Expected 2 online workers, found {len(online_workers)}")
        for w in online_workers:
            print(f"  ✓ {w.get('workerId')} registered online")

        # Step 5: Dispatch Heavy Mathematical Workload
        print("\n[4/4] 🚀 DISPATCHING 8 HEAVY COMPUTE SHARDS TO CLUSTER...")
        print(">>> WATCH TASK MANAGER: YOUR CPU CORES ARE RUNNING AT FULL TILT NOW! <<<\n")

        # Bind remote function to client
        remote_heavy = client.remote(cpu=2, memory="1GB")(heavy_math_workload)

        t_start = time.time()
        # 8 shards distributed across 2 workers
        shards = list(range(8))
        print("[Simulation] Shards dispatched in parallel. Gathering results across workers...")
        results = remote_heavy.map(shards, timeout=60.0)

        for res in results:
            print(f"  ✔ Shard {res['shard']} finished in {res['elapsed_sec']}s on worker PID {res['pid']}")

        total_sec = round(time.time() - t_start, 2)
        print("\n" + "=" * 65)
        print(f" [SUCCESS] All 8 shards completed across cluster in {total_sec} seconds!")
        print("=" * 65)

    finally:
        print("\n[Simulation] Cleaning up child processes...")
        if w1_proc:
            terminate_process(w1_proc, "Worker 1")
        if w2_proc:
            terminate_process(w2_proc, "Worker 2")
        if coord_proc:
            terminate_process(coord_proc, "Coordinator")
        shutil.rmtree(sim_dir, ignore_errors=True)
        print("[Simulation] Cleanup complete.")


if __name__ == "__main__":
    main()
