#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { decodeInviteCode, encodeInviteCode } from "@sharedots/protocol";
import { Sharedots } from "sharedots";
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
} from "./daemon-runner.js";
import {
  constructDashboardUrl,
  openDashboardBridge,
  runInteractiveJobRunner,
  runScript,
} from "./job-runner.js";
import { runUpWizard } from "./up-wizard.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

export { parseFlags } from "./parser.js";
import { parseFlags } from "./parser.js";

const CLI_VERSION = "0.1.9";

function getCliVersion(): string {
  try {
    const pkgPath = resolve(__dirname, "../package.json");
    if (existsSync(pkgPath)) {
      const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
      if (pkg.version) return pkg.version;
    }
  } catch {}
  return CLI_VERSION;
}

function printHelp(): void {
  const v = getCliVersion();
  console.log(`
⚡ SHAREDOTS CLI v${v} — Universal Distributed Compute Mesh
   Coordinate compute power across machines, edge devices, and cloud nodes.

USAGE:
  sharedots <command> [arguments] [flags]

CORE COMMANDS:
  sharedots up                  Interactive onboarding wizard (create room or join mesh)
  sharedots join <CODE|URL>     Join a cluster room using an invite code or coordinator URL
  sharedots tui                 Launch the full interactive Terminal Dashboard & Cluster Monitor
  sharedots dashboard           Open the web dashboard control bridge in your default browser

DISTRIBUTED COMPUTE & JOBS:
  sharedots run [script.py]     Partition and execute a Python script across cluster workers
  sharedots job run             Interactive job studio to launch presets (Monte Carlo, Matrix, etc.)
  sharedots job submit <spec>   Submit a declarative JSON distributed job definition
  sharedots bench               Run distributed compute & matrix performance benchmarks

WORKER NODE MANAGEMENT:
  sharedots worker start        Launch the background worker daemon to contribute compute
  sharedots worker status       Check daemon operational status, metrics, and active tasks
  sharedots worker logs         Tail recent logs from the local worker daemon process
  sharedots worker stop         Stop the active background worker daemon
  sharedots worker join <ROOM>  Connect local daemon to a specific room with --token <SECRET>
  sharedots worker leave        Unregister worker and disconnect from the current mesh room

CLUSTER & ROOMS:
  sharedots room create         Create a new isolated compute room with an access token

GLOBAL FLAGS:
  --coordinator <url>           Coordinator endpoint (default: https://sharedots.onrender.com)
  --room <room_id>              Target room ID for jobs, worker, or dashboard
  --token <secret>              Room authentication secret token
  --partitions <N>              Number of parallel partitions/tasks for job execution
  --cpu-limit <N>               Max CPU core allocation for worker daemon
  --memory-limit <MB>           Max memory limit for worker daemon in MB
  --gpu                         Enable hardware GPU acceleration if available
  --foreground                  Run daemon or join process in foreground
  --json                        Format output as structured JSON
  -v, --version                 Print CLI version
  -h, --help                    Show this help reference

EXAMPLES:
  # Quick start interactive setup
  $ sharedots up

  # Launch the interactive terminal UI
  $ sharedots tui

  # Run a Python script partitioned across 4 workers
  $ sharedots run monte_carlo.py --partitions 4

  # Open the web dashboard
  $ sharedots dashboard

  # Start contributing idle compute in the background
  $ sharedots worker start --cpu-limit 8 --memory-limit 4096

Documentation & Repository: https://github.com/Rachit-Tiwari-7/SHAREDOTS
`);
}

