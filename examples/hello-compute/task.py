import json
import os
import platform
import socket
import numpy as np


def main() -> None:
    out_path = os.environ["SHAREDOTS_OUTPUT_PATH"]
    arr = np.arange(1, 1001, dtype=np.float32)
    result = {
        "hostname": socket.gethostname(),
        "platform": platform.platform(),
        "numpyVersion": np.__version__,
        "sum": float(np.sum(arr)),
        "mean": float(np.mean(arr)),
    }
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2)
    print(f"hello-compute completed on {result['hostname']} sum={result['sum']}", flush=True)


if __name__ == "__main__":
    main()
