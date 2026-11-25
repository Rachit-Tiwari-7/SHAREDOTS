import { spawnSync } from "node:child_process";

export interface DashboardBridgeOptions {
  coordinatorUrl: string;
  roomId?: string | null;
  roomToken?: string | null;
  port?: string;
  openBrowser?: boolean;
}

export function constructDashboardBridgeUrl(options: DashboardBridgeOptions): { localUrl: string; hostedUrl: string } {
  const coordinator = (options.coordinatorUrl || "https://sharedots.onrender.com").replace(/\/$/, "");
  const roomId = options.roomId || "default-room";
  const token = options.roomToken || "sec_default";
  const port = options.port || "3000";

  const params = new URLSearchParams();
  params.set("room", roomId);
  params.set("token", token);
  params.set("coordinator", coordinator);

  const dashboardHost = (process.env.SHAREDOTS_DASHBOARD_URL || "https://sharedots.vercel.app").replace(/\/$/, "");
  const localUrl = `http://localhost:${port}/dashboard?${params.toString()}`;
  const hostedUrl = `${dashboardHost}/dashboard?${params.toString()}`;

  return { localUrl, hostedUrl };
}

export async function openDashboardFromTui(options: DashboardBridgeOptions): Promise<string> {
  const { localUrl, hostedUrl } = constructDashboardBridgeUrl(options);
  const port = options.port || "3000";

  let isLocalRunning = false;
  try {
    const res = await fetch(`http://localhost:${port}`, { signal: AbortSignal.timeout(500) });
    if (res.ok || res.status < 500) {
      isLocalRunning = true;
    }
  } catch {
    isLocalRunning = false;
  }

  const targetUrl = isLocalRunning ? localUrl : hostedUrl;

  if (options.openBrowser !== false) {
    try {
      if (process.platform === "win32") {
        const winUrl = targetUrl.replace(/&/g, "^&");
        spawnSync("cmd.exe", ["/c", "start", "", winUrl], { stdio: "ignore" });
      } else if (process.platform === "darwin") {
        spawnSync("open", [targetUrl], { stdio: "ignore" });
      } else {
        spawnSync("xdg-open", [targetUrl], { stdio: "ignore" });
      }
    } catch {
      // browser spawn errors handled gracefully
    }
  }

  return targetUrl;
}
