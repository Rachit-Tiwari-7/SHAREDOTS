# Connecting Multiple Physical Devices

## Easy Room Join (TUI / Dashboard 1-Click Installer)
1. **Host Machine (Machine A):** Launch Coordinator (`HOST=0.0.0.0 PORT=4000 pnpm coordinator:dev`) or use a persistent hosted instance (see [03_HOSTED_VS_LOCAL.md](./03_HOSTED_VS_LOCAL.md)).
2. **Create a Room & Copy Invite:** Run `sharedots up` / `pnpm --filter @sharedots/tui dev` (`Tab 1`) or click **`+ Add Server`** inside the Web Dashboard to copy the `sd_join_...` code or 1-line PowerShell/Bash installer.
3. **Additional Laptops (Machine B, C...):** Run the 1-line installer or `sharedots join <sd_join_CODE>`. Each machine appears separately in **Active servers** with its own hardware metrics, services, and tasks.

## Manual LAN Setup
1. **Machine A (Coordinator Host)**:
   Start the Coordinator bound to all interfaces:
   ```bash
   HOST=0.0.0.0 PORT=4000 pnpm coordinator:start
   ```
   Find Machine A's LAN IP (e.g., `192.168.1.50`).

2. **Create a Room**:
   ```bash
   sharedots room create --coordinator http://192.168.1.50:4000
   ```
   Share the resulting `ROOM_ID` and `ROOM_SECRET` securely with the other machines.

3. **Machine B & Machine C (Workers)**:
   Start the worker daemon (`sharedots-daemon` or fallback `node-worker`):
   ```bash
   sharedots worker join <ROOM_ID> --coordinator http://192.168.1.50:4000 --token <ROOM_SECRET>
   sharedots worker start --cpu-limit 75 --memory-limit 8192
   ```
   On machines with an NVIDIA GPU that should contribute GPU compute, add `--gpu`.

## Production / WAN Security
- Configure TLS on the Coordinator (`SHAREDOTS_TLS_CERT` and `SHAREDOTS_TLS_KEY`) and connect workers via `https://` (`wss://`).
- Never expose an unencrypted Coordinator (`http://` / `ws://`) directly to the public internet. For WAN clusters across home/cloud machines, place nodes inside a private overlay network (e.g., Tailscale or WireGuard) in addition to TLS + HMAC room tokens.
- Ensure TCP port `4000` (or your configured port) is open in the host firewall on Machine A.
