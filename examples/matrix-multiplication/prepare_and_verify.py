import argparse
import json
import os
import sys
import time
import numpy as np


def cmd_generate(args: argparse.Namespace) -> None:
    os.makedirs(args.out_dir, exist_ok=True)
    n = args.size
    partitions = args.partitions
    rng = np.random.default_rng(args.seed)

    # Generate deterministic float32 dense matrices A (N x N) and B (N x N)
    a = rng.standard_normal((n, n), dtype=np.float32)
    b = rng.standard_normal((n, n), dtype=np.float32)

    # Measure genuine local single-process NumPy computation time
    t0 = time.perf_counter()
    c_ref = np.matmul(a, b).astype(np.float32, copy=False)
    single_machine_ms = (time.perf_counter() - t0) * 1000.0

    b_path = os.path.join(args.out_dir, "B.npy")
    ref_path = os.path.join(args.out_dir, "C_ref.npy")
    np.save(b_path, b)
    np.save(ref_path, c_ref)

    # Split A horizontally into `partitions` contiguous row blocks
    blocks = []
    base_rows = n // partitions
    remainder = n % partitions
    row_cursor = 0
    for idx in range(partitions):
        rows = base_rows + (1 if idx < remainder else 0)
        row_end = row_cursor + rows
        a_block = np.ascontiguousarray(a[row_cursor:row_end, :])
        block_name = f"A_block_{idx}.npy"
        block_path = os.path.join(args.out_dir, block_name)
        np.save(block_path, a_block)
        blocks.append(
            {
                "index": idx,
                "rowStart": row_cursor,
                "rowEnd": row_end,
                "rows": rows,
                "path": block_path,
            }
        )
        row_cursor = row_end

    plan = {
        "matrixSize": n,
        "dtype": "float32",
        "partitions": partitions,
        "singleMachineMs": round(single_machine_ms, 3),
        "bPath": b_path,
        "refPath": ref_path,
        "blocks": blocks,
    }
    plan_path = os.path.join(args.out_dir, "plan.json")
    with open(plan_path, "w", encoding="utf-8") as f:
        json.dump(plan, f, indent=2)

    print(json.dumps(plan))


def cmd_verify(args: argparse.Namespace) -> None:
    c_ref = np.load(args.ref)
    c_dist = np.load(args.dist)

    if c_ref.shape != c_dist.shape:
        print(
            json.dumps(
                {
                    "ok": False,
                    "error": f"Shape mismatch: expected {c_ref.shape}, got {c_dist.shape}",
                }
            )
        )
        sys.exit(1)

    if c_ref.dtype != c_dist.dtype:
        print(
            json.dumps(
                {
                    "ok": False,
                    "error": f"Dtype mismatch: expected {c_ref.dtype}, got {c_dist.dtype}",
                }
            )
        )
        sys.exit(1)

    abs_diff = np.abs(c_ref - c_dist)
    max_abs_err = float(np.max(abs_diff))
    mean_abs_err = float(np.mean(abs_diff))
    ok = bool(np.allclose(c_ref, c_dist, rtol=1e-3, atol=1e-2))

    report = {
        "ok": ok,
        "shape": list(c_dist.shape),
        "dtype": str(c_dist.dtype),
        "maxAbsError": max_abs_err,
        "meanAbsError": mean_abs_err,
    }
    print(json.dumps(report))
    if not ok:
        sys.exit(1)


def main() -> None:
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="cmd", required=True)

    g = sub.add_parser("generate")
    g.add_argument("--size", type=int, default=2048)
    g.add_argument("--partitions", type=int, default=4)
    g.add_argument("--seed", type=int, default=42)
    g.add_argument("--out-dir", required=True)
    g.set_defaults(func=cmd_generate)

    v = sub.add_parser("verify")
    v.add_argument("--ref", required=True)
    v.add_argument("--dist", required=True)
    v.set_defaults(func=cmd_verify)

    args = parser.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()
