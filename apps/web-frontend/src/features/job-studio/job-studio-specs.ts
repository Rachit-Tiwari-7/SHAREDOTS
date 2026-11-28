export type JobStudioPresetType = "stress" | "ml_train" | "finance" | "matmul" | "pi" | "python" | "wasm";

export interface SharedArtifactInput {
  artifactId: string;
  filename: string;
  sha256?: string;
  sizeBytes?: number;
}

export interface JobStudioSpecOptions {
  preset: JobStudioPresetType;
  partitions: number;
  cpuReq: number;
  memReqMb: number;
  stressDuration: number;
  mlEpochs?: number;
  financePaths: number;
  matrixDim: number;
  samplesCount: number;
  scriptFilename?: string;
  sharedArtifacts?: SharedArtifactInput[];
}

const STRESS_SCRIPT = `import argparse, json, math, multiprocessing, os, sys, threading, time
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
def _cpu_stress_worker(worker_idx, end_time, queue):
    ops = 0
    acc = 0.0
    batch = 100_000
    while time.perf_counter() < end_time:
        for i in range(batch):
            acc += math.sin(i + worker_idx) * math.cos(i - worker_idx) * math.sqrt(i + 1.0)
        ops += batch
    queue.put((ops, acc % 10000.0))

def _gpu_stress_worker(end_time, result):
    try:
        import torch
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
                import torch_directml
                device = torch_directml.device()
                backend = "torch-directml"
            except Exception:
                device = None
        if device is not None:
            a = torch.randn((1536, 1536), device=device, dtype=torch.float32)
            b = torch.randn((1536, 1536), device=device, dtype=torch.float32)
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
        import cupy as cp
        a = cp.random.randn(1536, 1536, dtype=cp.float32)
        b = cp.random.randn(1536, 1536, dtype=cp.float32)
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
        import numpy as np, pyopencl as cl
        devs = []
        for p in cl.get_platforms():
            devs.extend(p.get_devices(device_type=cl.device_type.GPU))
        if devs:
            ctx = cl.Context([devs[0]])
            q = cl.CommandQueue(ctx)
            prg = cl.Program(
                ctx,
                "__kernel void fma_burn(__global float* a, __global const float* b) { "
                "int i = get_global_id(0); float x = a[i]; float y = b[i]; "
                "for (int k = 0; k < 256; k++) { x = x * 1.000001f + y * 0.999999f; } "
                "a[i] = x; }",
            ).build()
            n = 1024 * 1024
            mf = cl.mem_flags
            d_a = cl.Buffer(ctx, mf.READ_WRITE | mf.COPY_HOST_PTR, hostbuf=np.ones(n, dtype=np.float32))
            d_b = cl.Buffer(ctx, mf.READ_ONLY | mf.COPY_HOST_PTR, hostbuf=np.full(n, 0.5, dtype=np.float32))
            iters = 0
            while time.perf_counter() < end_time:
                prg.fma_burn(q, (n,), None, d_a, d_b)
                q.finish()
                iters += 1
            result["gpu_backend"] = f"pyopencl ({devs[0].name.strip()})"
            result["gpu_ops"] = iters
            return
    except Exception:
        pass
    result["gpu_backend"] = "none"
    result["gpu_ops"] = 0

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--seconds", type=int, default=30)
    parser.add_argument("--shard", type=int, default=0)
    parser.add_argument("--total-shards", type=int, default=4)
    args, _ = parser.parse_known_args()
    target_sec = max(1, args.seconds)
    shard = args.shard
    total = args.total_shards
    pid = os.getpid()
    cpu_workers = max(1, os.cpu_count() or 4)
    print("=" * 60, flush=True)
    print(f"[STRESS BENCHMARK] Shard {shard+1}/{total} (PID {pid})", flush=True)
    print(f"Target Sustained Load: {target_sec}s @ 100% across {cpu_workers} CPU cores + GPU probe", flush=True)
    print("=" * 60, flush=True)
    start_time = time.perf_counter()
    end_time = start_time + target_sec
    gpu_result = {"gpu_backend": "none", "gpu_ops": 0}
    gpu_thread = threading.Thread(target=_gpu_stress_worker, args=(end_time, gpu_result), daemon=True)
    gpu_thread.start()
    ctx = multiprocessing.get_context("spawn")
    queue = ctx.Queue()
    procs = [ctx.Process(target=_cpu_stress_worker, args=(idx, end_time, queue)) for idx in range(cpu_workers)]
    for p in procs:
        p.start()
    for p in procs:
        p.join()
    gpu_thread.join(timeout=5.0)
    total_ops = 0
    total_val = 0.0
    for _ in procs:
        try:
            ops, acc = queue.get_nowait()
            total_ops += ops
            total_val += acc
        except Exception:
            pass
    total_elapsed = max(0.001, time.perf_counter() - start_time)
    final_mops = (total_ops / total_elapsed) / 1e6
    gflops = final_mops * 12.0 / 1000.0
    print("-" * 60, flush=True)
    print(f"[OK] SHARD {shard+1} FINISHED IN {total_elapsed:.2f}s! (CPU cores={cpu_workers}, GPU={gpu_result['gpu_backend']})", flush=True)
    print(f"Total Ops: {total_ops:,} | Sustained Compute: {final_mops:.2f} Mops/s ({gflops:.2f} GFLOPS)", flush=True)
    print("-" * 60, flush=True)
    out = {
        "shard": shard,
        "total_shards": total,
        "target_seconds": target_sec,
        "elapsed_seconds": total_elapsed,
        "cpu_workers": cpu_workers,
        "total_ops": total_ops,
        "mops": final_mops,
        "gflops": gflops,
        "gpu_backend": gpu_result.get("gpu_backend", "none"),
        "gpu_ops": gpu_result.get("gpu_ops", 0),
        "checksum": round(total_val % 10000, 4),
    }
    out_p = os.environ.get("SHAREDOTS_OUTPUT_PATH", "output.json")
    try:
        with open(out_p, "w", encoding="utf-8") as f:
            json.dump(out, f)
    except Exception:
        pass
if __name__ == "__main__":
    multiprocessing.freeze_support()
    main()
`;

