"""Room client handling authenticated artifact transfer and job management."""

import json
from pathlib import Path
from typing import Any, Dict, List, Optional, Union
import urllib.error
import urllib.parse
import urllib.request

from .crypto import auth_headers, sha256_bytes
from .exceptions import ArtifactError, AuthenticationError, SharedotsError


class Room:
    """Represents an active connection to a Sharedots compute room."""

    def __init__(self, coordinator_url: str, room_id: str, token: str):
        self.coordinator_url = coordinator_url.rstrip("/")
        self.room_id = room_id
        self.token = token

    def _request(
        self,
        method: str,
        path: str,
        data: Optional[bytes] = None,
        headers: Optional[Dict[str, str]] = None,
    ) -> urllib.request.Request:
        url = f"{self.coordinator_url}{path}"
        canonical_path = path.split("?")[0]
        req_headers = auth_headers(self.token, self.room_id, method, canonical_path)
        if headers:
            req_headers.update(headers)
        return urllib.request.Request(url, data=data, headers=req_headers, method=method)

    def _open(self, req: urllib.request.Request) -> tuple[int, bytes, Dict[str, str]]:
        try:
            with urllib.request.urlopen(req) as resp:
                status = resp.status
                body = resp.read()
                resp_headers = {k.lower(): v for k, v in resp.headers.items()}
                return status, body, resp_headers
        except urllib.error.HTTPError as e:
            err_body = e.read().decode("utf-8", errors="replace")
            if e.code == 401:
                raise AuthenticationError(f"Authentication failed for room {self.room_id}: {err_body}")
            raise SharedotsError(f"HTTP {e.code} for {req.get_full_url()}: {err_body}")
        except urllib.error.URLError as e:
            notice = ""
            if "onrender.com" in self.coordinator_url:
                notice = (
                    f"\n💡 [Render Free Tier Notice] The coordinator at {self.coordinator_url} appears to be sleeping.\n"
                    "   Render's free tier spins down after 15 min of inactivity. Please give it ~30-50 seconds to wake up and retry!"
                )
            raise SharedotsError(f"Failed to reach coordinator at {self.coordinator_url}: {e.reason}{notice}")

    def upload_artifact(
        self,
        source: Union[bytes, str, Path],
        filename: Optional[str] = None,
        shared: bool = False,
        job_id: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Uploads a data payload or file as a content-addressed artifact."""
        if isinstance(source, (str, Path)):
            file_path = Path(source).resolve()
            if not file_path.exists():
                raise ArtifactError(f"Source file not found: {file_path}")
            data = file_path.read_bytes()
            resolved_name = filename or file_path.name
        else:
            data = source
            resolved_name = filename or "artifact.bin"

        sha256 = sha256_bytes(data)
        qs_params = {"filename": resolved_name}
        if shared:
            qs_params["shared"] = "true"
        if job_id:
            qs_params["jobId"] = job_id

        path_with_qs = f"/api/artifacts/upload?{urllib.parse.urlencode(qs_params)}"
        headers = {
            "content-type": "application/octet-stream",
            "x-sha256": sha256,
        }

        req = self._request("POST", path_with_qs, data=data, headers=headers)
        status, body, _ = self._open(req)

        if status not in (200, 201):
            raise ArtifactError(f"Artifact upload failed ({status}): {body.decode('utf-8', errors='replace')}")

        result = json.loads(body.decode("utf-8"))
        result["shared"] = shared
        return result

    def download_artifact(self, artifact_id: str) -> bytes:
        """Downloads and SHA-256 verifies an artifact by ID."""
        path = f"/api/artifacts/{urllib.parse.quote(artifact_id)}"
        req = self._request("GET", path)
        status, body, headers = self._open(req)

        if status != 200:
            raise ArtifactError(f"Artifact download failed ({status}): {body.decode('utf-8', errors='replace')}")

        expected_sha = headers.get("x-artifact-sha256")
        if expected_sha:
            actual_sha = sha256_bytes(body)
            if actual_sha.lower() != expected_sha.lower():
                raise ArtifactError(
                    f"Artifact {artifact_id} hash mismatch: expected {expected_sha}, got {actual_sha}"
                )

        return body

    def submit(self, spec: Dict[str, Any]) -> Dict[str, Any]:
        """Submits a JobSpec to the coordinator scheduler."""
        path = "/api/jobs"
        payload = json.dumps({"spec": spec}).encode("utf-8")
        headers = {"content-type": "application/json"}
        req = self._request("POST", path, data=payload, headers=headers)
        status, body, _ = self._open(req)

        if status not in (200, 201):
            raise SharedotsError(f"Job submission failed ({status}): {body.decode('utf-8', errors='replace')}")

        return json.loads(body.decode("utf-8"))

    def get_job(self, job_id: str) -> Dict[str, Any]:
        """Fetches the latest job status and task execution details."""
        path = f"/api/jobs/{urllib.parse.quote(job_id)}"
        req = self._request("GET", path)
        _, body, _ = self._open(req)
        return json.loads(body.decode("utf-8"))

    def cancel_job(self, job_id: str, reason: str = "Cancelled by client") -> Dict[str, Any]:
        """Cancels a queued or running job."""
        path = f"/api/jobs/{urllib.parse.quote(job_id)}/cancel"
        payload = json.dumps({"reason": reason}).encode("utf-8")
        headers = {"content-type": "application/json"}
        req = self._request("POST", path, data=payload, headers=headers)
        _, body, _ = self._open(req)
        return json.loads(body.decode("utf-8"))

    def list_workers(self) -> List[Dict[str, Any]]:
        """Lists all registered workers connected to this room."""
        path = f"/api/workers?roomId={urllib.parse.quote(self.room_id)}"
        req = self._request("GET", path)
        _, body, _ = self._open(req)
        data = json.loads(body.decode("utf-8"))
        return data.get("workers", [])
