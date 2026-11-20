import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import qrcode from "qrcode-terminal";

const execFileAsync = promisify(execFile);

export interface TailscalePeer {
  id: string;
  hostname: string;
  magicDns: string;
  tailscaleIP: string;
  tailscaleIPs: string[];
  os: string;
  online: boolean;
  direct: boolean;
  latencyMs?: number;
  relay?: string;
  active?: boolean;
}

export interface TailscaleStatus {
  installed: boolean;
  running: boolean;
  backendState: "Running" | "NeedsLogin" | "Stopped" | "NotInstalled" | "Unknown";
  tailnetName?: string;
  user?: string;
  nodeName?: string;
  tailscaleIPs: string[];
  primaryIp?: string;
  magicDns?: string;
  peers: TailscalePeer[];
  error?: string;
}

export interface LanInterface {
  name: string;
  address: string;
  family: "IPv4" | "IPv6";
  internal: boolean;
}

export type CommandRunner = (
  cmd: string,
  args: string[],
) => Promise<{ stdout: string; stderr: string; exitCode?: number }>;

export function getTailscaleExecutable(): string | null {
  if (process.env.TAILSCALE_BIN && existsSync(process.env.TAILSCALE_BIN)) {
    return process.env.TAILSCALE_BIN;
  }

  const isWin = process.platform === "win32";
  const exe = isWin ? "tailscale.exe" : "tailscale";

  if (isWin) {
    const candidates = [
      path.join(process.env.ProgramFiles || "C:\\Program Files", "Tailscale", exe),
      path.join(process.env["ProgramFiles(x86)"] || "C:\\Program Files (x86)", "Tailscale", exe),
      path.join(process.env.LocalAppData || "", "Programs", "Tailscale", exe),
    ];
    for (const cand of candidates) {
      if (cand && existsSync(cand)) return cand;
    }
  } else {
    const candidates = [
      "/usr/bin/tailscale",
      "/usr/local/bin/tailscale",
      "/opt/homebrew/bin/tailscale",
      "/Applications/Tailscale.app/Contents/MacOS/Tailscale",
    ];
    for (const cand of candidates) {
      if (existsSync(cand)) return cand;
    }
  }

  return exe; // Fallback to PATH lookup
}

export const defaultExecRunner: CommandRunner = async (cmd, args) => {
  try {
    const { stdout, stderr } = await execFileAsync(cmd, args, { timeout: 8000 });
    return { stdout: stdout.toString(), stderr: stderr.toString(), exitCode: 0 };
  } catch (err: unknown) {
    const e = err as { stdout?: string | Buffer; stderr?: string | Buffer; code?: number; message?: string };
    return {
      stdout: e.stdout ? e.stdout.toString() : "",
      stderr: e.stderr ? e.stderr.toString() : e.message || String(err),
      exitCode: typeof e.code === "number" ? e.code : 1,
    };
  }
};

export async function detectTailscaleStatus(
  runner: CommandRunner = defaultExecRunner,
  binPath?: string | null,
): Promise<TailscaleStatus> {
  const exe = binPath !== undefined ? binPath : getTailscaleExecutable();
  if (!exe) {
    return {
      installed: false,
      running: false,
      backendState: "NotInstalled",
      tailscaleIPs: [],
      peers: [],
    };
  }

  const res = await runner(exe, ["status", "--json"]);
  if (res.exitCode !== 0 || !res.stdout.trim()) {
    const notInstalled =
      res.stderr.includes("not recognized") ||
      res.stderr.includes("not found") ||
      res.stderr.includes("ENOENT");

    return {
      installed: !notInstalled,
      running: false,
      backendState: notInstalled ? "NotInstalled" : "Stopped",
      tailscaleIPs: [],
      peers: [],
      error: res.stderr.trim() || "Tailscale daemon is not responding",
    };
  }

  try {
    const data = JSON.parse(res.stdout);
    const self = data.Self || {};
    const backendState = data.BackendState || (self.Online ? "Running" : "Stopped");
    const tailscaleIPs: string[] = self.TailscaleIPs || [];
    const primaryIp = tailscaleIPs.find((ip) => ip.includes(".")) || tailscaleIPs[0];

    const userObj = data.User && self.UserID ? data.User[self.UserID] : undefined;
    const user = userObj?.LoginName || userObj?.DisplayName || undefined;

    const peers: TailscalePeer[] = [];
    if (data.Peer) {
      for (const peerId of Object.keys(data.Peer)) {
        const p = data.Peer[peerId];
        const pIps: string[] = p.TailscaleIPs || [];
        const pPrimaryIp = pIps.find((ip) => ip.includes(".")) || pIps[0] || "";
        const isDirect = Boolean(p.CurAddr && !p.Relay);
        peers.push({
          id: p.ID || peerId,
          hostname: p.HostName || "unknown-peer",
          magicDns: p.DNSName ? p.DNSName.replace(/\.$/, "") : "",
          tailscaleIP: pPrimaryIp,
          tailscaleIPs: pIps,
          os: p.OS || "unknown",
          online: Boolean(p.Online),
          direct: isDirect,
          relay: p.Relay || (isDirect ? undefined : "DERP"),
          active: Boolean(p.Active),
        });
      }
    }

    return {
      installed: true,
      running: backendState === "Running",
      backendState:
        backendState === "Running"
          ? "Running"
          : backendState === "NeedsLogin"
            ? "NeedsLogin"
            : "Stopped",
      tailnetName: data.MagicDNSSuffix || (self.DNSName ? self.DNSName.split(".").slice(1).join(".") : undefined),
      user,
      nodeName: self.HostName || os.hostname(),
      tailscaleIPs,
      primaryIp,
      magicDns: self.DNSName ? self.DNSName.replace(/\.$/, "") : undefined,
      peers,
    };
  } catch (parseErr) {
    return {
      installed: true,
      running: false,
      backendState: "Unknown",
      tailscaleIPs: [],
      peers: [],
      error: `Failed to parse Tailscale JSON: ${parseErr instanceof Error ? parseErr.message : String(parseErr)}`,
    };
  }
}

