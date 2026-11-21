#!/usr/bin/env node
import { spawn, spawnSync } from "node:child_process";
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { Sharedots } from "sharedots";

const __dirname = dirname(fileURLToPath(import.meta.url));

interface LocalWorkerConfig {
  coordinator: string;
  roomId: string;
  token: string;
  joinedAt: string;
}

function getHomeDir(): string {
  const dir = process.env.SHAREDOTS_HOME
    ? resolve(process.env.SHAREDOTS_HOME)
    : join(homedir(), ".sharedots");
  mkdirSync(dir, { recursive: true });
  return dir;
}

function configPath(): string {
  return join(getHomeDir(), "worker-config.json");
}

function pidPath(): string {
  return join(getHomeDir(), "worker.pid");
}

function logPath(): string {
  return join(getHomeDir(), "worker.log");
}

function readConfig(): LocalWorkerConfig | null {
  const p = configPath();
  if (!existsSync(p)) return null;
  return JSON.parse(readFileSync(p, "utf8")) as LocalWorkerConfig;
}

function writeConfig(cfg: LocalWorkerConfig): void {
  writeFileSync(configPath(), `${JSON.stringify(cfg, null, 2)}\n`, "utf8");
}

function resolveDaemonBinary(): string {
  if (process.env.SHAREDOTS_DAEMON_BIN && existsSync(process.env.SHAREDOTS_DAEMON_BIN)) {
    return process.env.SHAREDOTS_DAEMON_BIN;
  }
  const exe = process.platform === "win32" ? "sharedots-daemon.exe" : "sharedots-daemon";
  const repoRoot = resolve(__dirname, "../../..");
  const candidates = [
    join(repoRoot, "target", "release", exe),
    join(repoRoot, "target", "debug", exe),
    join(process.cwd(), "target", "release", exe),
    join(process.cwd(), "target", "debug", exe),
  ];
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  return exe; // fallback to PATH
}

function isProcessRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export function parseFlags(argv: string[]): { positional: string[]; flags: Record<string, string | boolean> } {
  const positional: string[] = [];
  const flags: Record<string, string | boolean> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg.startsWith("--")) {
      const key = arg.slice(2);
      const eq = key.indexOf("=");
      if (eq !== -1) {
        flags[key.slice(0, eq)] = key.slice(eq + 1);
      } else {
        const next = argv[i + 1];
        if (next && !next.startsWith("--")) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positional.push(arg);
    }
  }
  return { positional, flags };
}

function printHelp(): void {
  console.log(`Sharedots CLI v0.1.0 — Universal Distributed Compute Network

Usage:
  sharedots tui [--coordinator URL]
  sharedots room create [--name NAME] [--coordinator URL]
  sharedots worker join <ROOM_ID> --token <SECRET> [--coordinator URL]
  sharedots worker start [--cpu-limit N] [--memory-limit MB] [--gpu] [--foreground]
  sharedots worker status
  sharedots worker stop
  sharedots worker leave
  sharedots worker logs [--lines N]
  sharedots job submit <job.json> [--coordinator URL] [--room ROOM_ID] [--token SECRET]
  sharedots bench [--size N] [--partitions P] [--coordinator URL] [--room ROOM_ID] [--token SECRET]
`);
}

