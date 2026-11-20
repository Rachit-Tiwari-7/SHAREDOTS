#!/usr/bin/env python3
"""Sharedots Python Remote Decorator Example.

Demonstrates seamless remote execution and distributed task sharding across
cluster nodes using @client.remote.
"""

import os
import sys
from pathlib import Path

# Add sdk-python to sys.path so demo runs directly from repository
repo_root = Path(__file__).resolve().parent.parent.parent
sdk_path = repo_root / "packages" / "sdk-python"
if str(sdk_path) not in sys.path:
    sys.path.insert(0, str(sdk_path))

import numpy as np
import sharedots as sd


def main():
    coordinator_url = os.environ.get("SHAREDOTS_COORDINATOR", "http://127.0.0.1:4000")
    room_id = os.environ.get("SHAREDOTS_ROOM_ID")
    token = os.environ.get("SHAREDOTS_TOKEN")

    print("=" * 70)
    print("  SHAREDOTS REMOTE PYTHON DECORATOR DEMO")
    print(f"  Coordinator: {coordinator_url}")
    print("=" * 70)

    client = sd.Client(coordinator=coordinator_url, room_id=room_id, token=token)

    # 1. Connect or create a compute room
    try:
        if not client.active_room:
            print("\n[1/4] Connecting to coordinator & creating room...")
            room = client.create_room(name="decorator-demo-room")
            print(f"  ✔ Created Room: {room.room_id}")
            print(f"  ✔ Room Secret:  {room.token}")
        else:
            print(f"\n[1/4] Connected to Room: {client.active_room.room_id}")
        coordinator_available = True
    except sd.SharedotsError as e:
        print(f"\n[1/4] Coordinator not running at {coordinator_url}.")
        print("  ℹ Start the coordinator with: pnpm coordinator:dev")
        print("  ℹ Running in offline demonstration mode (testing local function execution and serialization).")
        # Assign mock room for demonstration of decorators and local execution
        client.active_room = sd.Room(coordinator_url, "demo-room", "demo-token")
        coordinator_available = False

    # 2. Define remote functions using @client.remote
    print("\n[2/4] Defining distributed functions with @client.remote...")

    @client.remote(cpu=2, memory="1GB", gpu=False)
    def compute_matrix_features(matrix, scale_factor=1.0):
        """Simulates heavy numerical processing on a worker node."""
        import numpy as np
        norm = float(np.linalg.norm(matrix))
        mean = float(np.mean(matrix))
        scaled = (matrix * scale_factor).tolist()
        return {
            "norm": norm,
            "mean": mean,
            "shape": list(matrix.shape),
            "scaled_sum": float(np.sum(scaled)),
        }

    @client.remote(cpu=1, memory="512MB")
    def monte_carlo_pi(samples=100_000, seed=42):
        """Estimates Pi using Monte Carlo trials on a worker node."""
        import numpy as np
        rng = np.random.default_rng(seed)
        x = rng.uniform(-1.0, 1.0, samples)
        y = rng.uniform(-1.0, 1.0, samples)
        inside = np.sum(x**2 + y**2 <= 1.0)
        pi_est = 4.0 * inside / samples
        return {"samples": samples, "pi_est": float(pi_est)}

    # 3. Test local execution (zero network overhead, instant debugging)
    print("\n[3/4] Testing local execution mode via .local()...")
    local_test = compute_matrix_features.local(np.ones((4, 4)), scale_factor=2.0)
    print(f"  ✔ Local execution verified: norm={local_test['norm']:.2f}, sum={local_test['scaled_sum']}")

    # 4. Check for connected workers before remote dispatch
    if not coordinator_available:
        print("\n[4/4] Coordinator offline. Demonstrating Monte Carlo trial via .local()...")
        mc_res = monte_carlo_pi.local(samples=50_000, seed=123)
        print(f"  ✔ Local Monte Carlo estimated Pi = {mc_res['pi_est']:.5f}")
        print("\n  ✔ Local decorator definition and execution verified successfully!")
        return

    workers = client.active_room.list_workers()
    online_workers = [w for w in workers if w.get("status") != "offline"]
    print(f"\n[4/4] Cluster status: {len(online_workers)} worker(s) online in room.")

    if not online_workers:
        print("  ℹ No worker nodes are currently online in this room.")
        print("  ℹ To run remotely across your cluster:")
        print(f"      sharedots worker join {client.active_room.room_id} --token {client.active_room.token}")
        print("      sharedots worker start")
        print("\n  ✔ Local decorator definition and serialization verified successfully!")
        return

    # Dispatch remote task across worker nodes
    print("  Dispatching remote matrix feature task to cluster...")
    future = compute_matrix_features(np.random.randn(50, 50), scale_factor=1.5)
    print(f"  ✔ Job submitted: {future.job_id} (Status: {future.status})")

    result = future.result(timeout=60)
    print(f"  ✔ Remote execution completed: {result}")

    # Dispatch parallel batch mapping across cluster
    print("\n  Dispatching parallel Monte Carlo parameter sweep via .map()...")
    seeds = [(50_000, 1000 + i * 17) for i in range(4)]
    batch_results = monte_carlo_pi.map(seeds, timeout=60)
    print("  ✔ Parallel batch results received:")
    for i, res in enumerate(batch_results):
        print(f"    Shard #{i + 1}: Pi estimate = {res['pi_est']:.5f} ({res['samples']} samples)")


if __name__ == "__main__":
    main()
