"""Monte Carlo simulation script for Sharedots V2 TUI preset.
Estimates Pi and stochastic distribution across worker partitions.
"""
import argparse
import json
import os
import random
import sys
import time

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--trials", type=int, default=2500)
    parser.add_argument("--seed", type=int, default=1000)
    args, _ = parser.parse_known_args()

    random.seed(args.seed)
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
        "trials": args.trials,
        "seed": args.seed,
        "inside": inside,
        "pi_estimate": pi_estimate,
        "duration_sec": round(duration, 4),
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
