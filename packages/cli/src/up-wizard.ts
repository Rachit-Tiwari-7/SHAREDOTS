import { execSync } from "node:child_process";
import os from "node:os";
import readline from "node:readline";
import { decodeInviteCode } from "@sharedots/protocol";
import { readConfig, startDaemonProcess, writeConfig } from "./daemon-runner.js";

export interface SystemSpecs {
  cpuCores: number;
  cpuModel: string;
  totalMemoryBytes: number;
  totalMemoryGb: number;
  gpuDetected: boolean;
  gpuName?: string;
  osName: string;
}

export function probeSystemSpecs(): SystemSpecs {
  const cpus = os.cpus();
  const cpuCores = cpus.length;
  const cpuModel = cpus[0]?.model || "Generic CPU";
  const totalMemoryBytes = os.totalmem();
  const totalMemoryGb = Math.round((totalMemoryBytes / (1024 ** 3)) * 10) / 10;
  const osName = `${os.type()} ${os.release()} (${os.arch()})`;

  let gpuDetected = false;
  let gpuName: string | undefined;

  // Check for nvidia-smi
  try {
    const smi = execSync("nvidia-smi --query-gpu=name --format=csv,noheader", {
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"],
      timeout: 1500,
    }).trim();
    if (smi) {
      gpuDetected = true;
      gpuName = smi.split("\n")[0]?.trim();
    }
  } catch {
    // No nvidia-smi, check Windows WMIC or PowerShell if win32
    if (process.platform === "win32") {
      try {
        const winGpu = execSync(
          'powershell -NoProfile -Command "(Get-CimInstance Win32_VideoController | Select-Object -ExpandProperty Name)[0]"',
          { encoding: "utf8", stdio: ["pipe", "pipe", "ignore"], timeout: 1500 },
        ).trim();
        if (winGpu && !winGpu.toLowerCase().includes("basic display") && !winGpu.toLowerCase().includes("remote")) {
          gpuDetected = true;
          gpuName = winGpu;
        }
      } catch {
        // ignore
      }
    }
  }

  return {
    cpuCores,
    cpuModel,
    totalMemoryBytes,
    totalMemoryGb,
    gpuDetected,
    gpuName,
    osName,
  };
}

export async function detectCoordinator(customUrls: string[] = []): Promise<string | null> {
  const candidateUrls = [
    ...customUrls,
    "https://sharedots.onrender.com",
    "http://127.0.0.1:4000",
    "http://localhost:4000",
  ];

  // Try checking tailscale peers if tailscale is installed
  try {
    const tsOut = execSync("tailscale status --json", {
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"],
      timeout: 1000,
    });
    const parsed = JSON.parse(tsOut) as { Peer?: Record<string, { TailscaleIPs?: string[] }> };
    if (parsed.Peer) {
      for (const peer of Object.values(parsed.Peer)) {
        if (peer.TailscaleIPs && peer.TailscaleIPs[0]) {
          candidateUrls.push(`http://${peer.TailscaleIPs[0]}:4000`);
        }
      }
    }
  } catch {
    // Tailscale not running or not installed
  }

  for (const url of candidateUrls) {
    try {
      const res = await fetch(`${url.replace(/\/+$/, "")}/api/overview`, {
        signal: AbortSignal.timeout(1000),
      });
      if (res.ok) {
        return url.replace(/\/+$/, "");
      }
    } catch {
      // transient unreachable
    }
  }

  return null;
}

export interface UpWizardOptions {
  cluster?: boolean;
  contributor?: boolean;
  joinCode?: string;
  coordinator?: string;
  yes?: boolean;
  foreground?: boolean;
}

function promptUser(query: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((res) => {
    rl.question(query, (ans) => {
      rl.close();
      res(ans.trim());
    });
  });
}

