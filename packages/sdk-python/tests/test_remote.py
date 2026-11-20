"""Tests for RemoteFunction and @client.remote decorator."""

import unittest
from unittest.mock import MagicMock

from sharedots.client import Client
from sharedots.remote import RemoteFunction, remote
from sharedots.room import Room


class TestRemoteDecorator(unittest.TestCase):
    def setUp(self):
        self.mock_room = MagicMock(spec=Room)
        self.mock_room.room_id = "test-room"
        self.mock_room.upload_artifact.return_value = {
            "artifactId": "art-12345",
            "filename": "mock.pkl",
            "sha256": "abcdef",
            "sizeBytes": 100,
        }
        self.mock_room.submit.return_value = {
            "jobId": "job-mock-999",
            "status": "queued",
        }

    def test_local_execution(self):
        def multiply(x, y):
            return x * y

        rf = RemoteFunction(multiply, room=self.mock_room, cpu=2, memory="1GB")
        self.assertEqual(rf.local(6, 7), 42)

    def test_client_remote_decorator(self):
        client = Client(coordinator="http://localhost:4000", room_id="room-1", token="secret")
        client.active_room = self.mock_room

        @client.remote(cpu=4, memory="2GB", gpu=True)
        def compute_pow(base, exp):
            return base ** exp

        self.assertIsInstance(compute_pow, RemoteFunction)
        self.assertEqual(compute_pow.cpu, 4.0)
        self.assertEqual(compute_pow.memory, "2GB")
        self.assertTrue(compute_pow.gpu)
        self.assertEqual(compute_pow.local(2, 8), 256)

        # Calling submit sends spec to room
        future = compute_pow(2, 8)
        self.assertEqual(future.job_id, "job-mock-999")
        self.mock_room.submit.assert_called_once()

        spec = self.mock_room.submit.call_args[0][0]
        self.assertEqual(spec["runtime"], "python")
        self.assertEqual(spec["resources"]["cpu"], 4.0)
        self.assertEqual(spec["resources"]["memory"], "2GB")
        self.assertEqual(spec["resources"]["gpu"], "required")

    def test_map_dispatches_batched_spec(self):
        client = Client(coordinator="http://localhost:4000", room_id="room-1", token="secret")
        client.active_room = self.mock_room

        @client.remote
        def square(x):
            return x * x

        # Mock get_job and download_artifact for future resolution
        import cloudpickle as serializer

        self.mock_room.get_job.return_value = {
            "jobId": "job-mock-999",
            "status": "completed",
            "tasks": [
                {"output": {"artifactId": "art-out-0"}},
                {"output": {"artifactId": "art-out-1"}},
                {"output": {"artifactId": "art-out-2"}},
            ],
            "result": {"resultArtifactId": "art-out-0"},
        }
        self.mock_room.download_artifact.side_effect = [
            serializer.dumps({"success": True, "result": 1}),
            serializer.dumps({"success": True, "result": 4}),
            serializer.dumps({"success": True, "result": 9}),
        ]

        results = square.map([1, 2, 3])
        self.assertEqual(results, [1, 4, 9])

        # Verify the submitted spec had 3 tasks
        spec = self.mock_room.submit.call_args[0][0]
        self.assertEqual(len(spec["tasks"]), 3)
        self.assertEqual(spec["execution"]["partitions"], 3)


if __name__ == "__main__":
    unittest.main()
