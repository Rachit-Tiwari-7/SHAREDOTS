import json
import os
import sys
import time
import numpy as np


def main() -> None:
    task_idx = int(sys.argv[1]) if len(sys.argv) > 1 else 0
    delay_sec = float(sys.argv[2]) if len(sys.argv) > 2 else 0.5
    out_path = os.environ["SHAREDOTS_OUTPUT_PATH"]

    print(f"[batch_task] Starting task {task_idx} (delay={delay_sec}s)", flush=True)
    # Real numerical work + controllable duration for worker-loss recovery testing
    rng = np.random.default_rng(1000 + task_idx)
    mat = rng.standard_normal((256, 256), dtype=np.float32)
    prod = np.matmul(mat, mat.T)
    checksum = float(np.sum(prod))

    if delay_sec > 0:
        time.sleep(delay_sec)

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(
            {
                "taskIndex": task_idx,
                "checksum": round(checksum, 4),
                "completedAt": time.time(),
            },
            f,
        )
    print(f"[batch_task] Finished task {task_idx} checksum={checksum:.4f}", flush=True)


if __name__ == "__main__":
    main()
