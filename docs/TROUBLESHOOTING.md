# Troubleshooting

## Worker Does Not Advertise `"python"` Runtime
- Ensure Python 3 and `numpy` are installed (`python -c "import numpy; print(numpy.__version__)"`).
- On Windows, the Microsoft Store `python3.exe` alias can fail when invoked directly; Sharedots probes `python3`, `python`, and `py -3` and pins the first working interpreter where `import numpy` succeeds. Check worker startup logs (`sharedots worker logs`) to see probe output.

## `better-sqlite3` Native Binding Error
- Run `pnpm rebuild better-sqlite3` (Node 20/22 prebuilt binaries are supported automatically when build scripts are approved in pnpm).

## Worker Keeps Reconnecting / `AUTH_FAILED`
- Verify the `--room-id` and `--token` (`roomSecret`) match the Coordinator's room.
- Check system clocks across machines: HMAC auth rejects timestamps skewed by more than ±300 seconds.

## `FRAME_TOO_LARGE` WebSocket Errors
- Control-plane WebSocket messages are strictly limited to 256 KB. Upload inputs and outputs via the HTTP ArtifactStore (`/api/artifacts/*`) instead of embedding large payloads in job specs.

## `./scripts/e2e.sh` Port Conflicts
- `./scripts/e2e.sh` selects a clean local port (default `4199`, overridable via `E2E_PORT`) and cleans up all child processes on `EXIT`. If a previous run was externally terminated, check for lingering `sharedots-daemon` or `node` processes listening on that port.
