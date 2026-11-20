"""Tests for SharedotsFuture resolution and gather utility."""

import unittest
from unittest.mock import MagicMock

try:
    import cloudpickle as serializer
except ImportError:
    import pickle as serializer

from sharedots.exceptions import RemoteExecutionError, JobTimeoutError
from sharedots.future import SharedotsFuture, gather
from sharedots.room import Room


class TestFuture(unittest.TestCase):
    def setUp(self):
        self.mock_room = MagicMock(spec=Room)

    def test_future_successful_result(self):
        self.mock_room.get_job.return_value = {
            "jobId": "job-101",
            "status": "completed",
            "tasks": [{"output": {"artifactId": "art-999"}}],
        }
        self.mock_room.download_artifact.return_value = serializer.dumps(
            {"success": True, "result": "computed-value", "error": None}
        )

        future = SharedotsFuture(self.mock_room, "job-101", task_index=0)
        res = future.result(timeout=5)
        self.assertEqual(res, "computed-value")
        self.assertTrue(future.done())

    def test_future_remote_exception(self):
        self.mock_room.get_job.return_value = {
            "jobId": "job-102",
            "status": "completed",
            "tasks": [{"output": {"artifactId": "art-error"}}],
        }
        self.mock_room.download_artifact.return_value = serializer.dumps(
            {
                "success": False,
                "result": None,
                "error": {
                    "type": "ZeroDivisionError",
                    "message": "division by zero",
                    "traceback": "Traceback ...",
                },
            }
        )

        future = SharedotsFuture(self.mock_room, "job-102", task_index=0)
        with self.assertRaises(RemoteExecutionError) as ctx:
            future.result(timeout=5)

        self.assertIn("ZeroDivisionError", str(ctx.exception))
        self.assertIn("division by zero", str(ctx.exception))

    def test_future_timeout(self):
        self.mock_room.get_job.return_value = {
            "jobId": "job-103",
            "status": "running",
            "progress": {"percent": 45.0},
        }

        future = SharedotsFuture(self.mock_room, "job-103", task_index=0)
        with self.assertRaises(JobTimeoutError):
            future.result(timeout=0.2, poll_interval=0.05)

    def test_gather_multiple_futures(self):
        self.mock_room.get_job.side_effect = [
            {"jobId": "job-a", "status": "completed", "tasks": [{"output": {"artifactId": "art-a"}}]},
            {"jobId": "job-b", "status": "completed", "tasks": [{"output": {"artifactId": "art-b"}}]},
        ]
        self.mock_room.download_artifact.side_effect = [
            serializer.dumps({"success": True, "result": "res-a"}),
            serializer.dumps({"success": True, "result": "res-b"}),
        ]

        f1 = SharedotsFuture(self.mock_room, "job-a")
        f2 = SharedotsFuture(self.mock_room, "job-b")

        results = gather([f1, f2], timeout=5)
        self.assertEqual(results, ["res-a", "res-b"])

    def test_future_task_matching_by_task_id_and_task_index(self):
        self.mock_room.get_job.return_value = {
            "jobId": "job-104",
            "status": "completed",
            "tasks": [
                {"taskId": "task-zero", "taskIndex": 0, "output": {"artifactId": "art-0"}},
                {"taskId": "task-one", "taskIndex": 1, "output": {"artifactId": "art-1"}},
            ],
        }
        self.mock_room.download_artifact.return_value = serializer.dumps(
            {"success": True, "result": "match-by-id"}
        )

        future_by_id = SharedotsFuture(self.mock_room, "job-104", task_index=99, task_id="task-one")
        res = future_by_id.result(timeout=5)
        self.assertEqual(res, "match-by-id")
        self.mock_room.download_artifact.assert_called_with("art-1")

    def test_gather_timeout_raises_error(self):
        self.mock_room.get_job.return_value = {
            "jobId": "job-hang",
            "status": "running",
        }
        f_hang = SharedotsFuture(self.mock_room, "job-hang")
        with self.assertRaises(JobTimeoutError):
            gather([f_hang], timeout=0.1)


if __name__ == "__main__":
    unittest.main()
