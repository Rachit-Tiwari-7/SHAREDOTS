"""Top-level Sharedots Client for managing rooms and remote compute decorators."""

import json
from typing import Any, Callable, Dict, Optional, Union
import urllib.error
import urllib.parse
import urllib.request

from .exceptions import AuthenticationError, SharedotsError
from .remote import RemoteFunction
from .room import Room


class Client:
    """Entry point for connecting to a Sharedots coordinator cluster."""

    def __init__(
        self,
        coordinator: str = "https://sharedots.onrender.com",
        room_id: Optional[str] = None,
        token: Optional[str] = None,
    ):
        self.coordinator_url = coordinator.rstrip("/")
        self.token = token
        self.active_room: Optional[Room] = None

        if room_id and token:
            self.active_room = Room(self.coordinator_url, room_id, token)

    def _check_render_notice(self, reason: Any) -> str:
        if "onrender.com" in self.coordinator_url:
            return (
                f"\n💡 [Render Free Tier Notice] The coordinator at {self.coordinator_url} appears to be sleeping.\n"
                "   Render's free tier spins down after 15 min of inactivity. Please give it ~30-50 seconds to wake up and retry!"
            )
        return ""

    def health(self) -> Dict[str, Any]:
        """Queries coordinator health status and protocol version."""
        url = f"{self.coordinator_url}/api/health"
        req = urllib.request.Request(url, method="GET")
        try:
            with urllib.request.urlopen(req) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.URLError as e:
            notice = self._check_render_notice(e.reason)
            raise SharedotsError(f"Failed to reach coordinator at {self.coordinator_url}: {e.reason}{notice}")

    def overview(self) -> Dict[str, Any]:
        """Queries overall cluster telemetry (total workers, cores, memory)."""
        url = f"{self.coordinator_url}/api/overview"
        req = urllib.request.Request(url, method="GET")
        try:
            with urllib.request.urlopen(req) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.URLError as e:
            notice = self._check_render_notice(e.reason)
            raise SharedotsError(f"Failed to reach coordinator at {self.coordinator_url}: {e.reason}{notice}")

    def create_room(self, name: Optional[str] = None) -> Room:
        """Creates a new authenticated room on the coordinator."""
        url = f"{self.coordinator_url}/api/rooms"
        payload = json.dumps({"name": name or "mesh-room"}).encode("utf-8")
        headers = {"content-type": "application/json"}
        req = urllib.request.Request(url, data=payload, headers=headers, method="POST")

        try:
            with urllib.request.urlopen(req) as resp:
                data = json.loads(resp.read().decode("utf-8"))
        except urllib.error.URLError as e:
            raise SharedotsError(f"Failed to reach coordinator at {self.coordinator_url}: {e.reason}")

        room = Room(
            coordinator_url=self.coordinator_url,
            room_id=data["roomId"],
            token=data["secret"],
        )
        self.active_room = room
        if not self.token:
            self.token = data["secret"]
        return room

    def connect(self, room_id: str, token: Optional[str] = None) -> Room:
        """Connects to an existing room using its room ID and authentication token."""
        effective_token = token or self.token
        if not effective_token:
            raise AuthenticationError("A room token (secret) is required to connect to a room")

        # Verify room exists on coordinator
        url = f"{self.coordinator_url}/api/rooms/{urllib.parse.quote(room_id)}"
        try:
            req = urllib.request.Request(url, method="GET")
            with urllib.request.urlopen(req) as resp:
                if resp.status != 200:
                    raise SharedotsError(f"Room {room_id} not found on coordinator")
        except urllib.error.HTTPError as e:
            if e.code == 404:
                raise SharedotsError(f"Room {room_id} not found on coordinator")
            raise

        room = Room(self.coordinator_url, room_id, effective_token)
        self.active_room = room
        return room

    def remote(
        self,
        fn: Optional[Callable[..., Any]] = None,
        *,
        cpu: float = 1.0,
        memory: str = "512MB",
        gpu: bool = False,
        timeout_sec: int = 600,
        max_attempts: int = 3,
        name: Optional[str] = None,
    ) -> Union[RemoteFunction, Callable[[Callable[..., Any]], RemoteFunction]]:
        """Decorator binding a function to this Client's active room for distributed execution.

        Usage:
            client = sd.Client(coordinator="...", room_id="...", token="...")

            @client.remote(cpu=2, memory="1GB", gpu=True)
            def process_tensor(data):
                return data * 2

            future = process_tensor(my_data)
            result = future.result()
        """
        def decorator(target_fn: Callable[..., Any]) -> RemoteFunction:
            if not self.active_room:
                raise SharedotsError(
                    "No active room connected. Call client.create_room() or client.connect(...) first."
                )
            return RemoteFunction(
                fn=target_fn,
                room=self.active_room,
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


def connect(
    room: str,
    token: str,
    coordinator: str = "https://sharedots.onrender.com",
) -> Client:
    """Connects directly to an existing room and returns an authenticated Client instance."""
    return Client(coordinator=coordinator, room_id=room, token=token)
