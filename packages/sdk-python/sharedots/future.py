"""Future and asynchronous completion abstractions for Sharedots remote executions."""

import time
from typing import Any, List, Optional

try:
    import cloudpickle as serializer
except ImportError:
    import pickle as serializer

from .exceptions import JobTimeoutError, RemoteExecutionError, SharedotsError
from .room import Room


class SharedotsFuture:
    """A Future representing the eventual result of a distributed compute task."""

    def __init__(
        self,
        room: Room,
        job_id: str,
        task_index: int = 0,
        task_id: Optional[str] = None,
    ):
        self.room = room
        self.job_id = job_id
        self.task_index = task_index
        self.task_id = task_id
        self._cached_result: Optional[Any] = None
        self._is_resolved = False
        self._last_snapshot: Optional[dict] = None

    def done(self) -> bool:
        """Returns True if the remote task has completed, failed, or was cancelled."""
        if self._is_resolved:
            return True
        detail = self.room.get_job(self.job_id)
        self._last_snapshot = detail
        status = detail.get("status")
        return status in ("completed", "failed", "cancelled")

    @property
    def status(self) -> str:
        """Returns the current execution status (queued, running, completed, failed, cancelled)."""
        if self._is_resolved:
            return "completed"
        if not self._last_snapshot:
            self._last_snapshot = self.room.get_job(self.job_id)
        return self._last_snapshot.get("status", "unknown")

    @property
    def progress(self) -> float:
        """Returns execution progress percentage (0.0 to 100.0)."""
        if self._is_resolved:
            return 100.0
        if not self._last_snapshot:
            self._last_snapshot = self.room.get_job(self.job_id)
        prog = self._last_snapshot.get("progress", {})
        return float(prog.get("percent", 0.0))

    def result(self, timeout: Optional[float] = None, poll_interval: float = 0.2) -> Any:
        """Waits for task completion and returns the unpickled result.

        Raises:
            JobTimeoutError: If the task exceeds timeout seconds.
            RemoteExecutionError: If the remote task raised an exception on the worker.
            SharedotsError: If the job was cancelled or encountered a system fault.
        """
        if self._is_resolved:
            return self._cached_result

        start_time = time.time()
        while True:
            detail = self.room.get_job(self.job_id)
            self._last_snapshot = detail
            status = detail.get("status")

            if status == "completed":
                break
            elif status == "failed":
                err_msg = detail.get("errorMessage") or "Job execution failed"
                err_code = detail.get("errorCode") or "EXECUTION_FAILED"
                raise RemoteExecutionError(f"{err_code}: {err_msg}")
            elif status == "cancelled":
                raise SharedotsError(f"Job {self.job_id} was cancelled")

            if timeout is not None and (time.time() - start_time) > timeout:
                raise JobTimeoutError(f"Job {self.job_id} timed out after {timeout} seconds")

            time.sleep(poll_interval)

        # Job completed — resolve the specific task output artifact
        tasks = detail.get("tasks", [])
        output_artifact_id = None

        task_info = None
        if self.task_id:
            task_info = next((t for t in tasks if t.get("taskId") == self.task_id), None)
        if not task_info:
            task_info = next((t for t in tasks if t.get("taskIndex") == self.task_index), None)
        if not task_info and self.task_index < len(tasks):
            task_info = tasks[self.task_index]

        if task_info:
            out = task_info.get("output")
            if out and isinstance(out, dict):
                output_artifact_id = out.get("artifactId")

        # Fallback to result artifact if tasks list output was empty
        if not output_artifact_id:
            res_obj = detail.get("result") or {}
            output_artifact_id = res_obj.get("resultArtifactId")

        if not output_artifact_id:
            raise SharedotsError(f"Job {self.job_id} task {self.task_index} completed without an output artifact")

        # Download artifact and unpickle
        artifact_bytes = self.room.download_artifact(output_artifact_id)
        out_data = serializer.loads(artifact_bytes)

        if not isinstance(out_data, dict) or "success" not in out_data:
            # Direct raw return
            self._cached_result = out_data
            self._is_resolved = True
            return out_data

        if not out_data.get("success"):
            err = out_data.get("error") or {}
            raise RemoteExecutionError(
                error_message=err.get("message", "Remote task execution failed"),
                error_type=err.get("type"),
                remote_traceback=err.get("traceback"),
            )

        self._cached_result = out_data.get("result")
        self._is_resolved = True
        return self._cached_result

    def cancel(self, reason: str = "Cancelled by client") -> dict:
        """Cancels this job on the coordinator."""
        return self.room.cancel_job(self.job_id, reason=reason)


def gather(futures: List[SharedotsFuture], timeout: Optional[float] = None) -> List[Any]:
    """Waits for a list of SharedotsFutures and returns their results in order."""
    start_time = time.time()
    results = []
    for f in futures:
        remaining_timeout = None
        if timeout is not None:
            elapsed = time.time() - start_time
            if elapsed >= timeout:
                raise JobTimeoutError(f"gather() timed out after {timeout} seconds")
            remaining_timeout = timeout - elapsed
        results.append(f.result(timeout=remaining_timeout))
    return results
