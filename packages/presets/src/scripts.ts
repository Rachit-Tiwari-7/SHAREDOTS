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

export const PRESET_SCRIPTS = {
  "monte_carlo.py": MONTE_CARLO_SCRIPT,
  "workload.py": WORKLOAD_SCRIPT,
  "matrix_block.py": MATRIX_SYNTHETIC_SCRIPT,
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
