"""Sharedots Python SDK — Universal Distributed Compute & Remote Execution."""

from .client import Client, connect
from .exceptions import (
    ArtifactError,
    AuthenticationError,
    JobTimeoutError,
    RemoteExecutionError,
    SharedotsError,
)
from .future import SharedotsFuture, gather
from .remote import RemoteFunction, remote
from .room import Room

__version__ = "0.1.0"

__all__ = [
    "Client",
    "connect",
    "Room",
    "remote",
    "RemoteFunction",
    "SharedotsFuture",
    "gather",
    "SharedotsError",
    "RemoteExecutionError",
    "AuthenticationError",
    "JobTimeoutError",
    "ArtifactError",
]
