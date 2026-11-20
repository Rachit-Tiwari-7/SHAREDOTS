# Sharedots Python Remote Decorator Example

This example demonstrates how to use the `@client.remote` decorator to distribute functions across your physical machines and GPUs with zero boilerplate.

---

## 🏃 Running the Demo

Ensure the coordinator is running:
```bash
# In terminal 1:
pnpm coordinator:dev
```

Optionally start a worker daemon:
```bash
# In terminal 2:
sharedots worker start
```

Run the demo script:
```bash
# In terminal 3:
python examples/remote-decorator/demo.py
```

---

## 💡 Code Overview

```python
import sharedots as sd

client = sd.Client(coordinator="http://localhost:4000")
room = client.create_room()

@client.remote(cpu=2, memory="1GB", gpu=True)
def heavy_task(data, multiplier=1.0):
    return data * multiplier

# 1. Asynchronous remote dispatch -> returns SharedotsFuture
future = heavy_task([1, 2, 3, 4], multiplier=3.0)
print(future.result())  # [3, 6, 9, 12]

# 2. Parallel sharded batch dispatch across all nodes
results = heavy_task.map([[1, 2], [3, 4], [5, 6]])
print(results)  # [[1, 2], [3, 4], [5, 6]]

# 3. Local execution (runs in process without network for testing)
local_val = heavy_task.local([1, 2])
```