async function main(): Promise<void> {
  const { positional, flags } = parseFlags(process.argv.slice(2));
  const [group, sub, ...rest] = positional;

  if (!group || flags.help || group === "help") {
    printHelp();
    return;
  }

  const defaultCoord =
    (typeof flags.coordinator === "string" ? flags.coordinator : undefined) ??
    process.env.SHAREDOTS_COORDINATOR ??
    "http://localhost:4000";

  if (group === "tui") {
    try {
      const tui = await import("@sharedots/tui");
      if (typeof tui.runTui === "function") {
        await tui.runTui({
          initialCoordinator: defaultCoord,
        });
        return;
      }
    } catch {
      // Fallback to relative path lookup
      const repoRoot = resolve(__dirname, "../../..");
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
    return;
  }

  if (group === "room" && sub === "create") {
    const client = new Sharedots({ coordinator: defaultCoord });
    const name = typeof flags.name === "string" ? flags.name : undefined;
    const room = await client.createRoom(name);
    if (flags.json) {
      console.log(JSON.stringify(room, null, 2));
    } else {
      console.log(`Room created successfully`);
      console.log(`  ROOM_ID:     ${room.roomId}`);
      console.log(`  ROOM_SECRET: ${room.secret}`);
      console.log(`  COORDINATOR: ${defaultCoord}`);
      console.log(`\nJoin a worker with:`);
      console.log(`  sharedots worker join ${room.roomId} --coordinator ${defaultCoord} --token ${room.secret}`);
    }
    return;
  }

  if (group === "worker") {
    if (sub === "join") {
      const roomId = rest[0];
      const token =
        (typeof flags.token === "string" ? flags.token : undefined) ?? process.env.SHAREDOTS_TOKEN;
      if (!roomId || !token) {
        console.error("Usage: sharedots worker join <ROOM_ID> --token <SECRET> [--coordinator URL]");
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
      return;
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
        console.error("Worker is not joined to a room. Run `sharedots worker join <ROOM_ID> --token <SECRET>` first.");
        process.exit(1);
      }

      const bin = resolveDaemonBinary();
      const home = getHomeDir();
      const args = [
        "--coordinator",
        coordinator,
        "--room-id",
        roomId,
        "--token",
        token,
        "--state-dir",
        join(home, "state"),
        "--work-dir",
        join(home, "work"),
      ];
      if (typeof flags["cpu-limit"] === "string") {
        args.push("--cpu-limit", flags["cpu-limit"]);
      }
      if (typeof flags["memory-limit"] === "string") {
        args.push("--memory-limit", flags["memory-limit"]);
      }
      if (flags.gpu === true) {
        args.push("--gpu");
      }

      if (flags.foreground === true) {
        const child = spawn(bin, args, { stdio: "inherit" });
        child.on("exit", (code) => process.exit(code ?? 0));
        return;
      }

      const logFd = openSync(logPath(), "a");
      const child = spawn(bin, args, {
        detached: true,
        stdio: ["ignore", logFd, logFd],
      });
      child.unref();
      closeSync(logFd);

      if (child.pid) {
        writeFileSync(pidPath(), String(child.pid), "utf8");
        console.log(`Started sharedots-daemon (PID ${child.pid}) for room ${roomId}`);
        console.log(`Logs: ${logPath()}`);
      } else {
        console.error(`Failed to start daemon binary: ${bin}`);
        process.exit(1);
      }
      return;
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
      return;
    }

    if (sub === "stop") {
      const pidFile = pidPath();
      if (!existsSync(pidFile)) {
        console.log("Worker daemon is not running.");
        return;
      }
      const pid = Number.parseInt(readFileSync(pidFile, "utf8").trim(), 10);
      if (Number.isFinite(pid) && isProcessRunning(pid)) {
        try {
          process.kill(pid, "SIGTERM");
        } catch {
          // ignore
        }
        console.log(`Stopped worker daemon (PID ${pid})`);
      } else {
        console.log("Worker daemon was already stopped.");
      }
      rmSync(pidFile, { force: true });
      return;
    }

    if (sub === "leave") {
      const pidFile = pidPath();
      if (existsSync(pidFile)) {
        const pid = Number.parseInt(readFileSync(pidFile, "utf8").trim(), 10);
        if (Number.isFinite(pid) && isProcessRunning(pid)) {
          try {
            process.kill(pid, "SIGTERM");
          } catch {
            // ignore
          }
        }
        rmSync(pidFile, { force: true });
      }
      rmSync(configPath(), { force: true });
      console.log("Worker left room and cleared local room configuration.");
      return;
    }

    if (sub === "logs") {
      const p = logPath();
      if (!existsSync(p)) {
        console.log("No worker logs found yet.");
        return;
      }
      const lines = readFileSync(p, "utf8").split(/\r?\n/);
      const count = typeof flags.lines === "string" ? Number.parseInt(flags.lines, 10) : 50;
      console.log(lines.slice(-count).join("\n"));
      return;
    }
  }

  if (group === "job" && sub === "submit") {
    const jobFile = rest[0];
    if (!jobFile || !existsSync(resolve(jobFile))) {
      console.error("Usage: sharedots job submit <job.json> [--coordinator URL] [--room ROOM_ID] [--token SECRET]");
      process.exit(1);
    }
    const cfg = readConfig();
    const coordinator =
      (typeof flags.coordinator === "string" ? flags.coordinator : undefined) ??
      cfg?.coordinator ??
      defaultCoord;
    const roomId =
      (typeof flags.room === "string" ? flags.room : undefined) ??
      process.env.SHAREDOTS_ROOM_ID ??
      cfg?.roomId;
    const token =
      (typeof flags.token === "string" ? flags.token : undefined) ??
      process.env.SHAREDOTS_TOKEN ??
      cfg?.token;

    if (!roomId || !token) {
      console.error("Missing --room and --token (or join a room first).");
      process.exit(1);
    }

    const spec = JSON.parse(readFileSync(resolve(jobFile), "utf8"));
    const client = new Sharedots({ coordinator, token });
    const room = await client.connect(roomId);
    const job = await room.submit(spec);
    console.log(`Submitted job ${job.jobId} to room ${roomId}`);
    job.on("progress", (p) => {
      console.log(`  progress: ${p.percent}% (${p.completedTasks ?? 0}/${p.totalTasks ?? 0})`);
    });
    const result = await job.result();
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  if (group === "bench") {
    const repoRoot = resolve(__dirname, "../../..");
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

  console.error(`Unknown command: ${positional.join(" ")}`);
  printHelp();
  process.exit(1);
}

const checkIsMain = () => {
  if (!process.argv[1]) return false;
  const target = resolve(fileURLToPath(import.meta.url)).toLowerCase();
  if (resolve(process.argv[1]).toLowerCase() === target) return true;
  try {
    if (realpathSync(process.argv[1]).toLowerCase() === target) return true;
  } catch {}
  return false;
};

const isMain = checkIsMain();

if (isMain) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
