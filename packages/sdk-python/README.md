# Sharedots Python SDK (`sharedots`)

Universal Distributed Compute Network — Python SDK & Remote Execution Engine.

The Sharedots Python SDK provides an intuitive, high-performance distributed computing interface with zero-boilerplate remote function execution. It seamlessly connects with the native Sharedots Coordinator and Rust worker daemons over Tailscale mesh networks or local subnets.

---

## 🚀 Quickstart

### 1. Connect to a Compute Room

```python
import sharedots as sd

# Connect to an existing room (e.g. over Tailscale or localhost)
client = sd.Client(
    coordinator="http://100.82.14.30:4000",
    room_id="room-alpha-123",
    token="secret-token-xyz"
)

# Or create a new room directly:
room = client.create_room(name="my-mesh-room")
```

### 2. Distribute Functions with `@client.remote`

Decorate any Python function to execute across remote cluster nodes:

```python
import numpy as np
import sharedots as sd

client = sd.Client(coordinator="http://localhost:4000", room_id="room-1", token="secret")

@client.remote(cpu=2, memory="1GB", gpu=True)
def matrix_dot(a, b):
    # Runs remotely on a cluster worker node
    return np.dot(a, b)

# Dispatches task across the cluster and immediately returns a Future
future = matrix_dot(np.eye(100), np.eye(100))

# Await result
result = future.result(timeout=30)
print("Computed result:", result)
```

### 3. Parallel Sharded Batch Processing with `.map()`

Distribute array slices or parameter sweeps across all available worker nodes in a single job:

```python
@client.remote(cpu=1, memory="512MB")
def evaluate_trial(trial_id, parameter):
    import time
    # Simulate simulation / training trial
    return {"trial": trial_id, "score": parameter ** 2}

# Automatically shards tasks across all cluster workers in parallel:
trials = [(i, i * 0.1) for i in range(20)]
results = evaluate_trial.map(trials)

print("All trials completed:", results)
```

### 4. Gather Multiple Futures

```python
futures = [matrix_dot(A_i, B) for A_i in slices]
results = sd.gather(futures)
```

### 5. Local Debugging with `.local()`

Test functions locally in your process without sending them to the network:

```python
local_result = matrix_dot.local(np.eye(10), np.eye(10))
```

---

## 🔒 Security & Sandboxing

Unlike naive pickle RPC scripts, Sharedots executes remote functions inside:
1. Signed manifests verified by the Coordinator using **HMAC-SHA256**.
2. Sandboxed worker processes supervised by the **Rust Daemon** (`sharedots-daemon`) with scrubbed environment variables and process-tree watchdogs.
3. Content-addressed, SHA-256 verified chunked HTTP Range artifact caching.
