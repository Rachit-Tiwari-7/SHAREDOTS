# Resource-Aware Scheduling

The Scheduler (`apps/coordinator/src/scheduler/`) is an independent module with pure selection logic (`select(task, workers)`) plus a reservation ledger.

## Eligibility Filtering
A worker is eligible for a task only if ALL of the following hold:
1. **Online status**: Worker status is `online` (or `busy` with remaining unreserved capacity) and heartbeat is fresh.
2. **Runtime compatibility**: `worker.supportedRuntimes` includes `task.runtime` (e.g., `"python"`).
3. **CPU capacity**: Respecting the worker's user-configured CPU contribution cap (`--cpu-limit`), `effectiveCpu - reservedCpu >= task.resources.cpu`.
4. **Memory capacity**: Respecting `--memory-limit` and live available memory, `effectiveMemoryBytes - reservedMemoryBytes >= task.resources.memoryBytes`.
5. **GPU requirements**:
   - `"none"` / omitted: any worker qualifies.
   - `"optional"`: any worker qualifies; workers with compatible free GPUs get a slight preference when GPU acceleration is requested.
   - `"required"`: worker must have `gpuEnabled === true`, at least one free GPU (`availableGpus - reservedGpus >= 1`), matching backend (e.g. `cuda`), and sufficient VRAM if requested.

## Scoring & Tie-Breaking
Eligible workers are scored using:
- Normalized free CPU and free memory ratio (prefer least-loaded / highest headroom workers for spreading parallel tasks).
- Historical reliability penalty: `failureRate = failedTasks / max(1, totalTasks)`.
- Network/heartbeat freshness score (lower heartbeat jitter/latency preferred).
- Priority alignment.
- **Deterministic Tie-Breaker**: Lexicographical sort by `workerId` ascending so scheduling decisions are 100% reproducible in tests.

## Reservation Lifecycle
- **Reserve**: Immediately upon `task.assign`, the scheduler records `{ taskId, workerId, cpu, memoryBytes, gpus }` in the reservation ledger. Declared capacity is never overcommitted.
- **Release**: Reservations are released atomically upon `task.completed`, `task.failed`, `job.cancel`, or worker heartbeat timeout / WebSocket disconnect.
- **Reassignment**: On worker loss, active tasks assigned to that worker are returned to the pending queue (if `attempts < maxAttempts`) and immediately re-scheduled on surviving workers.

## Dynamic Work-Stealing & Lease Watchdog
- **Work-Stealing & Guided Micro-Chunking (`apps/coordinator/src/scheduler/work-stealing.ts`)**: Splits workloads cleanly using guided/factor sizing so faster heterogeneous workers (e.g., high-core or GPU nodes) continuously pull (`task.pull`) remaining micro-chunks without stalling behind slower nodes.
- **Anti-Hoarding & Lease Expiration (`maxExpiresAt`)**: Tasks hold bounded leases tracked by the Lease Watchdog; continuous worker heartbeats without task progress cannot renew leases indefinitely past `maxExpiresAt`, allowing responsive workers to reclaim stalled shards.
