import json
import os
import sys
import numpy as np


def main() -> None:
    frame_start = int(sys.argv[1]) if len(sys.argv) > 1 else 0
    frame_count = int(sys.argv[2]) if len(sys.argv) > 2 else 4
    width, height = 320, 180
    out_path = os.environ["SHAREDOTS_OUTPUT_PATH"]

    xs = np.linspace(-1.0, 1.0, width, dtype=np.float32)
    ys = np.linspace(-1.0, 1.0, height, dtype=np.float32)
    grid_x, grid_y = np.meshgrid(xs, ys)

    frames = []
    for f in range(frame_start, frame_start + frame_count):
        phase = f * 0.25
        r = (0.5 + 0.5 * np.sin(grid_x * 4.0 + phase)) * 255
        g = (0.5 + 0.5 * np.cos(grid_y * 4.0 - phase)) * 255
        b = (0.5 + 0.5 * np.sin((grid_x + grid_y) * 3.0 + phase)) * 255
        frame = np.stack([r, g, b], axis=-1).astype(np.uint8)
        frames.append(frame)

    batch = np.stack(frames, axis=0)
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    np.save(out_path, batch)
    print(f"[video-rendering] Rendered frames {frame_start}..{frame_start + frame_count - 1} shape={batch.shape}", flush=True)


if __name__ == "__main__":
    main()
