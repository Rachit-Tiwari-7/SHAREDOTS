import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { Sharedots } from "sharedots";
import { readConfig } from "../daemon-runner.js";
import type { ParsedFlags } from "../parser.js";
import { runInteractiveJobRunner } from "../runner/interactive.js";
import { runScript } from "../runner/submit.js";

function parsePartitionCount(flags: ParsedFlags): number | undefined {
  if (typeof flags.partitions === "number") return flags.partitions;
  if (typeof flags.partitions === "string") return parseInt(flags.partitions, 10);
  if (typeof flags.p === "string" || typeof flags.p === "number") return Number(flags.p);
  return undefined;
}

function resolveJobConnection(flags: ParsedFlags, defaultCoord: string) {
  const cfg = readConfig();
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
  return { roomId, token, coordinator };
}

function extractScriptArgs(flags: ParsedFlags, positionalArgs: string[]): string[] {
  const scriptArgs = [...positionalArgs];
  const reserved = new Set([
    "coordinator",
    "room",
    "token",
    "partitions",
    "p",
    "cpu",
    "memory",
    "gpu",
    "timeout",
    "json",
    "help",
    "h",
  ]);
  for (const [k, v] of Object.entries(flags)) {
    if (reserved.has(k)) continue;
    if (typeof v === "boolean" && v) {
      scriptArgs.push(`--${k}`);
    } else if (typeof v === "string" || typeof v === "number") {
      scriptArgs.push(`--${k}`, String(v));
    }
  }
  return scriptArgs;
}

export async function handleRunCommand(
  sub: string | undefined,
  rest: string[],
  flags: ParsedFlags,
  defaultCoord: string,
): Promise<void> {
  const targetScript = sub ?? (typeof flags.file === "string" ? flags.file : undefined);
  const partitions = parsePartitionCount(flags);
  const { roomId, token, coordinator } = resolveJobConnection(flags, defaultCoord);

  if (targetScript) {
    await runScript({
      scriptPath: targetScript,
      coordinator,
      roomId,
      token,
      partitions,
      args: extractScriptArgs(flags, rest),
      cpu:
        typeof flags.cpu === "string"
          ? parseInt(flags.cpu, 10)
          : typeof flags.cpu === "number"
            ? flags.cpu
            : undefined,
      memory: typeof flags.memory === "string" ? flags.memory : undefined,
      gpu: flags.gpu === true,
      timeout:
        typeof flags.timeout === "string"
          ? parseInt(flags.timeout, 10)
          : typeof flags.timeout === "number"
            ? flags.timeout
            : undefined,
    });
    return;
  }

  await runInteractiveJobRunner({
    coordinator,
    roomId,
    token,
    preset: typeof flags.preset === "string" ? flags.preset : undefined,
    partitions,
  });
}

export async function handleJobCommand(
  sub: string | undefined,
  rest: string[],
  flags: ParsedFlags,
  defaultCoord: string,
): Promise<boolean> {
  if (sub === "submit") {
    const jobFile = rest[0];
    if (!jobFile || !existsSync(resolve(jobFile))) {
      console.error(
        "Usage: sharedots job submit <job.json> [--coordinator URL] [--room ROOM_ID] [--token SECRET]",
      );
      process.exit(1);
    }
    const { roomId, token, coordinator } = resolveJobConnection(flags, defaultCoord);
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
    return true;
  }

  if (sub === "run" || !sub) {
    await handleRunCommand(rest[0], rest.slice(1), flags, defaultCoord);
    return true;
  }

  return false;
}
