"""Remote function decorator and distributed task dispatch abstractions."""

import functools
import inspect
from pathlib import Path
from typing import Any, Callable, Dict, Iterable, List, Optional, Union

try:
    import cloudpickle as serializer
except ImportError:
    import pickle as serializer

from .future import SharedotsFuture, gather
from .room import Room


def _get_runner_source() -> bytes:
    """Returns the raw source bytes of runner.py for worker execution."""
    runner_file = Path(__file__).parent / "runner.py"
    if runner_file.exists():
        return runner_file.read_bytes()
    # Inline fallback if packaged as zip
    import inspect
    from . import runner
    return inspect.getsource(runner).encode("utf-8")


class RemoteFunction:
    """Wraps a Python callable to enable distributed execution across the Sharedots mesh."""

    def __init__(
        self,
        fn: Callable[..., Any],
        room: Room,
        cpu: float = 1.0,
        memory: str = "512MB",
        gpu: bool = False,
        timeout_sec: int = 600,
        max_attempts: int = 3,
        name: Optional[str] = None,
    ):
        self.fn = fn
        self.room = room
        self.cpu = max(1.0, float(cpu))
        self.memory = memory
        self.gpu = bool(gpu)
        self.timeout_sec = int(timeout_sec)
        self.max_attempts = int(max_attempts)
        self.name = name or getattr(fn, "__name__", "remote_task")

        # Cache uploaded runner artifact per room instance
        self._runner_artifact: Optional[dict] = None

    def _ensure_runner_artifact(self) -> dict:
        if self._runner_artifact is None:
            runner_bytes = _get_runner_source()
            self._runner_artifact = self.room.upload_artifact(
                source=runner_bytes,
                filename="runner.py",
                shared=True,
            )
        return self._runner_artifact

    def local(self, *args: Any, **kwargs: Any) -> Any:
        """Executes the function locally in the current process (for testing & debugging)."""
        return self.fn(*args, **kwargs)

    def submit(self, *args: Any, **kwargs: Any) -> SharedotsFuture:
        """Submits the function for remote execution and returns a SharedotsFuture."""
        runner_ref = self._ensure_runner_artifact()

        # Serialize function + arguments
        task_payload = {
            "fn": self.fn,
            "args": args,
            "kwargs": kwargs,
        }
        serialized_input = serializer.dumps(task_payload)

        input_artifact = self.room.upload_artifact(
            source=serialized_input,
            filename="task_input.pkl",
            shared=False,
        )

        job_name = f"{self.name}-job"
        spec = {
            "specVersion": 1,
            "name": job_name,
            "runtime": "python",
            "execution": {
                "strategy": "task-parallel",
                "workers": "auto",
                "partitions": 1,
            },
            "resources": {
                "cpu": self.cpu,
                "memory": self.memory,
                "gpu": "required" if self.gpu else "optional",
            },
            "timeoutSec": self.timeout_sec,
            "retry": {"maxAttempts": self.max_attempts},
            "sharedArtifacts": [runner_ref],
            "tasks": [
                {
                    "index": 0,
                    "name": f"{self.name}-task-0",
                    "entrypoint": "runner.py",
                    "args": ["task_input.pkl"],
                    "inputs": [input_artifact],
                    "outputFilename": "task_output.pkl",
                }
            ],
        }

        job_resp = self.room.submit(spec)
        job_id = job_resp.get("jobId") or job_resp.get("id")
        return SharedotsFuture(self.room, job_id, task_index=0)

    def __call__(self, *args: Any, **kwargs: Any) -> SharedotsFuture:
        """Default invocation dispatches execution to cluster and returns a Future."""
        return self.submit(*args, **kwargs)

    def map(self, iterable: Iterable[Any], timeout: Optional[float] = None) -> List[Any]:
        """Dispatches multiple calls as a batched parallel job across cluster nodes.

        Accepts an iterable of arguments:
            - If items are tuples, they are expanded as positional args: `fn(*item)`
            - If items are dicts, they are expanded as keyword args: `fn(**item)`
            - Otherwise, items are passed as single positional arg: `fn(item)`
        """
        runner_ref = self._ensure_runner_artifact()
        items = list(iterable)
        if not items:
            return []

        tasks = []
        for idx, item in enumerate(items):
            if isinstance(item, tuple):
                args = item
                kwargs = {}
            elif isinstance(item, dict):
                args = ()
                kwargs = item
            else:
                args = (item,)
                kwargs = {}

            task_payload = {
                "fn": self.fn,
                "args": args,
                "kwargs": kwargs,
            }
            serialized_input = serializer.dumps(task_payload)
            input_artifact = self.room.upload_artifact(
                source=serialized_input,
                filename=f"task_input_{idx}.pkl",
                shared=False,
            )

            tasks.append({
                "index": idx,
                "name": f"{self.name}-shard-{idx}",
                "entrypoint": "runner.py",
                "args": [f"task_input_{idx}.pkl"],
                "inputs": [input_artifact],
                "outputFilename": f"task_output_{idx}.pkl",
            })

        job_name = f"{self.name}-batch-{len(items)}"
        spec = {
            "specVersion": 1,
            "name": job_name,
            "runtime": "python",
            "execution": {
                "strategy": "task-parallel",
                "workers": "auto",
                "partitions": len(tasks),
            },
            "resources": {
                "cpu": self.cpu,
                "memory": self.memory,
                "gpu": "required" if self.gpu else "optional",
            },
            "timeoutSec": self.timeout_sec,
            "retry": {"maxAttempts": self.max_attempts},
            "sharedArtifacts": [runner_ref],
            "tasks": tasks,
        }

        job_resp = self.room.submit(spec)
        job_id = job_resp.get("jobId") or job_resp.get("id")

        # Create futures for every shard in this batched job
        futures = [SharedotsFuture(self.room, job_id, task_index=i) for i in range(len(tasks))]
        return gather(futures, timeout=timeout)


def remote(
    fn: Optional[Callable[..., Any]] = None,
    *,
    room: Optional[Room] = None,
    cpu: float = 1.0,
    memory: str = "512MB",
    gpu: bool = False,
    timeout_sec: int = 600,
    max_attempts: int = 3,
    name: Optional[str] = None,
) -> Union[RemoteFunction, Callable[[Callable[..., Any]], RemoteFunction]]:
    """Decorator to convert a Python function into a distributed RemoteFunction."""
    def decorator(target_fn: Callable[..., Any]) -> RemoteFunction:
        if room is None:
            raise ValueError(
                "A Room instance is required to decorate with @remote. "
                "Use @client.remote(...) or pass room=room to @remote."
            )
        return RemoteFunction(
            fn=target_fn,
            room=room,
            cpu=cpu,
            memory=memory,
            gpu=gpu,
            timeout_sec=timeout_sec,
            max_attempts=max_attempts,
            name=name,
        )

    if fn is not None:
        return decorator(fn)
    return decorator
