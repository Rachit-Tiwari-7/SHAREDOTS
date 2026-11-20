"""Cryptographic and HMAC authentication utilities matching @sharedots/protocol."""

import hashlib
import hmac
import time
from typing import Dict, Union


def compute_request_signature(
    room_secret: str,
    method: str,
    path: str,
    timestamp_sec: Union[int, str],
    room_id: str,
) -> str:
    """Computes HMAC-SHA256 signature for authenticating HTTP requests to Coordinator."""
    canonical = f"{method.upper()}\n{path}\n{str(timestamp_sec)}\n{room_id}"
    return hmac.new(
        room_secret.encode("utf-8"),
        canonical.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def auth_headers(
    room_secret: str,
    room_id: str,
    method: str,
    path: str,
    timestamp_sec: Union[int, None] = None,
) -> Dict[str, str]:
    """Generates standard Sharedots room authentication HTTP headers."""
    ts = timestamp_sec if timestamp_sec is not None else int(time.time())
    sig = compute_request_signature(room_secret, method, path, ts, room_id)
    return {
        "x-sharedots-room": room_id,
        "x-sharedots-ts": str(ts),
        "x-sharedots-sig": sig,
    }


def sha256_bytes(data: bytes) -> str:
    """Computes hexadecimal SHA-256 digest of binary payload."""
    return hashlib.sha256(data).hexdigest()
