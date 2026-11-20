"""Tests for worker runner execution logic."""

import os
import tempfile
import unittest

try:
    import cloudpickle as serializer
except ImportError:
    import pickle as serializer

from sharedots.runner import execute_task


def sample_add(a, b):
    return a + b


def sample_fail(msg):
    raise ValueError(f"Intentionally failed: {msg}")


class TestRunner(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()

    def tearDown(self):
        self.temp_dir.cleanup()

    def test_execute_successful_task(self):
        input_file = os.path.join(self.temp_dir.name, "task_input.pkl")
        output_file = os.path.join(self.temp_dir.name, "task_output.pkl")

        payload = {
            "fn": sample_add,
            "args": (10, 32),
            "kwargs": {},
        }
        with open(input_file, "wb") as f:
            serializer.dump(payload, f)

        success = execute_task(input_file, output_file)
        self.assertTrue(success)
        self.assertTrue(os.path.exists(output_file))

        with open(output_file, "rb") as f:
            result_data = serializer.load(f)

        self.assertTrue(result_data["success"])
        self.assertEqual(result_data["result"], 42)
        self.assertIsNone(result_data["error"])

    def test_execute_failing_task_captures_traceback(self):
        input_file = os.path.join(self.temp_dir.name, "fail_input.pkl")
        output_file = os.path.join(self.temp_dir.name, "fail_output.pkl")

        payload = {
            "fn": sample_fail,
            "args": ("something went wrong",),
            "kwargs": {},
        }
        with open(input_file, "wb") as f:
            serializer.dump(payload, f)

        success = execute_task(input_file, output_file)
        self.assertFalse(success)

        with open(output_file, "rb") as f:
            result_data = serializer.load(f)

        self.assertFalse(result_data["success"])
        self.assertIsNone(result_data["result"])
        self.assertEqual(result_data["error"]["type"], "ValueError")
        self.assertIn("Intentionally failed", result_data["error"]["message"])
        self.assertIn("Traceback", result_data["error"]["traceback"])

    def test_missing_input_file(self):
        output_file = os.path.join(self.temp_dir.name, "out.pkl")
        success = execute_task("nonexistent.pkl", output_file)
        self.assertFalse(success)


if __name__ == "__main__":
    unittest.main()
