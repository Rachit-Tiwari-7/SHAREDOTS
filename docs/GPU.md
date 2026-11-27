# GPU & Machine Learning Support

## Current Status
- **NVIDIA CUDA Discovery**: The Rust worker daemon probes `nvidia-smi --query-gpu=name,memory.total,memory.free,utilization.gpu --format=csv,noheader,nounits`. If `nvidia-smi` is absent or fails, the worker reports `gpus: []`.
- **Explicit Opt-In**: Workers only advertise discovered GPUs when explicitly started with `--gpu`. Without `--gpu`, discovered GPUs are withheld from scheduling.
- **GPU-Aware Scheduling**: The scheduler filters and reserves GPU slots for jobs specifying `resources.gpu: "required"` or `"optional"`.
- **Live Dashboard Task Manager Probe (`apps/web-frontend`)**: For the host running the dashboard, `/api/host-telemetry` reports both **Integrated GPUs** (Windows GPU Engine % & shared VRAM) and **Dedicated GPUs** (`nvidia-smi` core %, VRAM used/total MB, and temperature °C) inside **Overview**.
- **Honest Capability Reporting**: Workers advertise `"python"`, `"wasm"` (Wasmtime WASI sandbox), and `"container"` (Docker/Podman OCI when available). Dedicated ML frameworks (`"pytorch"`, `"tensorflow"`, `"jax"`) and raw GPU kernel dispatch (`"gpu"`) remain planned interfaces, and submitting jobs targeting unimplemented runtimes fails loudly with `NOT_IMPLEMENTED`.

## Future Interfaces (`engines/gpu`, `engines/ml/*`)
- **AMD ROCm**: Future probe via `rocm-smi` and `hip` backend tagging.
- **Apple Metal / MPS**: Future macOS Metal device discovery (reporting unified memory honestly, never treating it as separate dedicated VRAM).
- **Containerized GPU Workloads**: Requires verified host GPU driver + compatible OCI GPU runtime (e.g., NVIDIA Container Toolkit / CDI); a standard Docker container does not automatically grant GPU access.
- **Distributed ML (`pytorch`, `tensorflow`, `jax`)**: Future adapters will coordinate rendezvous (`MASTER_ADDR`/`MASTER_PORT`), dataset sharding, and checkpoint persistence via the ArtifactStore.
