import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { copyTextToClipboard, findMonorepoRoot } from "@sharedots/presets";
import { decodeInviteCode, encodeInviteCode } from "@sharedots/protocol";
import { Sharedots } from "sharedots";
import { logPath, readConfig, startDaemonProcess, writeConfig } from "../daemon-runner.js";
import type { ParsedFlags } from "../parser.js";
import { openDashboardBridge } from "../runner/dashboard-bridge.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

export async function handleJoinCommand(
  sub: string | undefined,
  rest: string[],
  flags: ParsedFlags,
): Promise<void> {
  const rawInput = sub ?? rest[0] ?? (typeof flags.code === "string" ? flags.code : undefined);
  if (!rawInput) {
    console.error("Usage: sharedots join <INVITE_CODE_OR_URL> [--foreground]");
    process.exit(1);
  }
  const decoded = decodeInviteCode(rawInput);
  if (!decoded) {
    console.error("✖ Invalid invite code format. Expected 'sd_join_...' or URL containing it.");
    process.exit(1);
  }

  console.log(`Verifying connection to coordinator at ${decoded.coordinatorUrl}...`);
  try {
    const res = await fetch(`${decoded.coordinatorUrl}/api/overview`, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok && res.status !== 401 && res.status !== 403) {
      console.warn(`Warning: Coordinator returned status ${res.status}`);
    }
  } catch (err) {
    console.warn(
      `Notice: Could not ping ${decoded.coordinatorUrl} (${err instanceof Error ? err.message : String(err)}). Continuing with configuration.`,
    );
  }

  writeConfig({
    coordinator: decoded.coordinatorUrl,
    roomId: decoded.roomId,
    token: decoded.token,
    joinedAt: new Date().toISOString(),
  });
  console.log(`Saved worker configuration for room ${decoded.roomId} (${decoded.coordinatorUrl})`);

  const started = startDaemonProcess({
    coordinator: decoded.coordinatorUrl,
    roomId: decoded.roomId,
    token: decoded.token,
    cpuLimit: typeof flags["cpu-limit"] === "string" ? flags["cpu-limit"] : undefined,
    memoryLimit: typeof flags["memory-limit"] === "string" ? flags["memory-limit"] : undefined,
    gpu: flags.gpu === true,
    foreground: flags.foreground === true,
  });

  if (started.pid) {
    console.log(`Started sharedots-daemon (PID ${started.pid}) for room ${decoded.roomId}`);
    console.log(`Logs: ${logPath()}`);
    console.log(`Run 'sharedots tui' or 'sharedots worker status' to monitor.`);
  }
}

export async function handleRoomCommand(
  sub: string | undefined,
  flags: ParsedFlags,
  defaultCoord: string,
): Promise<boolean> {
  if (sub !== "create") return false;
  const client = new Sharedots({ coordinator: defaultCoord });
  const name = typeof flags.name === "string" ? flags.name : undefined;
  const room = await client.createRoom(name);
  const inviteCode = encodeInviteCode(defaultCoord, room.roomId, room.secret);

  if (flags.json) {
    console.log(JSON.stringify({ ...room, inviteCode }, null, 2));
  } else {
    const copied = copyTextToClipboard(inviteCode);
    console.log(`Room created successfully`);
    console.log(`  ROOM_ID:     ${room.roomId}`);
    console.log(`  ROOM_SECRET: ${room.secret}`);
    console.log(`  COORDINATOR: ${defaultCoord}`);
    console.log(`  INVITE_CODE: ${inviteCode}${copied ? "  (✔ copied to clipboard)" : ""}`);
    console.log(`\nJoin a worker with 1-command:`);
    console.log(`  sharedots join ${inviteCode}`);
    console.log(`Or classic style:`);
    console.log(
      `  sharedots worker join ${room.roomId} --coordinator ${defaultCoord} --token ${room.secret}`,
    );
  }
  return true;
}

export async function handleTuiCommand(defaultCoord: string): Promise<void> {
  try {
    const tui = await import("@sharedots/tui");
    if (typeof tui.runTui === "function") {
      await tui.runTui({ initialCoordinator: defaultCoord });
      return;
    }
  } catch {
    const repoRoot = findMonorepoRoot(__dirname) ?? process.cwd();
    const candidates = [
      join(repoRoot, "apps", "tui", "dist", "index.js"),
      join(process.cwd(), "apps", "tui", "dist", "index.js"),
    ];
    for (const cand of candidates) {
      if (existsSync(cand)) {
        const mod = await import(`file://${cand.replace(/\\/g, "/")}`);
        if (typeof mod.runTui === "function") {
          await mod.runTui({ initialCoordinator: defaultCoord });
          return;
        }
      }
    }
    console.error("Failed to load @sharedots/tui. Please build apps/tui first.");
    process.exit(1);
  }
}

export async function handleDashboardCommand(
  flags: ParsedFlags,
  defaultCoord: string,
): Promise<void> {
  const cfg = readConfig();
  const coordinator =
    (typeof flags.coordinator === "string" ? flags.coordinator : undefined) ??
    process.env.SHAREDOTS_COORDINATOR ??
    cfg?.coordinator ??
    defaultCoord;
  const roomId =
    (typeof flags.room === "string" ? flags.room : undefined) ??
    process.env.SHAREDOTS_ROOM_ID ??
    cfg?.roomId;
  const token =
    (typeof flags.token === "string" ? flags.token : undefined) ??
    process.env.SHAREDOTS_TOKEN ??
    (flags.room && flags.room !== cfg?.roomId ? undefined : cfg?.token);
  const port =
    typeof flags.port === "string" ? flags.port : typeof flags.p === "string" ? flags.p : "3000";

  await openDashboardBridge({
    coordinator,
    roomId,
    token,
    port,
    hosted: flags.hosted === true,
    openBrowser: flags["no-open"] !== true,
  });
}

export function handleBenchCommand(): void {
  const repoRoot = findMonorepoRoot(__dirname) ?? process.cwd();
  const benchScript = join(repoRoot, "scripts", "bench", "run-matrix-bench.mjs");
  if (!existsSync(benchScript)) {
    console.error(`Benchmark script not found at ${benchScript}`);
    process.exit(1);
  }
  const res = spawnSync(process.execPath, [benchScript, ...process.argv.slice(3)], {
    stdio: "inherit",
  });
  process.exit(res.status ?? 0);
}
