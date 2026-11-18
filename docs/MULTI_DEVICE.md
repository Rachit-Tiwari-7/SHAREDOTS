# Connecting Multiple Physical Devices

## LAN Setup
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
   Build or copy the `sharedots-daemon` binary (and optionally the CLI) to each machine, then run:
   ```bash
   sharedots worker join <ROOM_ID> --coordinator http://192.168.1.50:4000 --token <ROOM_SECRET>
   sharedots worker start --cpu-limit 75 --memory-limit 8192
   ```
   On machines with an NVIDIA GPU that should contribute GPU compute, add `--gpu`.

## Production / WAN Security
- Configure TLS on the Coordinator (`SHAREDOTS_TLS_CERT` and `SHAREDOTS_TLS_KEY`) and connect workers via `https://` (`wss://`).
- Never expose an unencrypted Coordinator (`http://` / `ws://`) directly to the public internet. For WAN clusters across home/cloud machines, place nodes inside a private overlay network (e.g., Tailscale or WireGuard) in addition to TLS + HMAC room tokens.
- Ensure TCP port `4000` (or your configured port) is open in the host firewall on Machine A.
