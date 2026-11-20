"""Tests for cryptographic HMAC authentication matching @sharedots/protocol."""

import unittest
from sharedots.crypto import compute_request_signature, auth_headers, sha256_bytes


class TestCrypto(unittest.TestCase):
    def test_compute_request_signature_golden_vector(self):
        # Known test vector from protocol test suite
        secret = "test-secret"
        sig = compute_request_signature(
            room_secret=secret,
            method="POST",
            path="/api/jobs",
            timestamp_sec="1234567890",
            room_id="room-1",
        )
        self.assertEqual(
            sig,
            "bf47fdeeb675ba342e324d6bcb79de3f39376b94cef1674664aa3a51b9ddebe5",
        )

    def test_auth_headers(self):
        headers = auth_headers(
            room_secret="my-secret",
            room_id="room-alpha",
            method="GET",
            path="/api/artifacts/123",
            timestamp_sec=1600000000,
        )
        self.assertEqual(headers["x-sharedots-room"], "room-alpha")
        self.assertEqual(headers["x-sharedots-ts"], "1600000000")
        self.assertTrue(len(headers["x-sharedots-sig"]) == 64)

    def test_sha256_bytes(self):
        digest = sha256_bytes(b"hello sharedots")
        self.assertEqual(
            digest,
            "4209d34aaf6ad9ae66171babc0814663a59dd581306fc9a1c30a5adde621256b",
        )

    def test_room_request_canonical_path_strips_query_params(self):
        from sharedots.room import Room
        room = Room("http://127.0.0.1:4000", "room-1", "test-secret")
        req = room._request("POST", "/api/artifacts/upload?filename=runner.py&shared=true")
        sig = req.headers["X-sharedots-sig"]
        expected_sig = compute_request_signature(
            room_secret="test-secret",
            method="POST",
            path="/api/artifacts/upload",
            timestamp_sec=req.headers["X-sharedots-ts"],
            room_id="room-1",
        )
        self.assertEqual(sig, expected_sig)


if __name__ == "__main__":
    unittest.main()
