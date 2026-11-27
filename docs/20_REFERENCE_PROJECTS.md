# Reference Projects Study

These external projects were studied as architectural references. None are imported as dependencies or copied; Sharedots maintains its own protocol, coordinator, scheduler, daemon, and executors.

## 1. Ray (`ray-project/ray`)
- **Patterns Studied**: Explicit logical resource vectors (CPU/RAM/GPU), lease-based resource reservations to prevent overcommit, worker heartbeat failure detection, and task-level retry/reassignment on worker loss.
- **Adopted in Sharedots**: Independent resource-aware scheduler with reservation ledger (`reserve`/`release` on assign/complete/fail/timeout), explicit task retry accounting, and strict separation of control plane vs. object/artifact store.
- **Deliberately Not Adopted**: Heavy C++/gRPC/GCS cluster runtime and Ray-specific Python actor serialization.

## 2. Hivemind (`learning-at-home/hivemind`)
- **Patterns Studied**: Heterogeneous device participation, handling unreliable/ephemeral peers joining and leaving, and asynchronous parameter averaging for distributed ML.
- **Adopted in Sharedots**: Dynamic worker join/leave with graceful task recovery and heterogeneous capability advertisement (`WorkerCapabilities`).
- **Deferred**: DHT-based decentralized All-Reduce and async SGD (scoped to future `engines/ml/*` adapters).

## 3. Petals (`bigscience-workshop/petals`)
- **Patterns Studied**: Partitioning large workloads across heterogeneous machines and collaborative multi-machine execution.
- **Adopted in Sharedots**: Partitioned execution strategy abstraction (`task-parallel`, with future interfaces for `model-parallel` and `pipeline-parallel`) without locking Sharedots to LLMs.

## 4. MoreGPU (`ArioMoniri/moregpu`)
- **Patterns Studied**: WebSocket-coordinated remote compute pooling and native hardware discovery for CPU/GPU nodes.
- **Adopted in Sharedots**: Lightweight WebSocket control plane paired with native Rust hardware probing (`sysinfo` + `nvidia-smi`).
- **Guardrail**: Sharedots never pretends VRAM across distinct machines can be pooled as a single unified memory address space; each GPU is scheduled per-worker with explicit memory checks.

## 5. Deferred References
- **Flower (`flwrlabs/flower`)**: Federated learning client/server lifecycle — deferred to future ML adapters.
- **Pooled (`Nehanth/pooled`)**: Browser WebGPU/WebRTC inference — deferred (out of scope for native daemon compute).
- **AirTrain (`alexandercodes4/AirTrain`)**: Apple Silicon ML training — deferred until Metal/MPS adapter implementation.
