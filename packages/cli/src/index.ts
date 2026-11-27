#!/usr/bin/env node
import { existsSync, readFileSync, realpathSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_COORDINATOR_URL } from "@sharedots/presets";
import {
  handleBenchCommand,
  handleDashboardCommand,
  handleJoinCommand,
  handleRoomCommand,
  handleTuiCommand,
} from "./commands/cluster.js";
import { handleJobCommand, handleRunCommand } from "./commands/job.js";
import { handleWorkerCommand } from "./commands/worker.js";
import { parseFlags } from "./parser.js";
import { runUpWizard } from "./up-wizard.js";

export { parseFlags } from "./parser.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CLI_VERSION = "0.1.9";

function getCliVersion(): string {
  try {
    const pkgPath = resolve(__dirname, "../package.json");
    if (existsSync(pkgPath)) {
      const pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
      if (pkg.version) return pkg.version;
    }
  } catch {
    // ignore version lookup fallback
  }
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
  --coordinator <url>           Coordinator endpoint (default: ${DEFAULT_COORDINATOR_URL})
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
    DEFAULT_COORDINATOR_URL;

  if (group === "up") {
    await runUpWizard({
      cluster: Boolean(flags.cluster),
      contributor: Boolean(flags.contributor),
      joinCode:
        typeof flags.join === "string"
          ? flags.join
          : sub?.startsWith("sd_join_")
            ? sub
            : undefined,
      coordinator: typeof flags.coordinator === "string" ? flags.coordinator : undefined,
      yes: Boolean(flags.yes || flags.y),
      foreground: Boolean(flags.foreground),
    });
    return;
  }

  if (group === "join") return handleJoinCommand(sub, rest, flags);
  if (group === "tui") return handleTuiCommand(defaultCoord);
  if (group === "dashboard") return handleDashboardCommand(flags, defaultCoord);
  if (group === "run") return handleRunCommand(sub, rest, flags, defaultCoord);
  if (group === "bench") return handleBenchCommand();
  if (group === "room" && (await handleRoomCommand(sub, flags, defaultCoord))) return;
  if (group === "worker" && handleWorkerCommand(sub, rest, flags, defaultCoord)) return;
  if (group === "job" && (await handleJobCommand(sub, rest, flags, defaultCoord))) return;

  console.error(`Unknown command: ${positional.join(" ")}`);
  printHelp();
  process.exit(1);
}

const isMain = (() => {
  if (!process.argv[1]) return false;
  const target = resolve(fileURLToPath(import.meta.url)).toLowerCase();
  if (resolve(process.argv[1]).toLowerCase() === target) return true;
  try {
    return realpathSync(process.argv[1]).toLowerCase() === target;
  } catch {
    return false;
  }
})();

if (isMain) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  });
}
