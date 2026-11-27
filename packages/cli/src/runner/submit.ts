import { existsSync } from "node:fs";
import { basename, resolve } from "node:path";
import readline from "node:readline";
import {
  DEFAULT_COORDINATOR_URL,
  PRESET_SCRIPTS,
  type PresetScriptName,
  buildScriptJobSpec,
  ensurePresetScriptFile,
} from "@sharedots/presets";
import { Room, Sharedots } from "sharedots";
import { readConfig } from "../daemon-runner.js";

export function promptUser(query: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return new Promise((res) => {
    rl.question(query, (ans) => {
      rl.close();
      res(ans.trim());
    });
  });
}

export interface ScriptRunOptions {
  scriptPath: string;
  coordinator?: string;
  roomId?: string;
  token?: string;
  partitions?: number;
  args?: string[];
  cpu?: number;
  memory?: string;
  gpu?: boolean;
  timeout?: number;
  priority?: number;
}

export function renderProgressBar(percent: number, completed: number, total: number): void {
  const clamped = Math.min(100, Math.max(0, percent));
  const barLen = 24;
  const filled = Math.round((clamped / 100) * barLen);
  const bar = "█".repeat(filled) + "░".repeat(Math.max(0, barLen - filled));
  process.stdout.write(`\r  [${bar}] ${clamped}% (${completed}/${total} tasks finished)`);
}

export async function resolveOrConnectRoom(options: {
  coordinator?: string;
  roomId?: string;
  token?: string;
}): Promise<{ client: Sharedots; room: Room; coordinator: string; roomId: string; token: string }> {
  const cfg = readConfig();
  const coordinator = (
    options.coordinator ??
    process.env.SHAREDOTS_COORDINATOR ??
    cfg?.coordinator ??
    DEFAULT_COORDINATOR_URL
  ).replace(/\/$/, "");
  let roomId = options.roomId ?? process.env.SHAREDOTS_ROOM_ID ?? cfg?.roomId;
  let token =
    options.token ??
    process.env.SHAREDOTS_TOKEN ??
    (options.roomId && options.roomId !== cfg?.roomId ? undefined : cfg?.token);

  const client = new Sharedots({ coordinator, token });

  if (!roomId || !token) {
    process.stdout.write(`No active room configured. Creating ephemeral compute room on ${coordinator}... `);
    const created = await client.createRoom(`run-${Date.now().toString(36)}`);
    roomId = created.roomId;
    token = created.secret;
    console.log(`\x1b[32m✔ Created (${roomId})\x1b[0m`);
  }

  const room = await client.connect(roomId, token);
  return { client, room, coordinator, roomId, token };
}

export async function runScript(options: ScriptRunOptions): Promise<void> {
  let absPath = resolve(options.scriptPath);
  if (!existsSync(absPath)) {
    const baseName = basename(options.scriptPath);
    if (baseName in PRESET_SCRIPTS) {
      absPath = ensurePresetScriptFile(baseName as PresetScriptName);
    } else {
      throw new Error(`Script file not found at ${absPath}`);
    }
  }

  console.log(`\n\x1b[1m\x1b[36m⚡ SHAREDOTS SCRIPT RUNNER\x1b[0m\n`);
  console.log(`Script:       ${absPath}`);
  const partitions = options.partitions ?? 4;
  console.log(`Partitions:   ${partitions}`);

  const { room, coordinator, roomId } = await resolveOrConnectRoom({
    coordinator: options.coordinator,
    roomId: options.roomId,
    token: options.token,
  });

  console.log(`Coordinator:  ${coordinator}`);
  console.log(`Room ID:      ${roomId}`);

  const scriptName = basename(absPath);
  process.stdout.write(`Packaging script '${scriptName}' as input artifact... `);
  const artifact = await room.uploadArtifact(absPath, scriptName, { shared: true });
  console.log(`\x1b[32m✔ Uploaded (${artifact.artifactId}, ${artifact.sizeBytes} bytes)\x1b[0m`);

  const spec = buildScriptJobSpec({
    scriptName,
    artifact,
    partitions,
    args: options.args,
    cpu: options.cpu,
    memory: options.memory,
    gpu: options.gpu,
    timeout: options.timeout,
    priority: options.priority,
  });

  console.log(`Submitting distributed job '${spec.name}'...`);
  const job = await room.submit(spec);
  console.log(`\x1b[32m✔ Dispatched job ${job.jobId}\x1b[0m\n`);

  job.on("progress", (p) => {
    renderProgressBar(p.percent, p.completedTasks ?? 0, p.totalTasks ?? partitions);
  });

  const result = await job.result();
  console.log(`\n\n\x1b[32m✔ Job ${result.jobId} completed successfully! Status: ${result.status.toUpperCase()}\x1b[0m`);

  if (result.resultArtifactId) {
    console.log(`Result Artifact ID: ${result.resultArtifactId}`);
    try {
      const outBuffer = await room.downloadArtifact(result.resultArtifactId);
      console.log(`\n\x1b[1m--- Aggregated Task Output ---\x1b[0m`);
      console.log(outBuffer.toString("utf8"));
    } catch {
      // Artifact preview unavailable
    }
  }
}