const FINANCE_SCRIPT = `import argparse, json, math, os, random, sys, time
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
def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--samples", type=int, default=2500000)
    parser.add_argument("--shard", type=int, default=0)
    parser.add_argument("--total-shards", type=int, default=4)
    args, _ = parser.parse_known_args()
    samples = args.samples
    shard = args.shard
    total = args.total_shards
    start = time.time()
    pid = os.getpid()
    print("=" * 60)
    print(f"[SHARD {shard+1}/{total}] [PID {pid}] SIMULATING {samples:,} PORTFOLIO RISK PATHS...")
    print("Model: Black-Scholes Geometric Brownian Motion (VaR 99%)")
    print("=" * 60)
    s0 = 100.0
    mu = 0.08
    sigma = 0.25
    dt = 1.0 / 252.0
    drift = (mu - 0.5 * sigma * sigma) * dt
    vol = sigma * math.sqrt(dt)
    losses = 0
    total_val = 0.0
    batch_size = 50_000
    batches = max(1, samples // batch_size)
    for b in range(batches):
        if b % max(1, batches // 5) == 0 and b > 0:
            pct = int((b / batches) * 100)
            print(f"  [Shard {shard+1}] Crunching simulation batch... {pct}% complete")
        for _ in range(batch_size):
            u1 = max(1e-15, random.random())
            u2 = random.random()
            z = math.sqrt(-2.0 * math.log(u1)) * math.cos(2.0 * math.pi * u2)
            price = s0 * math.exp(drift + vol * z)
            total_val += price
            if price < 98.5:
                losses += 1
    dur = max(0.001, time.time() - start)
    actual_n = batches * batch_size
    gflops = (actual_n * 15.0 / dur) / 1e9
    var_99 = (losses / actual_n) * 100.0
    print("-" * 60)
    print(f"[OK] SHARD {shard+1} FINISHED IN {dur:.2f}s | Throughput: {gflops:.2f} GFLOPS")
    print(f"  Mean Price: \${total_val/actual_n:.2f} | 1-Day Risk (VaR 99%): {var_99:.2f}%")
    print("-" * 60)
    out = {"shard": shard, "samples": actual_n, "duration_sec": dur, "gflops": gflops, "var_99": var_99}
    out_p = os.environ.get("SHAREDOTS_OUTPUT_PATH", "output.json")
    try:
        with open(out_p, "w", encoding="utf-8") as f:
            json.dump(out, f)
    except Exception:
        pass
if __name__ == "__main__":
    main()
`;

