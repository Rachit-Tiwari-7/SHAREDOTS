# Security Policy

## Supported Versions

The following versions of Sharedots currently receive security fixes:

| Version | Supported |
|---|---|
| `main` branch (latest) | ✅ Active |
| `0.1.x` releases | ✅ Active |
| Older pre-release commits | ❌ Not supported |

> **Note:** Sharedots is currently in active development (pre-1.0). We strongly recommend always running the latest commit on `main` or the latest tagged release.

---

## Reporting a Vulnerability

**Please do not open a public GitHub issue for security vulnerabilities.** Public disclosure before a fix is available puts all users at risk.

### Private Disclosure Channel

Report vulnerabilities privately using one of the following methods:

1. **GitHub Private Security Advisory** (preferred):
   Navigate to [Security → Advisories → New draft security advisory](https://github.com/Rachit-Tiwari-7/SHAREDOTS/security/advisories/new) on the repository. This channel is encrypted and visible only to maintainers.

2. **Email:**
   Send a detailed report to **[TBD — security@sharedots.dev]** (PGP key will be published when available).
   - Use the subject line: `[SHAREDOTS SECURITY] <brief description>`
   - Encrypt the message if possible.

### What to Include

- Affected component(s): Coordinator, Daemon, SDK, Protocol, Dashboard.
- Affected version(s) or commit SHA.
- Description of the vulnerability and its impact.
- Step-by-step reproduction instructions.
- Proof-of-concept code (if available) — redacted or access-controlled is fine.
- Suggested fix or mitigation (optional but appreciated).

---

## Response & Triage Timeline

| Step | Target |
|---|---|
| **Acknowledgement** | Within **48 hours** of receipt |
| **Initial triage & severity assessment** | Within **5 business days** |
| **Fix development & internal testing** | Within **14 days** for Critical/High; best-effort for Medium/Low |
| **Coordinated public disclosure** | After fix is merged; embargo agreed with reporter |
| **CVE request** (if warranted) | Maintainers will file; reporter credited unless anonymity requested |

We follow [responsible disclosure](https://en.wikipedia.org/wiki/Coordinated_vulnerability_disclosure): reporters are credited in the security advisory and release notes (unless anonymity is requested).

---

## Security Architecture Overview

Understanding Sharedots' security model helps identify what is in-scope and what is by design:

### Authentication

- **Room secrets**: Each compute room is provisioned with a cryptographically random HMAC secret. All SDK/worker interactions are signed using HMAC-SHA256.
- **API Key**: Coordinators optionally require a global `SHAREDOTS_API_KEY` for all HTTP endpoints, providing an additional authentication layer for multi-tenant deployments.
- **TLS**: The Coordinator supports TLS via `SHAREDOTS_TLS_CERT` / `SHAREDOTS_TLS_KEY`. **TLS is strongly recommended for all non-localhost deployments.**

### Artifact Integrity

- Every artifact uploaded to the Coordinator is verified with a SHA-256 hash.
- Workers verify artifact SHA-256 before execution begins.
- Job manifests are HMAC-signed to prevent tampering in transit.

### Worker Sandboxing

- Each task executes in an isolated subprocess with a scrubbed environment.
- Python tasks run under `RLIMIT_AS` (Unix) or RSS watchdog (cross-platform) to bound memory consumption.
- WASM tasks run under Wasmtime with fuel metering, `StoreLimits`, and epoch preemption — no host filesystem access except explicitly mounted `/input` (read-only) and `/output` (read-write) directories.
- Process-tree timeouts enforce wall-clock limits; `SIGKILL` is used to guarantee cleanup of all child processes.

### Network

- Control-plane frames are limited to 256 KB to bound memory amplification attacks.
- The Coordinator validates all incoming MessagePack frames against Zod schemas before processing.
- Artifact chunks are validated against expected SHA-256 as they arrive.

### What Is NOT Currently Hardened (Known Limitations)

- **Python `cloudpickle` deserialization**: Arbitrary Python function execution is inherently a trust boundary. Workers should only be run in environments where you trust all room members. Do not expose the Coordinator to untrusted networks without additional controls.
- **No network egress restriction**: Worker subprocesses can make arbitrary outbound network connections. Isolate worker machines at the network level if this is a concern.
- **No multi-tenancy isolation between rooms**: The Coordinator is designed as a trusted-network tool. Rooms share the same SQLite and artifact store; a malicious room member with valid credentials could attempt resource exhaustion.
- **TLS not enforced by default**: HTTP transport is used by default; TLS must be explicitly configured.

---

## Security Best Practices for Deployers

1. **Always use TLS** in production. Configure `SHAREDOTS_TLS_CERT` and `SHAREDOTS_TLS_KEY`, or place the Coordinator behind a TLS-terminating reverse proxy (nginx, Caddy, Cloudflare Tunnel).
2. **Set `SHAREDOTS_API_KEY`** to a strong random value for any internet-accessible Coordinator.
3. **Network-isolate worker machines.** Workers should only be reachable from the Coordinator; block inbound internet access with a firewall.
4. **Use Tailscale** (the TUI integrates with Tailscale LocalAPI) for private mesh networking between machines over untrusted networks.
5. **Rotate room secrets** regularly for long-running rooms.
6. **Keep dependencies updated.** Run `pnpm audit` and `cargo audit` as part of your deployment pipeline.
7. **Monitor the Coordinator logs** (Pino structured JSON) for unexpected authentication failures or unusual task submission patterns.
8. **Restrict `SHAREDOTS_DATA_DIR`** filesystem permissions to the user running the Coordinator process.

---

## Security Best Practices for Contributors

- Never commit secrets, tokens, API keys, or passwords to the repository.
- Dependencies must be pinned in `pnpm-lock.yaml` and `Cargo.lock` — always commit lock files.
- Run `pnpm audit` and `cargo audit` before opening a PR that changes dependencies.
- Do not introduce `unsafe` Rust code without a mandatory safety comment and maintainer approval.
- Avoid deserializing untrusted data without schema validation — all protocol messages must pass Zod validation on the Coordinator side.
- When adding new IPC mechanisms, document the trust model clearly.
