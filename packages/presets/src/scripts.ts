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

export const ML_TRAIN_SCRIPT = `"""Distributed ML Hyperparameter Sweep for Sharedots V2.
Trains a neural classifier per shard using PyTorch (CUDA/MPS/DirectML/CPU) when
installed, or automatically reverts to a NumPy / pure-Python MLP fallback with
an explicit worker notice.
"""
import argparse
import csv
import json
import math
import os
import random
import sys
import time
import urllib.request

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

HYPERPARAM_GRID = [
    {"lr": 0.05, "hidden_dim": 32, "l2": 0.0001},
    {"lr": 0.02, "hidden_dim": 64, "l2": 0.0005},
    {"lr": 0.01, "hidden_dim": 48, "l2": 0.001},
    {"lr": 0.08, "hidden_dim": 24, "l2": 0.0002},
    {"lr": 0.03, "hidden_dim": 96, "l2": 0.0005},
    {"lr": 0.015, "hidden_dim": 64, "l2": 0.002},
]


def _load_csv_dataset(path: str):
    rows_x = []
    rows_y = []
    with open(path, "r", encoding="utf-8", errors="replace") as f:
        reader = csv.reader(f)
        header = next(reader, None)
        for row in reader:
            if len(row) < 2:
                continue
            try:
                feats = [float(v) for v in row[:-1]]
                label_raw = row[-1].strip()
                label = 1.0 if label_raw in ("1", "true", "True", "yes", "positive") or (label_raw.replace(".", "", 1).isdigit() and float(label_raw) >= 0.5) else 0.0
                rows_x.append(feats)
                rows_y.append(label)
            except ValueError:
                continue
    if len(rows_x) < 20:
        raise ValueError("CSV had fewer than 20 numeric rows")
    return rows_x, rows_y


def _load_dataset(args):
    input_dir = os.environ.get("SHAREDOTS_INPUT_DIR", "")
    if args.dataset_file and input_dir:
        candidate = os.path.join(input_dir, args.dataset_file)
        if os.path.exists(candidate):
            try:
                x, y = _load_csv_dataset(candidate)
                return x, y, f"artifact:{args.dataset_file}"
            except Exception as exc:
                print(f"[WARN] Failed to parse artifact CSV ({exc}); falling back.", flush=True)

    if args.dataset_url:
        try:
            tmp_csv = os.path.join(os.getcwd(), "dataset_remote.csv")
            urllib.request.urlretrieve(args.dataset_url, tmp_csv)
            x, y = _load_csv_dataset(tmp_csv)
            return x, y, f"url:{args.dataset_url}"
        except Exception as exc:
            print(f"[WARN] Dataset URL download failed ({exc}); falling back.", flush=True)

    if args.kaggle_dataset:
        try:
            import kagglehub  # type: ignore

            ds_dir = kagglehub.dataset_download(args.kaggle_dataset)
            for root, _, files in os.walk(ds_dir):
                for fname in files:
                    if fname.endswith(".csv"):
                        x, y = _load_csv_dataset(os.path.join(root, fname))
                        return x, y, f"kaggle:{args.kaggle_dataset}/{fname}"
        except Exception as exc:
            print(f"[WARN] Kaggle dataset unavailable ({exc}); using synthetic dataset.", flush=True)

    rng = random.Random(42)
    n_samples = max(200, args.samples)
    n_features = 16
    x_data = []
    y_data = []
    for _ in range(n_samples):
        row = [rng.gauss(0.0, 1.0) for _ in range(n_features)]
        signal = (
            0.9 * row[0] - 0.7 * row[1] + 0.5 * (row[2] * row[3])
            + 0.4 * math.sin(row[4]) - 0.3 * row[5] + rng.gauss(0.0, 0.35)
        )
        x_data.append(row)
        y_data.append(1.0 if signal > 0.0 else 0.0)
    return x_data, y_data, "synthetic-tabular-16f"


def _train_with_torch(x_train, y_train, x_val, y_val, epochs: int, hp: dict):
    import torch  # type: ignore
    import torch.nn as nn  # type: ignore

    device = torch.device("cpu")
    backend = "torch-cpu"
    if torch.cuda.is_available():
        device = torch.device("cuda")
        backend = f"torch-cuda ({torch.cuda.get_device_name(0)})"
    elif getattr(torch.backends, "mps", None) and torch.backends.mps.is_available():
        device = torch.device("mps")
        backend = "torch-mps"

    in_dim = len(x_train[0])
    xt = torch.tensor(x_train, dtype=torch.float32, device=device)
    yt = torch.tensor(y_train, dtype=torch.float32, device=device).unsqueeze(1)
    xv = torch.tensor(x_val, dtype=torch.float32, device=device)
    yv = torch.tensor(y_val, dtype=torch.float32, device=device).unsqueeze(1)

    model = nn.Sequential(
        nn.Linear(in_dim, hp["hidden_dim"]),
        nn.ReLU(),
        nn.Linear(hp["hidden_dim"], 1),
    ).to(device)
    opt = torch.optim.Adam(model.parameters(), lr=hp["lr"], weight_decay=hp["l2"])
    loss_fn = nn.BCEWithLogitsLoss()

    train_loss = 0.0
    for ep in range(1, epochs + 1):
        model.train()
        opt.zero_grad()
        logits = model(xt)
        loss = loss_fn(logits, yt)
        loss.backward()
        opt.step()
        train_loss = float(loss.item())
        if ep == 1 or ep == epochs or ep % max(1, epochs // 3) == 0:
            print(f"  [Epoch {ep}/{epochs}] loss={train_loss:.4f} ({backend})", flush=True)

    model.eval()
    with torch.no_grad():
        val_logits = model(xv)
        val_loss = float(loss_fn(val_logits, yv).item())
        preds = (torch.sigmoid(val_logits) >= 0.5).float()
        val_acc = float((preds == yv).float().mean().item())

    return backend, None, train_loss, val_loss, val_acc


def _train_with_numpy(x_train, y_train, x_val, y_val, epochs: int, hp: dict):
    import numpy as np  # type: ignore

    notice = "PyTorch not installed on worker — reverted to NumPy fallback."
    print(f"[NOTICE] {notice}", flush=True)

    rng = np.random.default_rng(100)
    xt = np.asarray(x_train, dtype=np.float32)
    yt = np.asarray(y_train, dtype=np.float32).reshape(-1, 1)
    xv = np.asarray(x_val, dtype=np.float32)
    yv = np.asarray(y_val, dtype=np.float32).reshape(-1, 1)

    in_dim = xt.shape[1]
    h_dim = hp["hidden_dim"]
    lr = hp["lr"]
    l2 = hp["l2"]

    w1 = rng.normal(0.0, math.sqrt(2.0 / in_dim), size=(in_dim, h_dim)).astype(np.float32)
    b1 = np.zeros((1, h_dim), dtype=np.float32)
    w2 = rng.normal(0.0, math.sqrt(1.0 / h_dim), size=(h_dim, 1)).astype(np.float32)
    b2 = np.zeros((1, 1), dtype=np.float32)

    n = xt.shape[0]
    train_loss = 0.0
    for ep in range(1, epochs + 1):
        z1 = xt @ w1 + b1
        a1 = np.maximum(0.0, z1)
        z2 = np.clip(a1 @ w2 + b2, -30.0, 30.0)
        p = 1.0 / (1.0 + np.exp(-z2))
        eps = 1e-6
        train_loss = float(-np.mean(yt * np.log(p + eps) + (1.0 - yt) * np.log(1.0 - p + eps)))

        dz2 = (p - yt) / n
        dw2 = a1.T @ dz2 + l2 * w2
        db2 = np.sum(dz2, axis=0, keepdims=True)
        da1 = dz2 @ w2.T
        dz1 = da1 * (z1 > 0.0)
        dw1 = xt.T @ dz1 + l2 * w1
        db1 = np.sum(dz1, axis=0, keepdims=True)

        w2 -= lr * dw2
        b2 -= lr * db2
        w1 -= lr * dw1
        b1 -= lr * db1

        if ep == 1 or ep == epochs or ep % max(1, epochs // 3) == 0:
            print(f"  [Epoch {ep}/{epochs}] loss={train_loss:.4f} (numpy-fallback)", flush=True)

    vz1 = np.maximum(0.0, xv @ w1 + b1)
    vz2 = np.clip(vz1 @ w2 + b2, -30.0, 30.0)
    vp = 1.0 / (1.0 + np.exp(-vz2))
    val_loss = float(-np.mean(yv * np.log(vp + 1e-6) + (1.0 - yv) * np.log(1.0 - vp + 1e-6)))
    val_acc = float(np.mean((vp >= 0.5).astype(np.float32) == yv))

    return "numpy-fallback", notice, train_loss, val_loss, val_acc


def _train_pure_python(x_train, y_train, x_val, y_val, epochs: int, hp: dict):
    notice = "PyTorch and NumPy not installed on worker — reverted to pure-Python fallback."
    print(f"[NOTICE] {notice}", flush=True)

    in_dim = len(x_train[0])
    weights = [0.0] * in_dim
    bias = 0.0
    lr = hp["lr"]
    n = max(1, len(x_train))

    train_loss = 0.0
    for ep in range(1, epochs + 1):
        loss_sum = 0.0
        grad_w = [0.0] * in_dim
        grad_b = 0.0
        for row, y in zip(x_train, y_train):
            z = max(-20.0, min(20.0, sum(w * x for w, x in zip(weights, row)) + bias))
            p = 1.0 / (1.0 + math.exp(-z))
            loss_sum += -(y * math.log(p + 1e-6) + (1.0 - y) * math.log(1.0 - p + 1e-6))
            diff = p - y
            for j in range(in_dim):
                grad_w[j] += diff * row[j]
            grad_b += diff
        for j in range(in_dim):
            weights[j] -= lr * (grad_w[j] / n)
        bias -= lr * (grad_b / n)
        train_loss = loss_sum / n
        if ep == 1 or ep == epochs:
            print(f"  [Epoch {ep}/{epochs}] loss={train_loss:.4f} (python-fallback)", flush=True)

    correct = 0
    val_loss_sum = 0.0
    for row, y in zip(x_val, y_val):
        z = max(-20.0, min(20.0, sum(w * x for w, x in zip(weights, row)) + bias))
        p = 1.0 / (1.0 + math.exp(-z))
        val_loss_sum += -(y * math.log(p + 1e-6) + (1.0 - y) * math.log(1.0 - p + 1e-6))
        if (1.0 if p >= 0.5 else 0.0) == y:
            correct += 1
    val_n = max(1, len(x_val))
    return "python-fallback", notice, train_loss, val_loss_sum / val_n, correct / val_n


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--epochs", type=int, default=15)
    parser.add_argument("--samples", type=int, default=6000)
    parser.add_argument("--partition", type=int, default=0)
    parser.add_argument("--partitions", type=int, default=1)
    parser.add_argument("--shard", type=int, default=None)
    parser.add_argument("--total-shards", type=int, default=None)
    parser.add_argument("--dataset-file", type=str, default="")
    parser.add_argument("--dataset-url", type=str, default="")
    parser.add_argument("--kaggle-dataset", type=str, default="")
    args, _ = parser.parse_known_args()

    shard = args.shard if args.shard is not None else args.partition
    total_shards = args.total_shards if args.total_shards is not None else args.partitions
    hp = HYPERPARAM_GRID[shard % len(HYPERPARAM_GRID)]

    print("=" * 60, flush=True)
    print(f"[ML TRAINING] Shard {shard + 1}/{total_shards} (PID {os.getpid()})", flush=True)
    print(f"Hyperparams: lr={hp['lr']} hidden={hp['hidden_dim']} l2={hp['l2']} epochs={args.epochs}", flush=True)
    print("=" * 60, flush=True)

    t0 = time.perf_counter()
    x_all, y_all, dataset_source = _load_dataset(args)
    split = max(1, int(len(x_all) * 0.8))
    x_train, y_train = x_all[:split], y_all[:split]
    x_val, y_val = x_all[split:], y_all[split:]

    try:
        backend, notice, train_loss, val_loss, val_acc = _train_with_torch(
            x_train, y_train, x_val, y_val, args.epochs, hp
        )
    except ImportError:
        try:
            backend, notice, train_loss, val_loss, val_acc = _train_with_numpy(
                x_train, y_train, x_val, y_val, args.epochs, hp
            )
        except ImportError:
            backend, notice, train_loss, val_loss, val_acc = _train_pure_python(
                x_train, y_train, x_val, y_val, args.epochs, hp
            )

    elapsed = max(0.001, time.perf_counter() - t0)
    output = {
        "partition": shard,
        "partitions": total_shards,
        "backend": backend,
        "notice": notice,
        "dataset_source": dataset_source,
        "samples": len(x_all),
        "epochs": args.epochs,
        "hyperparams": hp,
        "train_loss": round(train_loss, 4),
        "val_loss": round(val_loss, 4),
        "val_accuracy": round(val_acc, 4),
        "elapsed_sec": round(elapsed, 4),
        "worker_pid": os.getpid(),
    }

    output_path = os.environ.get("SHAREDOTS_OUTPUT_PATH")
    if output_path:
        os.makedirs(os.path.dirname(os.path.abspath(output_path)), exist_ok=True)
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(output, f, indent=2)

    print(json.dumps(output), flush=True)


if __name__ == "__main__":
    main()
`;

export const PRESET_SCRIPTS = {
  "monte_carlo.py": MONTE_CARLO_SCRIPT,
  "workload.py": WORKLOAD_SCRIPT,
  "matrix_block.py": MATRIX_SYNTHETIC_SCRIPT,
  "stress_test.py": STRESS_TEST_SCRIPT,
  "ml_train.py": ML_TRAIN_SCRIPT,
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
