# GPU & Machine Learning Support

## Current Status
- **NVIDIA CUDA Discovery**: The Rust worker daemon probes `nvidia-smi --query-gpu=name,memory.total,memory.free,utilization.gpu --format=csv,noheader,nounits`. If `nvidia-smi` is absent or fails, the worker reports `gpus: []`.
- **Explicit Opt-In**: Workers only advertise discovered GPUs when explicitly started with `--gpu`. Without `--gpu`, discovered GPUs are withheld from scheduling.
- **GPU-Aware Scheduling**: The scheduler filters and reserves GPU slots for jobs specifying `resources.gpu: "required"` or `"optional"`.
- **Honest Capability Reporting**: PyTorch, TensorFlow, JAX, ROCm, Metal/MPS, and dedicated GPU container execution are **not yet implemented**. Workers never advertise `"pytorch"`, `"tensorflow"`, `"jax"`, `"gpu"`, `"container"`, or `"wasm"` runtimes, and submitting jobs targeting those runtimes fails loudly with `NOT_IMPLEMENTED`.

## Future Interfaces (`engines/gpu`, `engines/ml/*`)
- **AMD ROCm**: Future probe via `rocm-smi` and `hip` backend tagging.
- **Apple Metal / MPS**: Future macOS Metal device discovery (reporting unified memory honestly, never treating it as separate dedicated VRAM).
- **Containerized GPU Workloads**: Requires verified host GPU driver + compatible OCI GPU runtime (e.g., NVIDIA Container Toolkit / CDI); a standard Docker container does not automatically grant GPU access.
- **Distributed ML (`pytorch`, `tensorflow`, `jax`)**: Future adapters will coordinate rendezvous (`MASTER_ADDR`/`MASTER_PORT`), dataset sharding, and checkpoint persistence via the ArtifactStore.
