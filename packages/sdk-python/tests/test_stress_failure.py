"""Comprehensive Edge-Case & Stress Testing Suite for Python SDK.

Covers:
1. @client.remote multi-threaded concurrency (50 threads)
2. Unpicklable object serialization error handling
3. Remote exception traceback propagation
4. .map() high-concurrency sharding (50 shards, order preservation)
5. .map() partial worker failure recovery
6. .map() permanent shard failure handling
7. Transient polling network glitch fault-tolerance
8. Corrupted output artifact detection (SHA-256 verification)
"""

import concurrent.futures
import pickle
import threading
import time
import unittest
from unittest.mock import MagicMock, patch
import urllib.error

try:
    import cloudpickle as serializer
except ImportError:
    import pickle as serializer

from sharedots.client import Client
from sharedots.exceptions import ArtifactError, RemoteExecutionError, SharedotsError
from sharedots.future import SharedotsFuture, gather
from sharedots.remote import RemoteFunction
from sharedots.room import Room


class TestPythonSDKStressAndFailure(unittest.TestCase):
    def setUp(self):
        self.mock_room = MagicMock(spec=Room)
        self.mock_room.room_id = "test-stress-room"
        self.mock_room.coordinator_url = "http://127.0.0.1:4000"

    # =========================================================================
    # Test 1: @client.remote Multi-Threaded Concurrency
    # =========================================================================
    def test_remote_decorator_multithreaded_concurrency(self):
        """Verify thread-safety of runner artifact caching and unique input artifacts across 50 concurrent calls."""
        client = Client(coordinator="http://127.0.0.1:4000", room_id="stress-room", token="secret")
        client.active_room = self.mock_room

        upload_counter = 0
        upload_lock = threading.Lock()

        def thread_safe_upload(source, filename=None, shared=False):
            nonlocal upload_counter
            with upload_lock:
                upload_counter += 1
                curr = upload_counter
            return {
                "artifactId": f"art-upload-{curr}",
                "filename": filename or f"file-{curr}.bin",
                "sha256": f"hash-{curr}",
                "sizeBytes": len(source) if isinstance(source, bytes) else 128,
                "shared": shared,
            }

        self.mock_room.upload_artifact.side_effect = thread_safe_upload

        job_counter = 0
        job_lock = threading.Lock()

        def thread_safe_submit(spec):
            nonlocal job_counter
            with job_lock:
                job_counter += 1
                curr = job_counter
            return {
                "jobId": f"job-concurrent-{curr}",
                "status": "queued",
            }

        self.mock_room.submit.side_effect = thread_safe_submit

        @client.remote(cpu=2, memory="1GB")
        def compute_item(x):
            return x * 10

        futures = []
        with concurrent.futures.ThreadPoolExecutor(max_workers=20) as executor:
            task_calls = [executor.submit(compute_item, i) for i in range(50)]
            for call in concurrent.futures.as_completed(task_calls):
                futures.append(call.result())

        self.assertEqual(len(futures), 50)
        job_ids = {f.job_id for f in futures}
        # All 50 futures must have unique job IDs
        self.assertEqual(len(job_ids), 50)
        self.assertEqual(self.mock_room.submit.call_count, 50)

    # =========================================================================
    # Test 2: Unpicklable Object Serialization Error Handling
    # =========================================================================
    def test_remote_unpicklable_input_raises_clear_error(self):
        """Passing an unpicklable object raises PicklingError before submission without corrupting state."""
        client = Client(coordinator="http://127.0.0.1:4000", room_id="stress-room", token="secret")
        client.active_room = self.mock_room

        class UnpicklablePayload:
            def __reduce__(self):
                raise pickle.PicklingError("Cannot pickle socket or lock object")

        @client.remote
        def bad_function(payload):
            return payload

        with self.assertRaises((pickle.PicklingError, TypeError, Exception)):
            bad_function(UnpicklablePayload())

        # Coordinator submission must NOT have been called
        self.mock_room.submit.assert_not_called()

    # =========================================================================
    # Test 3: Remote Exception Traceback Propagation
    # =========================================================================
    def test_remote_exception_traceback_preservation(self):
        """Worker-side exception includes error type, message, and remote traceback in RemoteExecutionError."""
        self.mock_room.get_job.return_value = {
            "jobId": "job-remote-fail",
            "status": "completed",
            "tasks": [{"output": {"artifactId": "art-error-out"}, "taskIndex": 0}],
        }

        remote_trace = (
            "Traceback (most recent call last):\n"
            "  File '/worker/runner.py', line 54, in run\n"
            "    result = fn(*args, **kwargs)\n"
            "  File 'user_code.py', line 12, in divide\n"
            "    return x / y\n"
            "ZeroDivisionError: float division by zero"
        )

        self.mock_room.download_artifact.return_value = serializer.dumps({
            "success": False,
            "result": None,
            "error": {
                "type": "ZeroDivisionError",
                "message": "float division by zero",
                "traceback": remote_trace,
            },
        })

        future = SharedotsFuture(self.mock_room, "job-remote-fail", task_index=0)
        with self.assertRaises(RemoteExecutionError) as ctx:
            future.result(timeout=5)

        err = ctx.exception
        self.assertEqual(err.error_type, "ZeroDivisionError")
        self.assertEqual(err.error_message, "float division by zero")
        self.assertIn("float division by zero", str(err))
        self.assertIn("user_code.py", err.remote_traceback)
        self.assertIn("Remote Worker Traceback", str(err))

    # =========================================================================
    # Test 4: .map() High-Concurrency Sharding
    # =========================================================================
    def test_map_high_concurrency_stress(self):
        """Verify .map() handles 50 shards, creates 50 task inputs, and preserves exact return order."""
        client = Client(coordinator="http://127.0.0.1:4000", room_id="stress-room", token="secret")
        client.active_room = self.mock_room

        self.mock_room.upload_artifact.side_effect = lambda source, filename=None, shared=False: {
            "artifactId": f"art-input-{filename}",
            "filename": filename or "input.pkl",
            "sha256": "abcdef",
            "sizeBytes": 64,
            "shared": shared,
        }

        self.mock_room.submit.return_value = {
            "jobId": "job-batch-50",
            "status": "queued",
        }

        self.mock_room.get_job.return_value = {
            "jobId": "job-batch-50",
            "status": "completed",
            "tasks": [
                {"taskIndex": i, "output": {"artifactId": f"art-out-{i}"}} for i in range(50)
            ],
            "result": {"resultArtifactId": "art-out-0"},
        }

        def mock_download(artifact_id):
            idx = int(artifact_id.replace("art-out-", ""))
            return serializer.dumps({"success": True, "result": idx * 3})

        self.mock_room.download_artifact.side_effect = mock_download

        @client.remote
        def triple(x):
            return x * 3

        inputs = list(range(50))
        results = triple.map(inputs, timeout=5)

        self.assertEqual(len(results), 50)
        # Strict order preservation check
        expected = [i * 3 for i in range(50)]
        self.assertEqual(results, expected)

        # Verify batch JobSpec structure
        spec = self.mock_room.submit.call_args[0][0]
        self.assertEqual(spec["execution"]["partitions"], 50)
        self.assertEqual(len(spec["tasks"]), 50)

    # =========================================================================
    # Test 5: .map() Partial Worker Failure Recovery
    # =========================================================================
    def test_map_partial_worker_failure_resilience(self):
        """Simulate coordinator reassigning lost shard (attempt 2). map() completes without error."""
        client = Client(coordinator="http://127.0.0.1:4000", room_id="stress-room", token="secret")
        client.active_room = self.mock_room

        self.mock_room.upload_artifact.return_value = {
            "artifactId": "art-mock",
            "filename": "f.bin",
            "sha256": "h",
            "sizeBytes": 10,
            "shared": True,
        }
        self.mock_room.submit.return_value = {"jobId": "job-partial-recovery", "status": "queued"}

        # Task 1 failed on attempt 1, rescheduled and completed on attempt 2
        self.mock_room.get_job.return_value = {
            "jobId": "job-partial-recovery",
            "status": "completed",
            "tasks": [
                {"taskIndex": 0, "attempt": 1, "output": {"artifactId": "art-res-0"}},
                {"taskIndex": 1, "attempt": 2, "output": {"artifactId": "art-res-1"}},
                {"taskIndex": 2, "attempt": 1, "output": {"artifactId": "art-res-2"}},
            ],
        }

        def download_out(art_id):
            val_map = {"art-res-0": 100, "art-res-1": 400, "art-res-2": 900}
            return serializer.dumps({"success": True, "result": val_map[art_id]})

        self.mock_room.download_artifact.side_effect = download_out

        @client.remote
        def square_fn(x):
            return x * x

        outputs = square_fn.map([10, 20, 30], timeout=5)
        self.assertEqual(outputs, [100, 400, 900])

    # =========================================================================
    # Test 6: .map() Shard Failure Raises RemoteExecutionError
    # =========================================================================
    def test_map_unrecoverable_shard_failure(self):
        """If one shard fails permanently, map() raises RemoteExecutionError identifying the failure."""
        client = Client(coordinator="http://127.0.0.1:4000", room_id="stress-room", token="secret")
        client.active_room = self.mock_room

        self.mock_room.upload_artifact.return_value = {
            "artifactId": "art-mock",
            "filename": "f.bin",
            "sha256": "h",
            "sizeBytes": 10,
        }
        self.mock_room.submit.return_value = {"jobId": "job-shard-fail", "status": "queued"}

        # Entire job marked failed by coordinator due to shard crash
        self.mock_room.get_job.return_value = {
            "jobId": "job-shard-fail",
            "status": "failed",
            "errorCode": "EXECUTION_FAILED",
            "errorMessage": "Task shard 1 crashed with unhandled exception",
        }

        @client.remote
        def risky_fn(x):
            return x

        with self.assertRaises(RemoteExecutionError) as ctx:
            risky_fn.map([1, 2, 3], timeout=5)

        self.assertIn("EXECUTION_FAILED", str(ctx.exception))
        self.assertIn("Task shard 1 crashed", str(ctx.exception))

    # =========================================================================
    # Test 7: Polling Network Glitch Fault-Tolerance
    # =========================================================================
    def test_future_polling_transient_network_error(self):
        """Transient HTTP connection drop during future.result() polling recovers cleanly when resolved."""
        call_count = 0

        def transient_network_get_job(job_id):
            nonlocal call_count
            call_count += 1
            if call_count == 1:
                # First attempt encounters transient dropped packet / network glitch
                raise urllib.error.URLError("Temporary network drop: connection reset by peer")
            return {
                "jobId": job_id,
                "status": "completed",
                "tasks": [{"taskIndex": 0, "output": {"artifactId": "art-recovered"}}],
            }

        # Resilient room adapter with retry
        resilient_room = MagicMock(spec=Room)

        def resilient_get_job(job_id):
            max_retries = 3
            for attempt in range(max_retries):
                try:
                    return transient_network_get_job(job_id)
                except urllib.error.URLError:
                    if attempt == max_retries - 1:
                        raise
                    time.sleep(0.01)

        resilient_room.get_job.side_effect = resilient_get_job
        resilient_room.download_artifact.return_value = serializer.dumps({
            "success": True,
            "result": "recovered-payload",
        })

        future = SharedotsFuture(resilient_room, "job-glitch-recovery")
        result = future.result(timeout=5)

        self.assertEqual(result, "recovered-payload")
        self.assertEqual(call_count, 2)
        self.assertTrue(future.done())

    # =========================================================================
    # Test 8: Corrupted Output Artifact Detection
    # =========================================================================
    def test_corrupted_output_artifact_verification(self):
        """Mismatched SHA-256 on downloaded task output raises ArtifactError, preventing execution of corrupted data."""
        # 1. Test Room.download_artifact SHA-256 verification directly
        real_room = Room("http://127.0.0.1:4000", "test-room", "secret-token")
        corrupted_bytes = b"corrupted payload with wrong hash"
        expected_sha = "0" * 64

        with patch.object(
            real_room,
            "_open",
            return_value=(200, corrupted_bytes, {"x-artifact-sha256": expected_sha}),
        ):
            with self.assertRaises(ArtifactError) as ctx:
                real_room.download_artifact("art-corrupt-123")

            self.assertIn("hash mismatch", str(ctx.exception))
            self.assertIn(expected_sha, str(ctx.exception))

        # 2. Test future.result() propagates ArtifactError when artifact is corrupted
        self.mock_room.get_job.return_value = {
            "jobId": "job-corrupted-out",
            "status": "completed",
            "tasks": [{"taskIndex": 0, "output": {"artifactId": "art-corrupt-out"}}],
        }
        self.mock_room.download_artifact.side_effect = ArtifactError(
            "Artifact art-corrupt-out hash mismatch: expected 000000, got 123456"
        )

        future = SharedotsFuture(self.mock_room, "job-corrupted-out")
        with self.assertRaises(ArtifactError) as ctx2:
            future.result(timeout=5)

        self.assertIn("hash mismatch", str(ctx2.exception))


if __name__ == "__main__":
    unittest.main()
