# Universal Communication Protocol

## Transport & Framing
- **Control plane**: Persistent WebSockets (`/ws`) carrying binary MessagePack frames.
- **Maximum control frame size**: `262,144` bytes (`256 KB`). Frames exceeding this limit are rejected immediately with `FRAME_TOO_LARGE` / protocol close.
- **Data plane**: Bulk inputs and outputs never traverse WebSockets; they use the Coordinator HTTP Artifact Store (`/api/artifacts/*`) with chunked transfers, HTTP `Range` resume, and SHA-256 verification.

## Serialization Compatibility
- **TypeScript**: `msgpackr` configured with `{ useRecords: false, structuredClone: false }` encoding plain JS objects as MessagePack maps.
- **Rust**: `serde` + `rmp_serde::to_vec_named` (struct-as-map encoding) and `rmp_serde::from_slice`.
- **Cross-language verification**: Canonical fixtures in `packages/protocol/fixtures/*.msgpack` are verified in both Vitest (TypeScript) and `cargo test` (Rust).
- **JSON Schema**: Generated from Zod into `packages/protocol/schema/*.json` via `zod-to-json-schema`.

## Envelope Format
```json
{
  "v": 1,
  "id": "uuid-v4",
  "ts": 1730000000000,
  "from": "worker-id-or-coordinator-or-client",
  "type": "worker.heartbeat",
  "payload": {}
}
```

## Protocol Version Negotiation
Every connection sends `v: 1`. If a peer receives an unsupported major protocol version, it responds with an `error` message (`code: "UNSUPPORTED_PROTOCOL_VERSION"`) specifying supported versions and closes the socket cleanly.

## Message Types & Telemetry Schemas
- Worker lifecycle: `worker.register`, `worker.heartbeat` (supports optional `systemTelemetry`: processes, services, `gpuAdapters`, `network`, `disk`, `taskManager`), `worker.status`
- Job lifecycle: `job.submit`, `job.accepted`, `job.cancel`, `job.completed`, `job.failed`, `job.log`
- Task & Work-Stealing lifecycle: `task.assign`, `task.pull`, `task.yield`, `task.started`, `task.progress`, `task.completed`, `task.failed`
- Artifacts: `artifact.request`, `artifact.response`
- Control: `ack`, `error`
- HTTP Daemon Log Relay: `POST /api/daemon-logs` & `GET /api/logs` (HMAC room-signed TUI/daemon log streaming)

## Authentication & Manifest Signing
- **Transport Auth**: `HMAC-SHA256(roomSecret, "${method}\n${path}\n${timestamp}\n${roomId}")` passed via `x-sharedots-room`, `x-sharedots-ts`, `x-sharedots-sig` headers (or WebSocket query/headers on upgrade).
- **Job Manifest Signature**: Coordinator signs canonical task execution manifests with `HMAC-SHA256(roomSecret, canonicalManifestJson)`. Workers verify the signature before spawning any executor process.
