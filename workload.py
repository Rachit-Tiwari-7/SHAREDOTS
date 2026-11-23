"""Custom workload script for Sharedots V2 TUI preset.
Performs numeric and floating point compute across worker partitions.
"""
import argparse
import json
import math
import os
import sys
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
        "worker_pid": os.getpid()
    }

    output_path = os.environ.get("SHAREDOTS_OUTPUT_PATH")
    if output_path:
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(output, f, indent=2)

    print(json.dumps(output))

if __name__ == "__main__":
    main()
