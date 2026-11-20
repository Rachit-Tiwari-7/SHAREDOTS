"""Standalone worker task runner executed inside the Sharedots daemon Python environment.

This module is uploaded as a shared artifact and executed directly on worker nodes:
    python sharedots/runner.py [task_input_file]
"""

import os
import sys
import traceback

# Prefer cloudpickle for rich closure and function serialization, fallback to pickle
try:
    import cloudpickle as serializer
except ImportError:
    import pickle as serializer


def execute_task(input_path: str, output_path: str) -> bool:
    """Executes a serialized task and writes the result payload to output_path."""
    if not os.path.exists(input_path):
        sys.stderr.write(f"Sharedots runner: task input file not found: {input_path}\n")
        return False

    try:
        with open(input_path, "rb") as f:
            payload = serializer.load(f)
    except Exception as e:
        sys.stderr.write(f"Sharedots runner: failed to deserialize task payload: {e}\n")
        tb = traceback.format_exc()
        out_data = {
            "success": False,
            "result": None,
            "error": {
                "type": type(e).__name__,
                "message": f"Payload deserialization failed: {e}",
                "traceback": tb,
            },
        }
        write_output(output_path, out_data)
        return False

    fn = payload.get("fn")
    args = payload.get("args", ())
    kwargs = payload.get("kwargs", {})

    if not callable(fn):
        msg = f"Task payload 'fn' is not callable (got {type(fn).__name__})"
        sys.stderr.write(f"Sharedots runner: {msg}\n")
        out_data = {
            "success": False,
            "result": None,
            "error": {
                "type": "TypeError",
                "message": msg,
                "traceback": None,
            },
        }
        write_output(output_path, out_data)
        return False

    success = True
    result = None
    error = None

    try:
        result = fn(*args, **kwargs)
    except Exception as e:
        success = False
        tb = traceback.format_exc()
        error = {
            "type": type(e).__name__,
            "message": str(e),
            "traceback": tb,
        }
        sys.stderr.write(f"Sharedots runner: Task execution failed with {error['type']}: {error['message']}\n")
        sys.stderr.write(tb + "\n")

    out_data = {
        "success": success,
        "result": result,
        "error": error,
    }

    write_output(output_path, out_data)
    return success


def write_output(output_path: str, data: dict) -> None:
    """Safely serializes output data to the destination path."""
    out_dir = os.path.dirname(os.path.abspath(output_path))
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)

    with open(output_path, "wb") as f:
        serializer.dump(data, f)


def main() -> None:
    input_dir = os.environ.get("SHAREDOTS_INPUT_DIR", ".")
    output_path = os.environ.get("SHAREDOTS_OUTPUT_PATH", "task_output.pkl")

    task_file = sys.argv[1] if len(sys.argv) > 1 else "task_input.pkl"
    if not os.path.isabs(task_file):
        task_file = os.path.join(input_dir, task_file)

    success = execute_task(task_file, output_path)
    sys.exit(0 if success else 1)


if __name__ == "__main__":
    main()
