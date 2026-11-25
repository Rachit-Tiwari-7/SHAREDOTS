# Self-Hosting Remote-Dots Server (`hbbs` & `hbbr`)

Remote-Dots uses the open-source `rustdesk/rustdesk-server` (`hbbs` rendezvous/ID server and `hbbr` relay server) for peer discovery, NAT traversal, and encrypted relay fallback.

## Required Ports

Open the following ports in your VPS firewall / cloud security group (e.g., Azure NSG, UFW):

| Port | Protocol | Service | Purpose |
| :--- | :--- | :--- | :--- |
| `21115` | TCP | `hbbs` | NAT type test |
| `21116` | TCP & UDP | `hbbs` | ID registration, heartbeat (UDP), TCP hole punching |
| `21117` | TCP | `hbbr` | Relay traffic |
| `21118` | TCP | `hbbs` | WebSocket support (optional web clients) |
| `21119` | TCP | `hbbr` | WebSocket relay support |

## Quick Deployment on Ubuntu Linux VPS (e.g., Azure for Students)

1. **Install Docker & Docker Compose**:
   ```bash
   curl -fsSL https://get.docker.com | sh
   sudo usermod -aG docker $USER
   ```

2. **Copy `services/rustdesk/docker/` to your VPS**:
   ```bash
   cd /opt/remote-dots-server
   cp .env.example .env
   # Edit .env and set RENDEZVOUS_HOST to your VPS public IP or domain
   ```

3. **Open firewall ports (UFW example)**:
   ```bash
   sudo ufw allow 21115/tcp
   sudo ufw allow 21116/tcp
   sudo ufw allow 21116/udp
   sudo ufw allow 21117/tcp
   sudo ufw allow 21118/tcp
   sudo ufw allow 21119/tcp
   ```

4. **Start the server**:
   ```bash
   docker compose up -d
   ```

5. **Retrieve your Public Key (`RS_PUB_KEY`)**:
   On first startup, `hbbs` generates an Ed25519 keypair in `./data/id_ed25519` and `./data/id_ed25519.pub`.
   ```bash
   cat ./data/id_ed25519.pub
   ```

6. **Bake Server & Key into Client Builds (Optional)**:
   Set `RENDEZVOUS_SERVER` and `RS_PUB_KEY` in your build environment before compiling Windows or Android clients:
   ```powershell
   $env:RENDEZVOUS_SERVER="your-vps-ip-or-domain.example.com"
   $env:RS_PUB_KEY="your-base64-public-key-from-id_ed25519.pub"
   ```
   Users can still override the ID Server and Relay Server at runtime under **Settings -> Network -> ID/Relay Server**.
