import { existsSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { decodeInviteCode } from "@sharedots/protocol";
import {
  configPath,
  getHomeDir,
  isProcessRunning,
  logPath,
  pidPath,
  readConfig,
  startDaemonProcess,
  stopDaemonProcess,
  writeConfig,
} from "../daemon-runner.js";
import type { ParsedFlags } from "../parser.js";

export function handleWorkerCommand(
  sub: string | undefined,
  rest: string[],
  flags: ParsedFlags,
  defaultCoord: string,
): boolean {
  if (sub === "join") {
    const firstArg = rest[0];
    if (firstArg && (firstArg.startsWith("sd_join_") || firstArg.includes("sd_join_"))) {
      const decoded = decodeInviteCode(firstArg);
      if (decoded) {
        writeConfig({
          coordinator: decoded.coordinatorUrl,
          roomId: decoded.roomId,
          token: decoded.token,
          joinedAt: new Date().toISOString(),
        });
        console.log(`Saved worker configuration for room ${decoded.roomId} (${decoded.coordinatorUrl})`);
        console.log(`Start the background daemon with: sharedots worker start`);
        return true;
      }
    }

    const roomId = firstArg;
    const token =
      (typeof flags.token === "string" ? flags.token : undefined) ?? process.env.SHAREDOTS_TOKEN;
    if (!roomId || !token) {
      console.error(
        "Usage: sharedots worker join <ROOM_ID> --token <SECRET> [--coordinator URL] OR sharedots join <CODE>",
      );
      process.exit(1);
    }
    writeConfig({
      coordinator: defaultCoord,
      roomId,
      token,
      joinedAt: new Date().toISOString(),
    });
    console.log(`Saved worker configuration for room ${roomId} (${defaultCoord})`);
    console.log(`Start the background daemon with: sharedots worker start`);
    return true;
  }

  if (sub === "start") {
    const cfg = readConfig();
    const roomId = (typeof flags.room === "string" ? flags.room : undefined) ?? cfg?.roomId;
    const token = (typeof flags.token === "string" ? flags.token : undefined) ?? cfg?.token;
    const coordinator =
      (typeof flags.coordinator === "string" ? flags.coordinator : undefined) ??
      cfg?.coordinator ??
      defaultCoord;

    if (!roomId || !token) {
      console.error(
        "Worker is not joined to a room. Run `sharedots join <INVITE_CODE>` or `sharedots worker join <ROOM_ID> --token <SECRET>` first.",
      );
      process.exit(1);
    }

    const started = startDaemonProcess({
      coordinator,
      roomId,
      token,
      cpuLimit: typeof flags["cpu-limit"] === "string" ? flags["cpu-limit"] : undefined,
      memoryLimit: typeof flags["memory-limit"] === "string" ? flags["memory-limit"] : undefined,
      gpu: flags.gpu === true,
      foreground: flags.foreground === true,
    });

    if (started.pid) {
      console.log(`Started sharedots-daemon (PID ${started.pid}) for room ${roomId}`);
      console.log(`Logs: ${logPath()}`);
    }
    return true;
  }

  if (sub === "status") {
    const cfg = readConfig();
    const pidFile = pidPath();
    const pid = existsSync(pidFile) ? Number.parseInt(readFileSync(pidFile, "utf8").trim(), 10) : null;
    const running = pid !== null && Number.isFinite(pid) && isProcessRunning(pid);
    const widFile = join(getHomeDir(), "state", "worker_id");
    const workerId = existsSync(widFile) ? readFileSync(widFile, "utf8").trim() : null;

    console.log(`Worker Status: ${running ? "running" : "stopped"}`);
    if (pid) console.log(`  PID:         ${pid}`);
    if (workerId) console.log(`  Worker ID:   ${workerId}`);
    if (cfg) {
      console.log(`  Room ID:     ${cfg.roomId}`);
      console.log(`  Coordinator: ${cfg.coordinator}`);
    }
    return true;
  }

  if (sub === "stop") {
    const res = stopDaemonProcess();
    if (res.stopped) {
      console.log(`Stopped worker daemon (PID ${res.pid})`);
    } else {
      console.log("Worker daemon was already stopped.");
    }
    return true;
  }

  if (sub === "leave") {
    stopDaemonProcess();
    rmSync(configPath(), { force: true });
    console.log("Worker left room and cleared local room configuration.");
    return true;
  }

  if (sub === "logs") {
    const p = logPath();
    if (!existsSync(p)) {
      console.log("No worker logs found yet.");
      return true;
    }
    const lines = readFileSync(p, "utf8").split(/\r?\n/);
    const count = typeof flags.lines === "string" ? Number.parseInt(flags.lines, 10) : 50;
    console.log(lines.slice(-count).join("\n"));
    return true;
  }

  return false;
}