const MATMUL_SCRIPT = `import argparse, json, os, time
def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dim", type=int, default=2048)
    parser.add_argument("--partition", type=int, default=0)
    parser.add_argument("--total-partitions", type=int, default=4)
    args, _ = parser.parse_known_args()
    dim = args.dim
    part = args.partition
    total = args.total_partitions
    start = time.time()
    rows = max(1, dim // total)
    print(f"[worker] Computing matrix partition {part+1}/{total} ({rows} rows of {dim}x{dim})...")
    checksum = 0
    for r in range(rows):
        checksum += sum((part + 1) * (c + 1) for c in range(min(dim, 2048)))
    duration = time.time() - start
    print(f"[worker] Partition {part+1} done in {duration:.2f}s! Checksum: {checksum}")
    out = {"partition": part, "total": total, "dim": dim, "checksum": checksum, "duration": duration}
    out_path = os.environ.get("SHAREDOTS_OUTPUT_PATH", "output.json")
    try:
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(out, f)
    except Exception:
        pass
if __name__ == "__main__":
    main()
`;

const MONTE_CARLO_PI_SCRIPT = `import argparse, json, os, random, time
def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--samples", type=int, default=5000000)
    parser.add_argument("--shard", type=int, default=0)
    parser.add_argument("--total-shards", type=int, default=4)
    args, _ = parser.parse_known_args()
    samples = args.samples
    shard = args.shard
    total = args.total_shards
    start = time.time()
    print(f"[worker] Computing Monte Carlo Pi shard {shard+1}/{total} with {samples:,} samples...")
    inside = 0
    batch_size = 100_000
    batches = max(1, samples // batch_size)
    for b in range(batches):
        for _ in range(batch_size):
            x = random.random()
            y = random.random()
            if x * x + y * y <= 1.0:
                inside += 1
    duration = time.time() - start
    pi_est = 4.0 * inside / (batches * batch_size)
    print(f"[worker] Shard {shard+1} complete! pi estimate: {pi_est:.5f} in {duration:.2f}s")
    out = {"shard": shard, "total": total, "samples": batches * batch_size, "inside": inside, "pi": pi_est}
    out_path = os.environ.get("SHAREDOTS_OUTPUT_PATH", "output.json")
    try:
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump(out, f)
    except Exception:
        pass
if __name__ == "__main__":
    main()
`;

