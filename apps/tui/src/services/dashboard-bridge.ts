import {
  buildDashboardBridgeUrls,
  isLocalDashboardReachable,
  launchBrowserUrl,
} from "@sharedots/presets";

export interface DashboardBridgeOptions {
  coordinatorUrl: string;
  roomId?: string | null;
  roomToken?: string | null;
  port?: string;
  openBrowser?: boolean;
}

export function constructDashboardBridgeUrl(
  options: DashboardBridgeOptions,
): { localUrl: string; hostedUrl: string } {
  const { localUrl, hostedUrl } = buildDashboardBridgeUrls({
    coordinatorUrl: options.coordinatorUrl,
    roomId: options.roomId,
    roomToken: options.roomToken,
    port: options.port,
  });
  return { localUrl, hostedUrl };
}

export async function openDashboardFromTui(options: DashboardBridgeOptions): Promise<string> {
  const port = options.port || "3000";
  const { localUrl, hostedUrl } = constructDashboardBridgeUrl(options);
  const isLocalRunning = await isLocalDashboardReachable(port, 500);
  const targetUrl = isLocalRunning ? localUrl : hostedUrl;

  if (options.openBrowser !== false) {
    try {
      launchBrowserUrl(targetUrl);
    } catch {
      // browser spawn errors handled gracefully
    }
  }

  return targetUrl;
}
