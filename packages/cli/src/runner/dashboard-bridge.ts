import {
  DEFAULT_COORDINATOR_URL,
  buildDashboardBridgeUrls,
  isLocalDashboardReachable,
  launchBrowserUrl,
} from "@sharedots/presets";
import { readConfig } from "../daemon-runner.js";

export function constructDashboardUrl(options: {
  coordinator?: string;
  roomId?: string;
  token?: string;
  port?: string;
  hosted?: boolean;
}): { localUrl: string; hostedUrl: string; effectiveUrl: string } {
  const cfg = readConfig();
  const coordinator = (
    options.coordinator ??
    process.env.SHAREDOTS_COORDINATOR ??
    cfg?.coordinator ??
    DEFAULT_COORDINATOR_URL
  ).replace(/\/$/, "");
  const roomId = options.roomId ?? process.env.SHAREDOTS_ROOM_ID ?? cfg?.roomId ?? "default-room";
  const token =
    options.token ??
    process.env.SHAREDOTS_TOKEN ??
    (options.roomId && options.roomId !== cfg?.roomId ? undefined : cfg?.token) ??
    "sec_default";

  return buildDashboardBridgeUrls({
    coordinatorUrl: coordinator,
    roomId,
    roomToken: token,
    port: options.port ?? "3000",
    hosted: options.hosted,
  });
}

export async function openDashboardBridge(options: {
  coordinator?: string;
  roomId?: string;
  token?: string;
  port?: string;
  hosted?: boolean;
  openBrowser?: boolean;
}): Promise<string> {
  const cfg = readConfig();
  const coordinator = (
    options.coordinator ??
    process.env.SHAREDOTS_COORDINATOR ??
    cfg?.coordinator ??
    DEFAULT_COORDINATOR_URL
  ).replace(/\/$/, "");
  const roomId = options.roomId ?? process.env.SHAREDOTS_ROOM_ID ?? cfg?.roomId ?? "default-room";
  const token =
    options.token ??
    process.env.SHAREDOTS_TOKEN ??
    (options.roomId && options.roomId !== cfg?.roomId ? undefined : cfg?.token) ??
    "sec_default";
  const port = options.port ?? "3000";

  const { localUrl, hostedUrl } = constructDashboardUrl({
    coordinator,
    roomId,
    token,
    port,
    hosted: options.hosted,
  });

  const isLocalRunning = await isLocalDashboardReachable(port, 1000);
  const targetUrl = isLocalRunning ? localUrl : hostedUrl;

  console.log(`\n\x1b[1m\x1b[36m⚡ SHAREDOTS WEB DASHBOARD CONTROL BRIDGE\x1b[0m\n`);
  console.log(`  Room ID:     ${roomId}`);
  console.log(`  Token:       ${token}`);
  console.log(`  Coordinator: ${coordinator}`);
  console.log(`  Target URL:  ${targetUrl}\n`);

  if (!isLocalRunning) {
    if (options.hosted) {
      console.log(`\x1b[32m✔ Connecting to hosted cloud dashboard directly.\x1b[0m\n`);
    } else {
      console.log(`\x1b[33mNotice: Local dashboard is not running on port ${port}.\x1b[0m`);
      console.log(`\x1b[32m✔ Automatically routing browser to hosted cloud dashboard.\x1b[0m`);
      console.log(`To run the dashboard locally instead: \x1b[36mpnpm dashboard:dev\x1b[0m\n`);
    }
  }

  if (options.openBrowser !== false) {
    console.log(`Opening browser...`);
    try {
      launchBrowserUrl(targetUrl);
      console.log(`\x1b[32m✔ Browser opened to dashboard.\x1b[0m\n`);
    } catch (err) {
      console.log(
        `Could not open browser automatically (${err instanceof Error ? err.message : String(err)}).`,
      );
    }
  }

  return targetUrl;
}
