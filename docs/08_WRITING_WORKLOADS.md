# Writing Workloads for Sharedots

Arbitrary programs cannot be automatically parallelized. Sharedots workloads declare an explicit execution strategy and resource envelope via a versioned Job Specification (`specVersion: 1`).

## Job Specification Example
```json
{
  "specVersion": 1,
  "name": "matrix-computation",
  "runtime": "python",
  "execution": {
    "strategy": "task-parallel",
    "workers": "auto"
  },
  "resources": {
    "cpu": 2,
    "memory": "2GB",
    "gpu": "optional"
  },
  "timeoutSec": 300,
  "retry": {
    "maxAttempts": 3
  },
  "entrypoint": "task.py"
}
```

## Supported Execution Strategies
- **`remote`**: Runs a single self-contained Python task on one compatible worker.
- **`task-parallel`**: Partitions work into independent tasks (`tasks[]` or matrix row-block specs), distributes them across compatible workers, retries failures, recovers from worker loss, and aggregates results.
- **`data-parallel` / `model-parallel` / `pipeline-parallel`**: Declared in schema for forward compatibility; currently rejected cleanly with `NOT_IMPLEMENTED`.

## Task Execution Contract (Python Engine)
When a worker executes a Python task, it creates an isolated working directory and exposes:
- `SHAREDOTS_TASK_DIR`: Per-task isolated workspace.
- `SHAREDOTS_INPUT_DIR`: Directory containing downloaded task input artifacts (symlinks/copies from content-addressed worker cache).
- `SHAREDOTS_OUTPUT_PATH`: Path where the task writes its primary output file (`.npy`, `.json`, or binary).
- `SHAREDOTS_TASK_META`: Path to a JSON file describing task index, arguments, and artifact mappings.

Stdout and stderr are streamed live back to the Coordinator as `job.log` events.
