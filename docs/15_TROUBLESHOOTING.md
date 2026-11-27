# Troubleshooting

Quick fixes for common local development and worker connectivity issues.

## Worker Keeps Reconnecting / `Connection failed; backing off`

```mermaid
flowchart TD
    ERR["Daemon logs:<br/>Connection failed; backing off"] --> CHK1{"Are older detached daemons<br/>still running in background?"}
    CHK1 -->|"Yes"| STOP["Run: sharedots worker stop<br/>(or Stop-Process on old PIDs)"]
    CHK1 -->|"No"| CHK2{"Is Coordinator reachable<br/>and does roomId/token exist?"}
    CHK2 -->|"Hosted Render reset"| LOCAL["Switch to Local (:4000)<br/>or create fresh room via TUI"]
    CHK2 -->|"Wrong secret or clock skew"| SYNC["Check --room-id, --token,<br/>and system clock drift (±300s)"]
```

- By design, `sharedots-daemon` loops with exponential backoff until the room connection succeeds or the process exits (`sharedots worker stop`).
- If you created a new room earlier without stopping a previously detached daemon, old PIDs can keep appending reconnect warnings into `~/.sharedots/worker.log`. Stop stale processes with `sharedots worker stop` (or `Stop-Process -Id <PID>` on Windows).

---

## Dashboard Shows `"No node connected"` After Idle Time

- Hosted Coordinator instances (such as Render free tier) reset in-memory/ephemeral rooms and disconnect workers if they restart or sleep. See [03_HOSTED_VS_LOCAL.md](./03_HOSTED_VS_LOCAL.md) for details and production fixes.
- For rock-solid local testing, start `pnpm coordinator:dev` (port `4000`), run `pnpm --filter @sharedots/tui dev` with `$env:SHAREDOTS_COORDINATOR="http://127.0.0.1:4000"`, and click **Use Local (:4000)** in Dashboard **Settings** (or press **`w`** inside the TUI).

---

## Seeing `HMAC-SHA256` Signature Errors When Submitting Jobs

- Every `/api/coordinator/jobs` call signs payloads with your active Room Secret.
- Press **`w`** inside the Ink TUI to launch `/dashboard?room=...&token=...` with credentials automatically attached, or paste your secret inside **Settings -> Room Authentication Secret**.

---

## Worker Does Not Advertise `"python"` Runtime

- Ensure Python 3 and `numpy` are installed (`python -c "import numpy; print(numpy.__version__)"`).
- On Windows, Microsoft Store `python3.exe` stubs can fail; Sharedots probes `python3`, `python`, and `py -3` and pins the first working interpreter. Check **>_ Logs** or `sharedots worker logs`.

---

## `better-sqlite3` Native Binding Error

- Run `pnpm rebuild better-sqlite3` cleanly inside the repo root.

---

## `apps/web-backend` Build Fails with `'cp' is not recognized` on Windows

- `apps/web-backend` TypeScript compiles fine (`pnpm --dir apps/web-backend exec tsc --noEmit`). When running on Windows CMD/PowerShell, either run via Git Bash or use compiled `node dist/index.js` after `tsc`.

---

## Web Dashboard Auth: Judge Bypass vs. Guest Demo vs. Real Account

- **Clicking `Judge Bypass` vs. logging in with an account:** `Judge Bypass` sets a client `judgeMode=1` cookie, clears any prior backend session/cache, and displays the `Judge` profile (`judge@sharedots.dev`) on `/dashboard`. Logging in, verifying MFA, or signing up clears `judgeMode=1` automatically and displays your real MongoDB account (`user.name`, `user.email`, real 2FA status).
- **Direct access to `/home` or `/sessions` redirects to `/login`:** Both routes require real backend `accessToken` / `refreshToken` cookies; `Judge Bypass` and `Guest Demo` are intentionally restricted to `/dashboard` preview mode.
- **Disabling Judge Bypass or requiring login in strict production deployments:** Set `NEXT_PUBLIC_ALLOW_JUDGE_LOGIN=false` (hides and blocks Judge Bypass) and `NEXT_PUBLIC_REQUIRE_AUTH=true` in `apps/web-frontend` before running `next build`.
