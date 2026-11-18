import os
import sys
import time
import numpy as np


def main() -> None:
    input_dir = os.environ["SHAREDOTS_INPUT_DIR"]
    output_path = os.environ["SHAREDOTS_OUTPUT_PATH"]

    a_path = os.path.join(input_dir, "A_block.npy")
    b_path = os.path.join(input_dir, "B.npy")

    t0 = time.perf_counter()
    a_block = np.load(a_path)
    b_matrix = np.load(b_path)
    t_load = time.perf_counter()

    c_block = np.matmul(a_block, b_matrix).astype(np.float32, copy=False)
    t_compute = time.perf_counter()

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    np.save(output_path, c_block)
    t_save = time.perf_counter()

    print(
        f"[matrix_block] shape={a_block.shape}x{b_matrix.shape}->{c_block.shape} "
        f"load_ms={(t_load - t0) * 1000:.2f} compute_ms={(t_compute - t_load) * 1000:.2f} "
        f"save_ms={(t_save - t_compute) * 1000:.2f}",
        flush=True,
    )


if __name__ == "__main__":
    main()