async function main(): Promise<void> {
  const { positional, flags } = parseFlags(process.argv.slice(2));
  const [group, sub, ...rest] = positional;

  if (flags.version || flags.v || group === "version") {
    console.log(`@sharedots/cli v${getCliVersion()}`);
    return;
  }

  if (!group || flags.help || group === "help") {
    printHelp();
    return;
  }

  const defaultCoord =
    (typeof flags.coordinator === "string" ? flags.coordinator : undefined) ??
    process.env.SHAREDOTS_COORDINATOR ??
    "https://sharedots.onrender.com";

  if (group === "up") {
    await runUpWizard({
      cluster: Boolean(flags.cluster),
      contributor: Boolean(flags.contributor),
      joinCode: typeof flags.join === "string" ? flags.join : sub?.startsWith("sd_join_") ? sub : undefined,
      coordinator: typeof flags.coordinator === "string" ? flags.coordinator : undefined,
      yes: Boolean(flags.yes || flags.y),
      foreground: Boolean(flags.foreground),
    });
    return;
  }

  if (group === "join") {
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
      const res = await fetch(`${decoded.coordinatorUrl}/api/overview`, { signal: AbortSignal.timeout(3000) });
      if (!res.ok && res.status !== 401 && res.status !== 403) {
        console.warn(`Warning: Coordinator returned status ${res.status}`);
      }
    } catch (err) {
      console.warn(`Notice: Could not ping ${decoded.coordinatorUrl} (${err instanceof Error ? err.message : String(err)}). Continuing with configuration.`);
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
    return;
  }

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
    const inviteCode = encodeInviteCode(defaultCoord, room.roomId, room.secret);

    if (flags.json) {
      console.log(JSON.stringify({ ...room, inviteCode }, null, 2));
    } else {
      console.log(`Room created successfully`);
      console.log(`  ROOM_ID:     ${room.roomId}`);
      console.log(`  ROOM_SECRET: ${room.secret}`);
      console.log(`  COORDINATOR: ${defaultCoord}`);
      console.log(`  INVITE_CODE: ${inviteCode}`);
      console.log(`\nJoin a worker with 1-command:`);
      console.log(`  sharedots join ${inviteCode}`);
      console.log(`Or classic style:`);
      console.log(`  sharedots worker join ${room.roomId} --coordinator ${defaultCoord} --token ${room.secret}`);
    }
    return;
  }

  if (group === "worker") {
    if (sub === "join") {
      const firstArg = rest[0];
      // If first argument is an invite code, decode it directly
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
          return;
        }
      }

      const roomId = firstArg;
      const token =
        (typeof flags.token === "string" ? flags.token : undefined) ?? process.env.SHAREDOTS_TOKEN;
      if (!roomId || !token) {
        console.error("Usage: sharedots worker join <ROOM_ID> --token <SECRET> [--coordinator URL] OR sharedots join <CODE>");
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
        console.error("Worker is not joined to a room. Run `sharedots join <INVITE_CODE>` or `sharedots worker join <ROOM_ID> --token <SECRET>` first.");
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
      const res = stopDaemonProcess();
      if (res.stopped) {
        console.log(`Stopped worker daemon (PID ${res.pid})`);
      } else {
        console.log("Worker daemon was already stopped.");
      }
      return;
    }

    if (sub === "leave") {
      stopDaemonProcess();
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

  if (group === "run") {
    const cfg = readConfig();
    const targetScript = sub ?? (typeof flags.file === "string" ? flags.file : undefined);
    const partitions = typeof flags.partitions === "number"
      ? flags.partitions
      : typeof flags.partitions === "string"
        ? parseInt(flags.partitions, 10)
        : typeof flags.p === "string" || typeof flags.p === "number"
          ? Number(flags.p)
          : undefined;

    const roomId =
      (typeof flags.room === "string" ? flags.room : undefined) ??
      process.env.SHAREDOTS_ROOM_ID ??
      cfg?.roomId;
    const token =
      (typeof flags.token === "string" ? flags.token : undefined) ??
      process.env.SHAREDOTS_TOKEN ??
      (flags.room && flags.room !== cfg?.roomId ? undefined : cfg?.token);
    const coordinator =
      (typeof flags.coordinator === "string" ? flags.coordinator : undefined) ??
      process.env.SHAREDOTS_COORDINATOR ??
      cfg?.coordinator ??
      defaultCoord;

    if (targetScript) {
      const scriptArgs: string[] = [];
      for (const r of rest) {
        scriptArgs.push(r);
      }
      const reserved = new Set(["coordinator", "room", "token", "partitions", "p", "cpu", "memory", "gpu", "timeout", "json", "help", "h"]);
      for (const [k, v] of Object.entries(flags)) {
        if (reserved.has(k)) continue;
        if (typeof v === "boolean" && v) {
          scriptArgs.push(`--${k}`);
        } else if (typeof v === "string" || typeof v === "number") {
          scriptArgs.push(`--${k}`, String(v));
        }
      }

      await runScript({
        scriptPath: targetScript,
        coordinator,
        roomId,
        token,
        partitions,
        args: scriptArgs,
        cpu: typeof flags.cpu === "string" ? parseInt(flags.cpu, 10) : typeof flags.cpu === "number" ? flags.cpu : undefined,
        memory: typeof flags.memory === "string" ? flags.memory : undefined,
        gpu: flags.gpu === true,
        timeout: typeof flags.timeout === "string" ? parseInt(flags.timeout, 10) : typeof flags.timeout === "number" ? flags.timeout : undefined,
      });
      return;
    }

    // Interactive job runner if no script file was passed
    await runInteractiveJobRunner({
      coordinator,
      roomId,
      token,
      preset: typeof flags.preset === "string" ? flags.preset : undefined,
      partitions,
    });
    return;
  }

  if (group === "dashboard") {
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
    const port = typeof flags.port === "string" ? flags.port : typeof flags.p === "string" ? flags.p : "3000";

    await openDashboardBridge({
      coordinator,
      roomId,
      token,
      port,
      hosted: flags.hosted === true,
      openBrowser: flags["no-open"] !== true,
    });
    return;
  }

  if (group === "job") {
    if (sub === "submit") {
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

    if (sub === "run" || !sub) {
      const cfg = readConfig();
      const targetScript = rest[0] ?? (typeof flags.file === "string" ? flags.file : undefined);
      const partitions = typeof flags.partitions === "number"
        ? flags.partitions
        : typeof flags.partitions === "string"
          ? parseInt(flags.partitions, 10)
          : typeof flags.p === "string" || typeof flags.p === "number"
            ? Number(flags.p)
            : undefined;

      const roomId =
        (typeof flags.room === "string" ? flags.room : undefined) ??
        process.env.SHAREDOTS_ROOM_ID ??
        cfg?.roomId;
      const token =
        (typeof flags.token === "string" ? flags.token : undefined) ??
        process.env.SHAREDOTS_TOKEN ??
        (flags.room && flags.room !== cfg?.roomId ? undefined : cfg?.token);
      const coordinator =
        (typeof flags.coordinator === "string" ? flags.coordinator : undefined) ??
        process.env.SHAREDOTS_COORDINATOR ??
        cfg?.coordinator ??
        defaultCoord;

      if (targetScript) {
        const scriptArgs: string[] = [];
        const reserved = new Set(["coordinator", "room", "token", "partitions", "p", "cpu", "memory", "gpu", "timeout", "json", "help", "h"]);
        for (const [k, v] of Object.entries(flags)) {
          if (reserved.has(k)) continue;
          if (typeof v === "boolean" && v) {
            scriptArgs.push(`--${k}`);
          } else if (typeof v === "string" || typeof v === "number") {
            scriptArgs.push(`--${k}`, String(v));
          }
        }

        await runScript({
          scriptPath: targetScript,
          coordinator,
          roomId,
          token,
          partitions,
          args: scriptArgs,
          cpu: typeof flags.cpu === "string" ? parseInt(flags.cpu, 10) : typeof flags.cpu === "number" ? flags.cpu : undefined,
          memory: typeof flags.memory === "string" ? flags.memory : undefined,
          gpu: flags.gpu === true,
          timeout: typeof flags.timeout === "string" ? parseInt(flags.timeout, 10) : typeof flags.timeout === "number" ? flags.timeout : undefined,
        });
      } else {
        await runInteractiveJobRunner({
          coordinator,
          roomId,
          token,
          preset: typeof flags.preset === "string" ? flags.preset : undefined,
          partitions,
        });
      }
      return;
    }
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