export async function pingTailscalePeer(
  target: string,
  runner: CommandRunner = defaultExecRunner,
  binPath?: string | null,
): Promise<{ direct: boolean; latencyMs: number; relay?: string; raw?: string }> {
  const exe = binPath !== undefined ? binPath : getTailscaleExecutable();
  if (!exe) {
    return { direct: false, latencyMs: -1, relay: "none" };
  }

  const res = await runner(exe, ["ping", "--c=1", target]);
  const out = res.stdout + " " + res.stderr;

  // Patterns e.g. "pong from 100.x (via 192.168.1.5:41641) in 12ms"
  // or "pong from 100.x via DERP(nyc) in 48ms"
  const isDirect = /via\s+\d+\.\d+\.\d+\.\d+:\d+/i.test(out) || /direct/i.test(out);
  const relayMatch = /DERP\(([^)]+)\)/i.exec(out);
  const latencyMatch = /in\s+([\d.]+)\s*ms/i.exec(out);

  const latencyMs = latencyMatch && latencyMatch[1] ? parseFloat(latencyMatch[1]) : 15.0;
  const relay = relayMatch && relayMatch[1] ? relayMatch[1] : isDirect ? undefined : "DERP";

  return {
    direct: isDirect,
    latencyMs: Math.round(latencyMs * 10) / 10,
    relay,
    raw: out.trim(),
  };
}

export function generateQrCode(text: string): Promise<string> {
  return new Promise((resolve) => {
    try {
      qrcode.generate(text, { small: true }, (qrString: string) => {
        resolve(qrString);
      });
    } catch {
      resolve("");
    }
  });
}

function isRfc1918(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4) return false;
  const p0 = parts[0] ?? 0;
  const p1 = parts[1] ?? 0;
  if (p0 === 10) return true;
  if (p0 === 172 && p1 >= 16 && p1 <= 31) return true;
  if (p0 === 192 && p1 === 168) return true;
  return false;
}

export function filterAndSortLanInterfaces(interfaces: NodeJS.Dict<os.NetworkInterfaceInfo[]>): LanInterface[] {
  const list: LanInterface[] = [];
  for (const [name, netList] of Object.entries(interfaces)) {
    if (!netList) continue;
    for (const net of netList) {
      if (
        !net.internal &&
        (net.family === "IPv4" || (net.family as unknown) === 4) &&
        !net.address.startsWith("169.254.")
      ) {
        list.push({
          name,
          address: net.address,
          family: "IPv4",
          internal: false,
        });
      }
    }
  }

  // Prioritize active RFC1918 subnets and physical adapters (Wi-Fi, Ethernet) over virtual/APIPA adapters
  list.sort((a, b) => {
    const aIsRfc = isRfc1918(a.address) ? 1 : 0;
    const bIsRfc = isRfc1918(b.address) ? 1 : 0;
    if (aIsRfc !== bIsRfc) return bIsRfc - aIsRfc;

    const physicalRegex = /(wi-?fi|wlan|eth|ethernet|en\d)/i;
    const aPhysical = physicalRegex.test(a.name) ? 1 : 0;
    const bPhysical = physicalRegex.test(b.name) ? 1 : 0;
    if (aPhysical !== bPhysical) return bPhysical - aPhysical;

    const virtualRegex = /(vEthernet|tailscale|loopback|docker)/i;
    const aVirtual = virtualRegex.test(a.name) ? 1 : 0;
    const bVirtual = virtualRegex.test(b.name) ? 1 : 0;
    return aVirtual - bVirtual;
  });

  return list;
}

export function getLocalLanIPs(): LanInterface[] {
  return filterAndSortLanInterfaces(os.networkInterfaces());
}
