# Privacy Policy

**Last updated:** November 2026

This document describes what data Sharedots collects, processes, and stores — and what it does not.

Sharedots is a **self-hosted, open-source** distributed compute platform. There is no Sharedots cloud service, no central server operated by the maintainers, and no data transmitted to any third-party service by the software itself.

---

## 1. What Sharedots Is

Sharedots software (this repository) is a toolkit you deploy and operate yourself:

- **Coordinator**: runs on your machine or your server.
- **Worker Daemons**: run on machines you control.
- **SDK / CLI / TUI**: runs in your development environment.
- **Dashboard**: runs on your machine or your server.

**The Sharedots project maintainers do not operate any servers, receive any telemetry, or collect any data from your deployments.**

---

## 2. Data Collected and Processed by the Software You Deploy

When you run Sharedots, the components you operate collect and process the following data **entirely within your infrastructure**:

### 2.1 Coordinator

| Data | Storage | Purpose | Retention |
|---|---|---|---|
| Room IDs, names, HMAC secrets | SQLite (`SHAREDOTS_DATA_DIR`) | Room creation and authentication | Until manually deleted or room is removed |
| Worker IDs, hostnames, capabilities (CPU cores, RAM, GPU model, Python version) | SQLite | Scheduling and resource matching | Until worker leaves or Coordinator restarts (depending on config) |
| Job specifications, status, results | SQLite | Job tracking and result retrieval | Until artifact TTL expires (`SHAREDOTS_ARTIFACT_TTL_MS`, default 24 h) |
| Task assignments, retry counts, error messages | SQLite | Task lifecycle management | Linked to job retention |
| Artifact binary data (serialised function inputs/outputs) | Filesystem (`SHAREDOTS_DATA_DIR`) | Compute input/output transfer | TTL-based automatic eviction (default 24 h) |
| Pino-structured log entries | stdout / log sink you configure | Operational observability | Determined by your log management setup |

### 2.2 Worker Daemon

| Data | Storage | Purpose | Retention |
|---|---|---|---|
| Stable Worker ID | Filesystem (`SHAREDOTS_STATE_DIR`) | Consistent identity across reconnects | Until `sharedots worker leave` or manual deletion |
| Task workspace files | Filesystem (`SHAREDOTS_WORK_DIR`) | Ephemeral task execution | Cleaned up after each task completes |
| Artifact cache (SHA-256-keyed) | Filesystem (`SHAREDOTS_WORK_DIR`) | LRU cache to avoid redundant downloads | LRU eviction up to `--cache-max-mb` |
| Hardware capabilities | In-memory only | Sent to Coordinator on registration | Not persisted locally |
| Worker daemon logs | stdout / file log you configure | Operational observability | Determined by your log management setup |

### 2.3 CLI and SDK

| Data | Storage | Purpose | Retention |
|---|---|---|---|
| Room ID, Coordinator URL, auth token | `~/.sharedots/worker-config.json` | Persist `worker join` configuration | Until `sharedots worker leave` or manual deletion |
| Worker PID | `~/.sharedots/worker.pid` | Daemon lifecycle management | Removed on `worker stop` |
| Worker log output | `~/.sharedots/worker.log` | Local log access via `worker logs` | Not automatically rotated — manage manually |

### 2.4 Dashboard

The Next.js Dashboard makes REST API calls to the Coordinator URL you configure. No data is sent to any external service. No analytics, tracking scripts, or third-party SDKs are embedded in the Dashboard.

---

## 3. Data NOT Collected

Sharedots does **not** collect, transmit, or share:

- Telemetry, usage analytics, or crash reports.
- Personal identifying information of any kind.
- IP addresses (beyond what your OS network stack handles locally).
- The content of your compute jobs, function code, or results — this data never leaves your infrastructure.
- Any data with the Sharedots project maintainers or any third party.

---

## 4. Personal Data Considerations for Your Deployments

If you expose a Sharedots Coordinator to other users (e.g., a shared lab cluster, a team compute mesh), you become the **data controller** for any personal data processed by your deployment. You are responsible for:

- Ensuring appropriate access controls (HMAC room secrets, API key, TLS).
- Informing users of your deployment what data you log and retain.
- Complying with applicable privacy regulations (GDPR, CCPA, etc.) for your jurisdiction and use case.
- Defining and enforcing your own data retention and deletion policy beyond the software defaults.

As a practical minimum:
- Set `SHAREDOTS_ARTIFACT_TTL_MS` to the shortest TTL that meets your operational needs.
- Rotate room secrets regularly.
- Apply appropriate filesystem-level access controls to `SHAREDOTS_DATA_DIR`.

---

## 5. Third-Party Dependencies

Sharedots uses open-source libraries. These libraries do not independently transmit data to third parties during normal operation. You can audit the full dependency tree via `pnpm list --depth=Infinity` and `cargo tree`.

Notable runtime dependencies:
- `better-sqlite3` — SQLite embedded database (local only).
- `ws` — WebSocket server (local network only).
- `pino` — structured logging (stdout only).
- `wasmtime` — WASM runtime (local sandboxed execution only).
- `cloudpickle`, `numpy` — Python serialisation and compute (local only).

---

## 6. Data Security

The security measures Sharedots implements to protect the data it processes are described in [SECURITY.md](SECURITY.md). Key points:

- HMAC-SHA256 authentication for all inter-component communication.
- SHA-256 artifact integrity verification.
- Process-tree isolation for task execution.
- Optional TLS for all network transport.

---

## 7. Children's Privacy

Sharedots is a developer tool not directed at children. It does not knowingly collect any information from children under the age of 13 (or the applicable age of digital consent in your jurisdiction).

---

## 8. Changes to This Document

If material changes are made to Sharedots that affect what data the software processes, this file will be updated and the change noted in the commit message and release notes.

---

## 9. Contact

For privacy-related questions about the Sharedots open-source project:

- Open a [GitHub Discussion](https://github.com/Rachit-Tiwari-7/SHAREDOTS/discussions).
- File an issue labelled `privacy`.

For questions about how a **specific deployment** of Sharedots handles your data, contact the operator of that deployment directly — the project maintainers have no visibility into third-party deployments.
