"""Sharedots Python SDK Exceptions."""

from typing import Optional


class SharedotsError(Exception):
    """Base exception for all Sharedots errors."""
    pass


class AuthenticationError(SharedotsError):
    """Raised when authentication with the Coordinator fails."""
    pass


class ArtifactError(SharedotsError):
    """Raised when artifact upload, download, or verification fails."""
    pass


class JobTimeoutError(SharedotsError):
    """Raised when waiting for a job or task times out."""
    pass


class RemoteExecutionError(SharedotsError):
    """Raised when a remote worker task raises an unhandled exception.

    Attributes:
        error_type: Name of the remote exception class.
        error_message: String message of the exception.
        remote_traceback: Full traceback captured on the remote worker node.
    """

    def __init__(
        self,
        error_message: str,
        error_type: Optional[str] = None,
        remote_traceback: Optional[str] = None,
    ):
        self.error_type = error_type or "Exception"
        self.error_message = error_message
        self.remote_traceback = remote_traceback

        formatted = f"Remote task failed with {self.error_type}: {self.error_message}"
        if self.remote_traceback:
            formatted += f"\n--- Remote Worker Traceback ---\n{self.remote_traceback}"
        super().__init__(formatted)
