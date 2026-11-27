import { spawnSync } from "node:child_process";

export const DEFAULT_COORDINATOR_URL = "https://sharedots.onrender.com";
export const DEFAULT_DASHBOARD_HOST = "https://sharedots.vercel.app";

export interface DashboardBridgeUrlOptions {
  coordinatorUrl?: string;
  roomId?: string | null;
  roomToken?: string | null;
  port?: string;
  hosted?: boolean;
}

export interface DashboardBridgeUrls {
  localUrl: string;
  hostedUrl: string;
  effectiveUrl: string;
}

/** Builds local and hosted /dashboard control-plane URLs with room, token, and coordinator query params. */
export function buildDashboardBridgeUrls(options: DashboardBridgeUrlOptions): DashboardBridgeUrls {
  const coordinator = (
    options.coordinatorUrl ||
    process.env.SHAREDOTS_COORDINATOR ||
    DEFAULT_COORDINATOR_URL
  ).replace(/\/$/, "");
  const roomId = options.roomId || process.env.SHAREDOTS_ROOM_ID || "default-room";
  const token = options.roomToken || process.env.SHAREDOTS_TOKEN || "sec_default";
  const port = options.port || "3000";

  const params = new URLSearchParams({
    room: roomId,
    token,
    coordinator,
  });

  const dashboardHost = (
    process.env.SHAREDOTS_DASHBOARD_URL || DEFAULT_DASHBOARD_HOST
  ).replace(/\/$/, "");
  const localUrl = `http://localhost:${port}/dashboard?${params.toString()}`;
  const hostedUrl = `${dashboardHost}/dashboard?${params.toString()}`;
  const effectiveUrl = options.hosted ? hostedUrl : localUrl;

  return { localUrl, hostedUrl, effectiveUrl };
}

/** Checks whether the local Next.js frontend is reachable on port. */
export async function isLocalDashboardReachable(port = "3000", timeoutMs = 800): Promise<boolean> {
  try {
    const res = await fetch(`http://localhost:${port}`, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    return res.ok || res.status < 500;
  } catch {
    return false;
  }
}

/** Spawns the system default browser for targetUrl cleanly across Windows/macOS/Linux. */
export function launchBrowserUrl(targetUrl: string): void {
  if (process.platform === "win32") {
    const winUrl = targetUrl.replace(/&/g, "^&");
    spawnSync("cmd.exe", ["/c", "start", "", winUrl], { stdio: "ignore" });
  } else if (process.platform === "darwin") {
    spawnSync("open", [targetUrl], { stdio: "ignore" });
  } else {
    spawnSync("xdg-open", [targetUrl], { stdio: "ignore" });
  }
}

/** Copies text to the OS clipboard cleanly across Windows, macOS, and Linux. */
export function copyTextToClipboard(text: string): boolean {
  if (!text) return false;
  try {
    if (process.platform === "win32") {
      const res = spawnSync("clip", [], { input: text, encoding: "utf8", windowsHide: true });
      return res.status === 0;
    }
    if (process.platform === "darwin") {
      const res = spawnSync("pbcopy", [], { input: text, encoding: "utf8" });
      return res.status === 0;
    }
    for (const [cmd, args] of [
      ["wl-copy", []],
      ["xclip", ["-selection", "clipboard"]],
      ["xsel", ["--clipboard", "--input"]],
    ] as const) {
      const res = spawnSync(cmd, [...args], { input: text, encoding: "utf8" });
      if (res.status === 0) return true;
    }
  } catch {
    // ignore clipboard errors
  }
  return false;
}
