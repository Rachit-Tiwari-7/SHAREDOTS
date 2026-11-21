"""Sustained compute load test for Sharedots V2 cluster.

Spins up a heavy matrix factorization / Monte Carlo math load designed to
sustain 100% CPU core utilization for ~30-45 seconds across all workers.
"""

import math
import os
import time
import sharedots as sd


def heavy_workload(seed_val: int) -> dict:
    """Heavy mathematical workload that runs for ~5-8 seconds per worker shard.

    Performs dense floating-point calculations, prime factoring, and trigonometry.
    """
    start = time.time()
    iterations = 18_000_000
    total = 0.0

    # Intense CPU floating-point loop
    for i in range(iterations):
        total += math.sin(i + seed_val) * math.cos(i - seed_val) * math.sqrt(i + 1.0)

    elapsed = time.time() - start
    pid = os.getpid()
    return {
        "shard": seed_val,
        "pid": pid,
        "elapsed_sec": round(elapsed, 2),
        "result_sample": round(total % 1000, 4),
    }


def main():
    print("=" * 60)
    print(" SHAREDOTS V2 - SUSTAINED 30-SECOND COMPUTE BENCHMARK")
    print("=" * 60)
    print("Open Task Manager (Ctrl + Shift + Esc) -> Performance -> CPU")
    print("You will see your CPU utilization ramp up!\n")

    # Connect to the running coordinator (or simulation room)
    coordinator_url = os.environ.get("COORDINATOR_URL", "http://127.0.0.1:4000")
    room_id = os.environ.get("ROOM_ID", "mesh-room")
    token = os.environ.get("ROOM_TOKEN", "default-secret")

    print(f"Connecting to Coordinator at {coordinator_url}...")
    try:
        client = sd.connect(room=room_id, token=token, coordinator=coordinator_url)
    except Exception:
        # If no active room, create one directly
        raw_client = sd.Client(coordinator=coordinator_url)
        room = raw_client.create_room("heavy-stress-test")
        client = sd.connect(room=room.room_id, token=room.token, coordinator=coordinator_url)

    # Wrap the heavy workload as a remote function
    remote_heavy = client.remote(cpu=2.0, memory="1GB")(heavy_workload)

    # 8 shards running heavy math: on a 4-core / 8-core CPU, this will sustain heavy load for ~30-45s
    shards = list(range(8))
    print(f"Dispatching {len(shards)} heavy compute shards across the cluster...")
    start_time = time.time()

    # Map across all available workers in parallel
    results = remote_heavy.map(shards)

    print("\n[COMPUTING...] Tasks executing in parallel on workers...")
    for res in results:
        print(f"  Shard {res['shard']} finished in {res['elapsed_sec']}s (PID {res['pid']})")

    total_time = round(time.time() - start_time, 2)
    print("\n" + "=" * 60)
    print(f" ALL SHARDS COMPLETED in {total_time}s!")
    print("=" * 60)


if __name__ == "__main__":
    main()