export async function runUpWizard(options: UpWizardOptions = {}): Promise<void> {
  console.log(`\n\x1b[1m\x1b[36m⚡ SHAREDOTS ZERO-CONFIG AUTO-DISCOVERY & LAUNCH WIZARD\x1b[0m\n`);

  const specs = probeSystemSpecs();
  console.log(`\x1b[32m✔ Host Hardware Detected:\x1b[0m`);
  console.log(`  • CPU:    ${specs.cpuCores} cores (${specs.cpuModel})`);
  console.log(`  • Memory: ${specs.totalMemoryGb} GB`);
  console.log(`  • GPU:    ${specs.gpuDetected ? (specs.gpuName ?? "Yes") : "None / Integrated"}`);
  console.log(`  • OS:     ${specs.osName}\n`);

  // Direct join code provided
  if (options.joinCode) {
    const decoded = decodeInviteCode(options.joinCode);
    if (!decoded) {
      console.error("\x1b[31m✖ Error: Invalid invite code provided.\x1b[0m");
      process.exit(1);
    }
    console.log(`Configuring worker for room ${decoded.roomId} (${decoded.coordinatorUrl})...`);
    writeConfig({
      coordinator: decoded.coordinatorUrl,
      roomId: decoded.roomId,
      token: decoded.token,
      joinedAt: new Date().toISOString(),
    });
    const started = startDaemonProcess({
      coordinator: decoded.coordinatorUrl,
      roomId: decoded.roomId,
      token: decoded.token,
      foreground: options.foreground,
    });
    if (started.pid) {
      console.log(`\x1b[32m✔ Daemon running in background (PID ${started.pid}).\x1b[0m`);
      console.log(`Run 'sharedots worker status' or 'sharedots tui' to monitor.\n`);
    }
    return;
  }

  // Explicit cluster flag
  if (options.cluster) {
    console.log(`Starting new local Sharedots cluster...`);
    console.log(`Run 'pnpm coordinator:start' or launch coordinator on port 4000.\n`);
    return;
  }

  // Explicit contributor mode flag
  if (options.contributor) {
    console.log(`Configuring auto-tuned contributor node...`);
    const existing = readConfig();
    const coord = options.coordinator ?? existing?.coordinator ?? "https://sharedots.onrender.com";
    const room = existing?.roomId ?? "public-pool";
    const token = existing?.token ?? "sec_public";

    writeConfig({ coordinator: coord, roomId: room, token, joinedAt: new Date().toISOString() });
    const started = startDaemonProcess({
      coordinator: coord,
      roomId: room,
      token,
      cpuLimit: 75,
      foreground: options.foreground,
    });
    console.log(`\x1b[32m✔ Contributor node running (PID ${started.pid}). Contributing up to 75% CPU.\x1b[0m\n`);
    return;
  }

  // Probe for active coordinators
  process.stdout.write("Scanning local network and Tailscale mesh for active coordinators... ");
  const detectedCoord = await detectCoordinator(options.coordinator ? [options.coordinator] : []);
  if (detectedCoord) {
    console.log(`\x1b[32mFound!\x1b[0m`);
    console.log(`\x1b[1m\x1b[35m● Active coordinator discovered at: ${detectedCoord}\x1b[0m\n`);

    let joinNow = options.yes;
    if (!joinNow && process.stdin.isTTY) {
      const ans = await promptUser(`Join active coordinator at ${detectedCoord}? [Y/n]: `);
      joinNow = ans === "" || ans.toLowerCase().startsWith("y");
    }

    if (joinNow) {
      // Fetch or probe active rooms
      let roomId = "mesh-default";
      let token = "sec_auto";
      try {
        const roomsRes = await fetch(`${detectedCoord}/api/rooms`, {
          signal: AbortSignal.timeout(2000),
        });
        if (roomsRes.ok) {
          const body = (await roomsRes.json()) as { rooms?: Array<{ roomId: string }> };
          if (body.rooms && body.rooms.length > 0 && body.rooms[0]) {
            roomId = body.rooms[0].roomId;
          }
        }
      } catch {
        // ignore
      }

      writeConfig({
        coordinator: detectedCoord,
        roomId,
        token,
        joinedAt: new Date().toISOString(),
      });
      const started = startDaemonProcess({
        coordinator: detectedCoord,
        roomId,
        token,
        foreground: options.foreground,
      });
      console.log(`\x1b[32m✔ Connected to cluster at ${detectedCoord} (room: ${roomId}).\x1b[0m`);
      if (started.pid) {
        console.log(`Worker daemon started (PID ${started.pid}). Run 'sharedots tui' to view dashboard.\n`);
      }
      return;
    }
  } else {
    console.log(`None detected.`);
  }

  // Interactive selection if TTY
  if (process.stdin.isTTY) {
    console.log(`How do you want to run Sharedots?`);
    console.log(`  [1] Join existing mesh (paste invite code or enter URL)`);
    console.log(`  [2] Start new cluster (Coordinator + local Worker)`);
    console.log(`  [3] Contributor mode (Worker only, auto-tuned to 75% CPU)`);

    const choice = await promptUser(`Select option [1-3] (default 1): `);

    if (choice === "2") {
      console.log(`Starting new local Sharedots cluster...`);
      // Start cluster
      console.log(`Run 'pnpm coordinator:start' or launch coordinator on port 4000.`);
      return;
    }

    if (choice === "3") {
      console.log(`Configuring auto-tuned contributor node...`);
      const existing = readConfig();
      const coord = existing?.coordinator ?? detectedCoord ?? "https://sharedots.onrender.com";
      const room = existing?.roomId ?? "public-pool";
      const token = existing?.token ?? "sec_public";

      writeConfig({ coordinator: coord, roomId: room, token, joinedAt: new Date().toISOString() });
      const started = startDaemonProcess({
        coordinator: coord,
        roomId: room,
        token,
        cpuLimit: 75,
        foreground: options.foreground,
      });
      console.log(`\x1b[32m✔ Contributor node running (PID ${started.pid}). Contributing up to 75% CPU.\x1b[0m\n`);
      return;
    }

    // Default option 1: join
    const rawInput = await promptUser(`Paste Unified Invite Code ('sd_join_...') or Coordinator URL: `);
    if (!rawInput) {
      console.log("No input received. Exiting.");
      return;
    }
    const decoded = decodeInviteCode(rawInput);
    if (decoded) {
      writeConfig({
        coordinator: decoded.coordinatorUrl,
        roomId: decoded.roomId,
        token: decoded.token,
        joinedAt: new Date().toISOString(),
      });
      const started = startDaemonProcess({
        coordinator: decoded.coordinatorUrl,
        roomId: decoded.roomId,
        token: decoded.token,
        foreground: options.foreground,
      });
      console.log(`\x1b[32m✔ Worker successfully configured and launched (PID ${started.pid}).\x1b[0m\n`);
      return;
    }

    console.log(`Connecting to ${rawInput}...`);
    writeConfig({
      coordinator: rawInput,
      roomId: "default-room",
      token: "sec_default",
      joinedAt: new Date().toISOString(),
    });
    startDaemonProcess({
      coordinator: rawInput,
      roomId: "default-room",
      token: "sec_default",
      foreground: options.foreground,
    });
    console.log(`\x1b[32m✔ Worker started.\x1b[0m\n`);
  } else {
    // Non-interactive fallback
    const existing = readConfig();
    const coord = existing?.coordinator ?? detectedCoord ?? "https://sharedots.onrender.com";
    const room = existing?.roomId ?? "mesh-default";
    const token = existing?.token ?? "sec_auto";

    writeConfig({ coordinator: coord, roomId: room, token, joinedAt: new Date().toISOString() });
    const started = startDaemonProcess({
      coordinator: coord,
      roomId: room,
      token,
      foreground: options.foreground,
    });
    console.log(`\x1b[32m✔ Sharedots started for room ${room} on ${coord} (PID ${started.pid}).\x1b[0m\n`);
  }
}