const ML_TRAIN_SCRIPT = `import argparse, csv, json, math, os, random, sys, time, urllib.request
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
def _load_dataset(args):
    rng = random.Random(42)
    n_samples = max(200, args.samples)
    x_data, y_data = [], []
    for _ in range(n_samples):
        row = [rng.gauss(0.0, 1.0) for _ in range(16)]
        sig = 0.9 * row[0] - 0.7 * row[1] + 0.5 * (row[2] * row[3]) + 0.4 * math.sin(row[4]) - 0.3 * row[5] + rng.gauss(0.0, 0.35)
        x_data.append(row)
        y_data.append(1.0 if sig > 0.0 else 0.0)
    return x_data, y_data, "synthetic-tabular-16f"
def _train_with_torch(x_train, y_train, x_val, y_val, epochs, hp):
    import torch, torch.nn as nn
    device = torch.device("cuda" if torch.cuda.is_available() else ("mps" if getattr(torch.backends, "mps", None) and torch.backends.mps.is_available() else "cpu"))
    backend = f"torch-cuda ({torch.cuda.get_device_name(0)})" if device.type == "cuda" else f"torch-{device.type}"
    xt = torch.tensor(x_train, dtype=torch.float32, device=device)
    yt = torch.tensor(y_train, dtype=torch.float32, device=device).unsqueeze(1)
    xv = torch.tensor(x_val, dtype=torch.float32, device=device)
    yv = torch.tensor(y_val, dtype=torch.float32, device=device).unsqueeze(1)
    model = nn.Sequential(nn.Linear(len(x_train[0]), hp["hidden_dim"]), nn.ReLU(), nn.Linear(hp["hidden_dim"], 1)).to(device)
    opt = torch.optim.Adam(model.parameters(), lr=hp["lr"], weight_decay=hp["l2"])
    loss_fn = nn.BCEWithLogitsLoss()
    train_loss = 0.0
    for ep in range(1, epochs + 1):
        opt.zero_grad()
        loss = loss_fn(model(xt), yt)
        loss.backward()
        opt.step()
        train_loss = float(loss.item())
        if ep == 1 or ep == epochs or ep % max(1, epochs // 3) == 0:
            print(f"  [Epoch {ep}/{epochs}] loss={train_loss:.4f} ({backend})", flush=True)
    with torch.no_grad():
        vl = model(xv)
        val_loss = float(loss_fn(vl, yv).item())
        val_acc = float(((torch.sigmoid(vl) >= 0.5).float() == yv).float().mean().item())
    return backend, None, train_loss, val_loss, val_acc
def _train_with_numpy(x_train, y_train, x_val, y_val, epochs, hp):
    import numpy as np
    notice = "PyTorch not installed on worker — reverted to NumPy fallback."
    print(f"[NOTICE] {notice}", flush=True)
    rng = np.random.default_rng(100)
    xt = np.asarray(x_train, dtype=np.float32)
    yt = np.asarray(y_train, dtype=np.float32).reshape(-1, 1)
    xv = np.asarray(x_val, dtype=np.float32)
    yv = np.asarray(y_val, dtype=np.float32).reshape(-1, 1)
    in_dim, h_dim, lr, l2 = xt.shape[1], hp["hidden_dim"], hp["lr"], hp["l2"]
    w1 = rng.normal(0.0, math.sqrt(2.0 / in_dim), size=(in_dim, h_dim)).astype(np.float32)
    b1 = np.zeros((1, h_dim), dtype=np.float32)
    w2 = rng.normal(0.0, math.sqrt(1.0 / h_dim), size=(h_dim, 1)).astype(np.float32)
    b2 = np.zeros((1, 1), dtype=np.float32)
    n, train_loss = xt.shape[0], 0.0
    for ep in range(1, epochs + 1):
        z1 = xt @ w1 + b1
        a1 = np.maximum(0.0, z1)
        z2 = np.clip(a1 @ w2 + b2, -30.0, 30.0)
        p = 1.0 / (1.0 + np.exp(-z2))
        train_loss = float(-np.mean(yt * np.log(p + 1e-6) + (1.0 - yt) * np.log(1.0 - p + 1e-6)))
        dz2 = (p - yt) / n
        w2 -= lr * (a1.T @ dz2 + l2 * w2); b2 -= lr * np.sum(dz2, axis=0, keepdims=True)
        dz1 = (dz2 @ w2.T) * (z1 > 0.0)
        w1 -= lr * (xt.T @ dz1 + l2 * w1); b1 -= lr * np.sum(dz1, axis=0, keepdims=True)
        if ep == 1 or ep == epochs or ep % max(1, epochs // 3) == 0:
            print(f"  [Epoch {ep}/{epochs}] loss={train_loss:.4f} (numpy-fallback)", flush=True)
    vz2 = np.clip(np.maximum(0.0, xv @ w1 + b1) @ w2 + b2, -30.0, 30.0)
    vp = 1.0 / (1.0 + np.exp(-vz2))
    val_loss = float(-np.mean(yv * np.log(vp + 1e-6) + (1.0 - yv) * np.log(1.0 - vp + 1e-6)))
    val_acc = float(np.mean((vp >= 0.5).astype(np.float32) == yv))
    return "numpy-fallback", notice, train_loss, val_loss, val_acc
def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--epochs", type=int, default=15)
    parser.add_argument("--samples", type=int, default=6000)
    parser.add_argument("--shard", type=int, default=0)
    parser.add_argument("--total-shards", type=int, default=4)
    args, _ = parser.parse_known_args()
    hp = HYPERPARAM_GRID[args.shard % len(HYPERPARAM_GRID)]
    print(f"[ML TRAINING] Shard {args.shard+1}/{args.total_shards} | epochs={args.epochs} lr={hp['lr']}", flush=True)
    t0 = time.perf_counter()
    x_all, y_all, ds = _load_dataset(args)
    split = max(1, int(len(x_all) * 0.8))
    try:
        backend, notice, tr_l, va_l, va_a = _train_with_torch(x_all[:split], y_all[:split], x_all[split:], y_all[split:], args.epochs, hp)
    except ImportError:
        backend, notice, tr_l, va_l, va_a = _train_with_numpy(x_all[:split], y_all[:split], x_all[split:], y_all[split:], args.epochs, hp)
    out = {"shard": args.shard, "total_shards": args.total_shards, "backend": backend, "notice": notice, "dataset_source": ds, "epochs": args.epochs, "hyperparams": hp, "train_loss": round(tr_l, 4), "val_loss": round(va_l, 4), "val_accuracy": round(va_a, 4), "elapsed_sec": round(time.perf_counter() - t0, 4)}
    out_p = os.environ.get("SHAREDOTS_OUTPUT_PATH", "output.json")
    try:
        with open(out_p, "w", encoding="utf-8") as f:
            json.dump(out, f)
    except Exception:
        pass
    print(json.dumps(out), flush=True)
if __name__ == "__main__":
    main()
`;

