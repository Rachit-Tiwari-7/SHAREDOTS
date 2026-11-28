import { existsSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

export const MONTE_CARLO_SCRIPT = `"""Monte Carlo simulation script for Sharedots V2.
Estimates Pi and stochastic distribution across worker partitions.
"""
import argparse
import json
import os
import random
import time


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--trials", type=int, default=5000)
    parser.add_argument("--seed", type=int, default=1000)
    parser.add_argument("--partition", type=int, default=0)
    parser.add_argument("--partitions", type=int, default=1)
    args, _ = parser.parse_known_args()

    random.seed(args.seed + args.partition * 42)
    start = time.time()
    inside = 0
    for _ in range(args.trials):
        x = random.random()
        y = random.random()
        if x * x + y * y <= 1.0:
            inside += 1

    duration = time.time() - start
    pi_estimate = 4.0 * inside / max(1, args.trials)

    output = {
        "partition": args.partition,
        "partitions": args.partitions,
        "trials": args.trials,
        "seed": args.seed,
        "inside": inside,
        "pi_estimate": pi_estimate,
        "duration_sec": round(duration, 4),
        "worker_pid": os.getpid(),
    }

    output_path = os.environ.get("SHAREDOTS_OUTPUT_PATH")
    if output_path:
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(output, f, indent=2)

    print(json.dumps(output))


if __name__ == "__main__":
    main()
`;

export const WORKLOAD_SCRIPT = `"""Custom workload script for Sharedots V2.
Performs numeric and floating point compute across worker partitions.
"""
import argparse
import json
import math
import os
import time


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--partition", type=int, default=0)
    args, _ = parser.parse_known_args()

    start = time.time()
    total = 0.0
    iterations = 2_000_000

    for i in range(iterations):
        total += math.sin(i + args.partition) * math.cos(i - args.partition)

    elapsed = time.time() - start
    output = {
        "partition": args.partition,
        "iterations": iterations,
        "sample": round(total % 1000, 4),
        "elapsed_sec": round(elapsed, 4),
        "worker_pid": os.getpid(),
    }

    output_path = os.environ.get("SHAREDOTS_OUTPUT_PATH")
    if output_path:
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(output, f, indent=2)

    print(json.dumps(output))


if __name__ == "__main__":
    main()
`;

export const MATRIX_SYNTHETIC_SCRIPT = `"""Sharedots Synthetic Block Matrix Multiplication Task."""
import argparse
import json
import os
import time


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--size", type=int, default=512)
    parser.add_argument("--partition", type=int, default=0)
    parser.add_argument("--partitions", type=int, default=4)
    args, _ = parser.parse_known_args()

    start = time.time()
    rows = max(1, args.size // args.partitions)
    checksum = sum((args.partition + 1) * (i + 1) for i in range(rows * 100))
    duration = time.time() - start

    output = {
        "partition": args.partition,
        "partitions": args.partitions,
        "size": args.size,
        "rows": rows,
        "checksum": checksum,
        "duration_sec": round(duration, 4),
        "worker_pid": os.getpid(),
    }

    output_path = os.environ.get("SHAREDOTS_OUTPUT_PATH")
    if output_path:
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(output, f, indent=2)

    print(json.dumps(output))


if __name__ == "__main__":
    main()
`;

export const STRESS_TEST_SCRIPT = `"""All-Core CPU + GPU Stress Benchmark for Sharedots V2.
Saturates all logical CPU cores via multiprocessing and exercises GPU compute
(PyTorch CUDA/MPS/DirectML, CuPy, or PyOpenCL) when a supported runtime is present.
"""
import argparse
import json
import math
import multiprocessing
import os
import sys
import threading
import time

if hasattr(sys.stdout, "reconfigure"):
    try:
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass
if hasattr(sys.stderr, "reconfigure"):
    try:
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    except Exception:
        pass


def _cpu_stress_worker(worker_idx: int, end_time: float, queue: "multiprocessing.Queue[tuple[int, float]]") -> None:
    ops = 0
    acc = 0.0
    batch = 100_000
    while time.perf_counter() < end_time:
        for i in range(batch):
            acc += math.sin(i + worker_idx) * math.cos(i - worker_idx) * math.sqrt(i + 1.0)
        ops += batch
    queue.put((ops, acc % 10000.0))


def _gpu_stress_worker(end_time: float, result: dict) -> None:
    try:
        import torch  # type: ignore

        device = None
        backend = None
        if torch.cuda.is_available():
            device = torch.device("cuda")
            backend = f"torch-cuda ({torch.cuda.get_device_name(0)})"
        elif getattr(torch.backends, "mps", None) and torch.backends.mps.is_available():
            device = torch.device("mps")
            backend = "torch-mps"
        else:
            try:
                import torch_directml  # type: ignore

                device = torch_directml.device()
                backend = "torch-directml"
            except Exception:
                device = None

        if device is not None:
            size = 1536
            a = torch.randn((size, size), device=device, dtype=torch.float32)
            b = torch.randn((size, size), device=device, dtype=torch.float32)
            iters = 0
            while time.perf_counter() < end_time:
                _ = torch.matmul(a, b)
                if device.type == "cuda":
                    torch.cuda.synchronize()
                iters += 1
            result["gpu_backend"] = backend
            result["gpu_ops"] = iters
            return
    except Exception:
        pass

    try:
        import cupy as cp  # type: ignore

        size = 1536
        a = cp.random.randn(size, size, dtype=cp.float32)
        b = cp.random.randn(size, size, dtype=cp.float32)
        iters = 0
        while time.perf_counter() < end_time:
            _ = cp.matmul(a, b)
            cp.cuda.Stream.null.synchronize()
            iters += 1
        result["gpu_backend"] = "cupy-cuda"
        result["gpu_ops"] = iters
        return
    except Exception:
        pass

    try:
        import numpy as np  # type: ignore
        import pyopencl as cl  # type: ignore

        gpu_devices = []
        for plat in cl.get_platforms():
            gpu_devices.extend(plat.get_devices(device_type=cl.device_type.GPU))
        if gpu_devices:
            dev = gpu_devices[0]
            ctx = cl.Context([dev])
            queue = cl.CommandQueue(ctx)
            prg = cl.Program(
                ctx,
                "__kernel void fma_burn(__global float* a, __global const float* b) { "
                "int i = get_global_id(0); "
                "float x = a[i]; float y = b[i]; "
                "for (int k = 0; k < 256; k++) { x = x * 1.000001f + y * 0.999999f; } "
                "a[i] = x; }",
            ).build()
            n = 1024 * 1024
            h_a = np.ones(n, dtype=np.float32)
            h_b = np.full(n, 0.5, dtype=np.float32)
            mf = cl.mem_flags
            d_a = cl.Buffer(ctx, mf.READ_WRITE | mf.COPY_HOST_PTR, hostbuf=h_a)
            d_b = cl.Buffer(ctx, mf.READ_ONLY | mf.COPY_HOST_PTR, hostbuf=h_b)
            iters = 0
            while time.perf_counter() < end_time:
                prg.fma_burn(queue, (n,), None, d_a, d_b)
                queue.finish()
                iters += 1
            result["gpu_backend"] = f"pyopencl ({dev.name.strip()})"
            result["gpu_ops"] = iters
            return
    except Exception:
        pass

    result["gpu_backend"] = "none"
    result["gpu_ops"] = 0


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--seconds", type=int, default=30)
    parser.add_argument("--workers", type=int, default=0)
    parser.add_argument("--partition", type=int, default=0)
    parser.add_argument("--partitions", type=int, default=1)
    parser.add_argument("--shard", type=int, default=None)
    parser.add_argument("--total-shards", type=int, default=None)
    args, _ = parser.parse_known_args()

    shard = args.shard if args.shard is not None else args.partition
    total_shards = args.total_shards if args.total_shards is not None else args.partitions
    duration_sec = max(1, args.seconds)
    cpu_workers = max(1, args.workers if args.workers > 0 else (os.cpu_count() or 4))

    print("=" * 60, flush=True)
    print(f"[STRESS TEST] Shard {shard + 1}/{total_shards} (PID {os.getpid()})", flush=True)
    print(f"Target: {duration_sec}s | CPU workers: {cpu_workers} cores | GPU auto-probe", flush=True)
    print("=" * 60, flush=True)

    start_wall = time.perf_counter()
    end_time = start_wall + duration_sec

    gpu_result: dict = {"gpu_backend": "none", "gpu_ops": 0}
    gpu_thread = threading.Thread(target=_gpu_stress_worker, args=(end_time, gpu_result), daemon=True)
    gpu_thread.start()

    ctx = multiprocessing.get_context("spawn")
    queue: "multiprocessing.Queue[tuple[int, float]]" = ctx.Queue()
    procs = [
        ctx.Process(target=_cpu_stress_worker, args=(idx, end_time, queue))
        for idx in range(cpu_workers)
    ]
    for p in procs:
        p.start()
    for p in procs:
        p.join()

    gpu_thread.join(timeout=5.0)

    total_ops = 0
    checksum = 0.0
    for _ in procs:
        try:
            ops, acc = queue.get_nowait()
            total_ops += ops
            checksum += acc
        except Exception:
            pass

    elapsed = max(0.001, time.perf_counter() - start_wall)
    mops = (total_ops / elapsed) / 1e6
    gflops = mops * 12.0 / 1000.0

    output = {
        "partition": shard,
        "partitions": total_shards,
        "shard": shard,
        "total_shards": total_shards,
        "target_seconds": duration_sec,
        "elapsed_seconds": round(elapsed, 4),
        "cpu_workers": cpu_workers,
        "total_ops": total_ops,
        "mops": round(mops, 4),
        "gflops": round(gflops, 4),
        "gpu_backend": gpu_result.get("gpu_backend", "none"),
        "gpu_ops": gpu_result.get("gpu_ops", 0),
        "checksum": round(checksum % 10000.0, 4),
        "worker_pid": os.getpid(),
    }

    output_path = os.environ.get("SHAREDOTS_OUTPUT_PATH")
    if output_path:
        os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(output, f, indent=2)

    print(json.dumps(output), flush=True)


if __name__ == "__main__":
    multiprocessing.freeze_support()
    main()
`;

export const PRESET_SCRIPTS = {
  "monte_carlo.py": MONTE_CARLO_SCRIPT,
  "workload.py": WORKLOAD_SCRIPT,
  "matrix_block.py": MATRIX_SYNTHETIC_SCRIPT,
  "stress_test.py": STRESS_TEST_SCRIPT,
} as const;

export type PresetScriptName = keyof typeof PRESET_SCRIPTS;

/** Resolves a preset script from CWD if present, or materializes a canonical copy in tmpdir. */
export function ensurePresetScriptFile(name: PresetScriptName): string {
  const cwdCandidate = path.resolve(name);
  if (existsSync(cwdCandidate)) {
    return cwdCandidate;
  }
  const tmpPath = path.join(os.tmpdir(), `sharedots_${name}`);
  if (!existsSync(tmpPath)) {
    writeFileSync(tmpPath, PRESET_SCRIPTS[name], "utf8");
  }
  return tmpPath;
}