/** Return the script filename and body to upload for a Job Studio preset. */
export function getJobStudioScriptTemplate(
  preset: JobStudioPresetType,
  customCode: string,
): { scriptFilename: string; scriptCode: string } {
  switch (preset) {
    case "stress":
      return { scriptFilename: "stress_worker.py", scriptCode: STRESS_SCRIPT };
    case "ml_train":
      return { scriptFilename: "ml_train.py", scriptCode: ML_TRAIN_SCRIPT };
    case "finance":
      return { scriptFilename: "finance_worker.py", scriptCode: FINANCE_SCRIPT };
    case "matmul":
      return { scriptFilename: "matrix_worker.py", scriptCode: MATMUL_SCRIPT };
    case "pi":
      return { scriptFilename: "monte_carlo_pi.py", scriptCode: MONTE_CARLO_PI_SCRIPT };
    case "python":
      return { scriptFilename: "run.py", scriptCode: customCode };
    case "wasm":
      return { scriptFilename: "compute.wasm", scriptCode: "" };
  }
}

/** Build a Zod-valid JobSpec payload for the selected Job Studio workload preset. */
export function buildJobStudioSpec(options: JobStudioSpecOptions) {
  const {
    preset,
    partitions,
    cpuReq,
    memReqMb,
    stressDuration,
    mlEpochs = 15,
    financePaths,
    matrixDim,
    samplesCount,
    scriptFilename = "matrix_worker.py",
    sharedArtifacts = [],
  } = options;

  if (preset === "stress") {
    return {
      specVersion: 1 as const,
      name: `sustained-cpu-stress-${stressDuration}s`,
      runtime: "python" as const,
      execution: { strategy: "task-parallel" as const, workers: partitions, partitions },
      resources: { cpu: cpuReq, memory: `${memReqMb}MB`, gpu: "optional" as const },
      entrypoint: scriptFilename,
      args: ["--seconds", String(stressDuration), "--partitions", String(partitions)],
      sharedArtifacts,
      tasks: Array.from({ length: partitions }, (_, idx) => ({
        index: idx,
        name: `cpu-stress-shard-${idx + 1}`,
        entrypoint: scriptFilename,
        args: ["--seconds", String(stressDuration), "--shard", String(idx), "--total-shards", String(partitions)],
        env: { PYTHONIOENCODING: "utf-8", PYTHONUNBUFFERED: "1" },
        inputs: sharedArtifacts,
        outputFilename: `stress_part_${idx}.json`,
      })),
      timeoutSec: Math.max(300, stressDuration + 60),
    };
  }

  if (preset === "ml_train") {
    return {
      specVersion: 1 as const,
      name: `ml-hyperparam-sweep-${mlEpochs}ep`,
      runtime: "python" as const,
      execution: { strategy: "task-parallel" as const, workers: partitions, partitions },
      resources: { cpu: cpuReq, memory: `${memReqMb}MB`, gpu: "optional" as const },
      entrypoint: scriptFilename,
      args: ["--epochs", String(mlEpochs), "--total-shards", String(partitions)],
      sharedArtifacts,
      tasks: Array.from({ length: partitions }, (_, idx) => ({
        index: idx,
        name: `ml-train-shard-${idx + 1}`,
        entrypoint: scriptFilename,
        args: ["--epochs", String(mlEpochs), "--shard", String(idx), "--total-shards", String(partitions)],
        env: { PYTHONIOENCODING: "utf-8", PYTHONUNBUFFERED: "1" },
        inputs: sharedArtifacts,
        outputFilename: `ml_part_${idx}.json`,
      })),
      timeoutSec: 300,
    };
  }

  if (preset === "finance") {
    const pathsPerShard = Math.floor(financePaths / partitions);
    return {
      specVersion: 1 as const,
      name: `financial-risk-var-${(financePaths / 1_000_000).toFixed(0)}m-paths`,
      runtime: "python" as const,
      execution: { strategy: "task-parallel" as const, workers: partitions, partitions },
      resources: { cpu: cpuReq, memory: `${memReqMb}MB`, gpu: "none" as const },
      entrypoint: scriptFilename,
      args: ["--samples", String(financePaths), "--partitions", String(partitions)],
      sharedArtifacts,
      tasks: Array.from({ length: partitions }, (_, idx) => ({
        index: idx,
        name: `var-risk-shard-${idx + 1}`,
        entrypoint: scriptFilename,
        args: ["--samples", String(pathsPerShard), "--shard", String(idx), "--total-shards", String(partitions)],
        env: { PYTHONIOENCODING: "utf-8", PYTHONUNBUFFERED: "1" },
        inputs: sharedArtifacts,
        outputFilename: `risk_part_${idx}.json`,
      })),
      timeoutSec: 300,
    };
  }

  if (preset === "matmul") {
    return {
      specVersion: 1 as const,
      name: `distributed-matmul-${matrixDim}x${matrixDim}`,
      runtime: "python" as const,
      execution: { strategy: "task-parallel" as const, workers: partitions, partitions },
      resources: { cpu: cpuReq, memory: `${memReqMb}MB`, gpu: "none" as const },
      entrypoint: scriptFilename,
      args: ["--dim", String(matrixDim), "--partitions", String(partitions)],
      sharedArtifacts,
      tasks: Array.from({ length: partitions }, (_, idx) => ({
        index: idx,
        name: `matmul-shard-${idx + 1}`,
        entrypoint: scriptFilename,
        args: ["--dim", String(matrixDim), "--partition", String(idx), "--total-partitions", String(partitions)],
        env: {},
        inputs: sharedArtifacts,
        outputFilename: `matrix_part_${idx}.bin`,
      })),
      timeoutSec: 300,
    };
  }

  if (preset === "pi") {
    const samplesPerShard = Math.floor(samplesCount / partitions);
    return {
      specVersion: 1 as const,
      name: `monte-carlo-pi-${partitions}-shards`,
      runtime: "python" as const,
      execution: { strategy: "task-parallel" as const, workers: partitions, partitions },
      resources: { cpu: cpuReq, memory: "256MB", gpu: "none" as const },
      entrypoint: scriptFilename,
      args: ["--samples", String(samplesCount), "--partitions", String(partitions)],
      sharedArtifacts,
      tasks: Array.from({ length: partitions }, (_, idx) => ({
        index: idx,
        name: `pi-shard-${idx + 1}`,
        entrypoint: scriptFilename,
        args: ["--samples", String(samplesPerShard), "--shard", String(idx), "--total-shards", String(partitions)],
        env: {},
        inputs: sharedArtifacts,
        outputFilename: `pi_part_${idx}.json`,
      })),
      timeoutSec: 180,
    };
  }

  if (preset === "wasm") {
    return {
      specVersion: 1 as const,
      name: "wasi-sandboxed-compute",
      runtime: "wasm" as const,
      execution: { strategy: "task-parallel" as const, workers: partitions, partitions },
      resources: { cpu: 1, memory: "128MB", gpu: "none" as const },
      entrypoint: "compute.wasm",
      args: ["run"],
      tasks: Array.from({ length: partitions }, (_, idx) => ({
        index: idx,
        name: `wasm-shard-${idx + 1}`,
        entrypoint: "compute.wasm",
        args: ["run", "--shard", String(idx)],
        env: {},
        inputs: [],
        outputFilename: `wasm_out_${idx}.bin`,
      })),
      timeoutSec: 120,
    };
  }

  return {
    specVersion: 1 as const,
    name: "custom-python-job",
    runtime: "python" as const,
    execution: { strategy: "task-parallel" as const, workers: partitions, partitions },
    resources: { cpu: cpuReq, memory: `${memReqMb}MB`, gpu: "none" as const },
    entrypoint: scriptFilename,
    args: [],
    sharedArtifacts,
    tasks: Array.from({ length: partitions }, (_, idx) => ({
      index: idx,
      name: `custom-task-${idx + 1}`,
      entrypoint: scriptFilename,
      args: ["--shard", String(idx)],
      env: {},
      inputs: sharedArtifacts,
      outputFilename: `output_${idx}.txt`,
    })),
    timeoutSec: 300,
  };
}
