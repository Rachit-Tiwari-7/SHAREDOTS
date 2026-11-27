/**
 * Embedded Pure Node.js Worker Daemon Fallback
 * Provides transparent worker execution when the native Rust binary is not installed or available.
 */
import { execSync, spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  COORDINATOR_ROUTES,
  computeRequestSignature,
  createEnvelope,
  decodeEnvelope,
  encodeEnvelope,
  type ArtifactRef,
  type HostProcessInfo,
  type HostServiceInfo,
  type MessageEnvelope,
  type SystemTelemetry,
  type TaskManifest,
} from "@sharedots/protocol";
import { WebSocket, type RawData } from "ws";

export interface NodeWorkerOptions {
  coordinator: string;
  roomId: string;
  token: string;
  cpuLimit?: number;
  memoryLimitMb?: number;
  stateDir?: string;
  workDir?: string;
  workerId?: string;
  heartbeatIntervalSec?: number;
}

export class NodeWorkerDaemon {
  private ws: WebSocket | null = null;
  private heartbeatTimer: NodeJS.Timeout | null = null;
  private isRunning = false;
  private workerId: string;
  private options: NodeWorkerOptions;
  private workDir: string;
  private activeTasks = new Set<string>();

  constructor(options: NodeWorkerOptions) {
    this.options = options;
    const home = process.env.SHAREDOTS_HOME
      ? path.resolve(process.env.SHAREDOTS_HOME)
      : path.join(os.homedir(), ".sharedots");

    this.workDir = options.workDir || path.join(home, "work");
    mkdirSync(this.workDir, { recursive: true });

    const stateDir = options.stateDir || path.join(home, "state");
    mkdirSync(stateDir, { recursive: true });

    const widFile = path.join(stateDir, "worker_id");
    if (existsSync(widFile)) {
      this.workerId = readFileSync(widFile, "utf8").trim();
    } else {
      this.workerId = options.workerId || `node-worker-${randomBytes(6).toString("hex")}`;
      try {
        writeFileSync(widFile, this.workerId, "utf8");
      } catch {
        // ignore
      }
    }
  }

  public async start(): Promise<void> {
    if (this.isRunning) return;
    this.isRunning = true;

    const { coordinator, roomId, token } = this.options;
    const wsScheme = coordinator.startsWith("https") ? "wss" : "ws";
    const hostPort = coordinator.replace(/^https?:\/\//, "");
    const wsUrl = `${wsScheme}://${hostPort}/ws`;

    const ts = Math.floor(Date.now() / 1000);
    const sig = computeRequestSignature(token, "GET", "/ws", ts, roomId);

    console.log(`[node-worker] Connecting to coordinator at ${coordinator} (room: ${roomId}, id: ${this.workerId})...`);

    this.ws = new WebSocket(wsUrl, {
      headers: {
        "x-sharedots-room": roomId,
        "x-sharedots-ts": String(ts),
        "x-sharedots-sig": sig,
      },
    });

    this.ws.on("open", () => {
      console.log(`[node-worker] Connected to coordinator over WebSocket.`);
      this.register();
      this.startHeartbeat();
    });

    this.ws.on("message", (data: RawData) => {
      try {
        const buf = Buffer.isBuffer(data) ? data : Buffer.from(data as ArrayBuffer);
        const env = decodeEnvelope(buf);
        void this.handleEnvelope(env);
      } catch (err) {
        console.error(`[node-worker] Failed to decode incoming envelope:`, err);
      }
    });

    this.ws.on("close", (code: number, reason: Buffer) => {
      console.log(`[node-worker] Connection closed (${code}: ${reason.toString()}).`);
      this.cleanup();
      if (this.isRunning) {
        console.log(`[node-worker] Reconnecting in 3s...`);
        setTimeout(() => void this.start(), 3000);
      }
    });

    this.ws.on("error", (err: Error) => {
      console.error(`[node-worker] WebSocket error: ${err.message}`);
    });
  }

  private collectSystemTelemetry(): SystemTelemetry {
    const processes: HostProcessInfo[] = [];
    try {
      if (process.platform === "win32") {
        const out = execSync("tasklist /FO CSV /NH", {
          encoding: "utf8",
          timeout: 1500,
          stdio: ["ignore", "pipe", "ignore"],
        });
        for (const rawLine of out.split(/\r?\n/)) {
          if (!rawLine.trim()) continue;
          const cols = rawLine.split('","').map((c) => c.replace(/^"|"$/g, ""));
          const name = cols[0];
          const pid = Number(cols[1]);
          const memStr = (cols[4] || "").replace(/[^\d]/g, "");
          const memoryMb = memStr ? Math.round(Number(memStr) / 1024) : 0;
          if (name && Number.isFinite(pid)) {
            const lower = name.toLowerCase();
            const role = lower.includes("python")
              ? "python-runtime"
              : lower.includes("node") || lower.includes("sharedots")
                ? "mesh-daemon"
                : lower.includes("docker") || lower.includes("wsl")
                  ? "container"
                  : "host-process";
            processes.push({ pid, name, memoryMb, role });
          }
        }
      } else {
        const out = execSync("ps -eo pid=,comm=,pcpu=,rss=", {
          encoding: "utf8",
          timeout: 1500,
          stdio: ["ignore", "pipe", "ignore"],
        });
        for (const rawLine of out.split(/\r?\n/)) {
          const m = rawLine.trim().match(/^(\d+)\s+(\S+)\s+([\d.]+)\s+(\d+)/);
          if (!m) continue;
          const pid = Number(m[1]);
          const name = m[2]!;
          const cpuPct = Number(m[3]);
          const memoryMb = Math.round(Number(m[4]) / 1024);
          const lower = name.toLowerCase();
          const role = lower.includes("python")
            ? "python-runtime"
            : lower.includes("node") || lower.includes("sharedots")
              ? "mesh-daemon"
              : lower.includes("docker") || lower.includes("containerd")
                ? "container"
                : "host-process";
          processes.push({ pid, name, cpuPct, memoryMb, role });
        }
      }
    } catch {
      // Host process inspection unavailable in restricted sandbox
    }

    processes.sort((a, b) => (b.memoryMb ?? 0) - (a.memoryMb ?? 0));

    const services: HostServiceInfo[] = [
      {
        name: "sharedots-node-worker",
        status: "running",
        detail: `PID ${process.pid} · ${this.activeTasks.size} active task(s)`,
      },
      {
        name: "coordinator-ws-channel",
        status: this.ws?.readyState === WebSocket.OPEN ? "running" : "stopped",
        detail: this.options.coordinator,
      },
      {
        name: "python-executor",
        status: "ready",
        detail: process.platform === "win32" ? "python subprocess runner" : "python3 subprocess runner",
      },
      {
        name: "artifact-cas-cache",
        status: "ready",
        detail: this.workDir,
      },
    ];

    return {
      uptimeSec: Math.round(os.uptime()),
      loadAvg: os.loadavg().map((n) => Number(n.toFixed(2))),
      processes: processes.slice(0, 12),
      services,
    };
  }

  private register(): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    const cpus = os.cpus();
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const systemTelemetry = this.collectSystemTelemetry();

    const reg = createEnvelope("worker.register", this.workerId, {
      roomId: this.options.roomId,
      daemonVersion: "0.1.3-node",
      capabilities: {
        workerId: this.workerId,
        hostname: os.hostname(),
        operatingSystem: os.platform(),
        architecture: os.arch(),
        cpu: {
          model: cpus[0]?.model || "Node Runtime Host CPU",
          cores: cpus.length || 4,
          utilization: 10,
        },
        memory: {
          total: totalMem,
          available: freeMem,
          utilization: Math.round(((totalMem - freeMem) / totalMem) * 100),
        },
        gpus: [],
        supportedRuntimes: ["python", "wasm"],
        status: "online",
        limits: {
          cpuLimitPercent: this.options.cpuLimit,
          memoryLimitBytes: this.options.memoryLimitMb
            ? this.options.memoryLimitMb * 1024 * 1024
            : undefined,
          gpuEnabled: false,
        },
        systemTelemetry,
      },
    });

    this.ws.send(encodeEnvelope(reg));
    console.log(`[node-worker] Registered capabilities (${cpus.length} cores, ${Math.round(totalMem / (1024 ** 3))}GB RAM).`);
    this.pullNextTask();
  }

  public pullNextTask(batchSize?: number): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    try {
      const payload: { workerId: string; roomId: string; batchSize?: number; maxTasks?: number } = {
        workerId: this.workerId,
        roomId: this.options.roomId,
      };
      if (batchSize !== undefined) {
        payload.batchSize = batchSize;
        payload.maxTasks = batchSize;
      }
      const env = createEnvelope("task.pull", this.workerId, payload);
      this.ws.send(encodeEnvelope(env));
    } catch {
      // ignore
    }
  }

  private startHeartbeat(): void {
    const intervalSec = this.options.heartbeatIntervalSec || 5;
    this.heartbeatTimer = setInterval(() => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
      const totalMem = os.totalmem();
      const freeMem = os.freemem();
      const memUtil = totalMem > 0 ? Math.min(100, Math.round(((totalMem - freeMem) / totalMem) * 100)) : 0;
      const load1 = os.loadavg()[0] || 0;
      const cores = os.cpus().length || 1;
      const cpuUtil = Math.min(100, Math.max(5, Math.round((load1 / cores) * 100)));
      const systemTelemetry = this.collectSystemTelemetry();

      const hb = createEnvelope("worker.heartbeat", this.workerId, {
        workerId: this.workerId,
        roomId: this.options.roomId,
        status: this.activeTasks.size > 0 ? "busy" : "online",
        cpuUtilization: cpuUtil,
        memoryAvailable: freeMem,
        memoryUtilization: memUtil,
        gpuUtilizations: [],
        activeTaskIds: Array.from(this.activeTasks),
        systemTelemetry,
      });

      this.ws.send(encodeEnvelope(hb));
    }, intervalSec * 1000);
  }

  private async handleEnvelope(env: MessageEnvelope): Promise<void> {
    if (env.type === "task.assign") {
      const payload = env.payload as { manifest: TaskManifest };
      if (payload?.manifest) {
        await this.executeTask(payload.manifest);
      }
    } else if (env.type === "task.cancel") {
      const payload = env.payload as { taskId: string };
      if (payload?.taskId) {
        this.activeTasks.delete(payload.taskId);
        console.log(`[node-worker] Task ${payload.taskId} cancelled by coordinator.`);
      }
    }
  }

  private async executeTask(manifest: TaskManifest): Promise<void> {
    const { taskId, jobId, attempt } = manifest;
    const taskStartMs = Date.now();
    this.activeTasks.add(taskId);
    console.log(`[node-worker] Starting task ${taskId} (job ${jobId}, entrypoint: ${manifest.entrypoint || "script"})...`);

    // Report task started
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      const startEnv = createEnvelope("task.started", this.workerId, {
        taskId,
        jobId,
        workerId: this.workerId,
        attempt,
        startedAt: taskStartMs,
      });
      this.ws.send(encodeEnvelope(startEnv));
    }

    const taskDir = path.join(this.workDir, `task-${taskId}`);
    const inputDir = path.join(taskDir, "inputs");
    const outputDir = path.join(taskDir, "output");
    mkdirSync(inputDir, { recursive: true });
    mkdirSync(outputDir, { recursive: true });

    const outputPath = path.join(outputDir, "output.json");

    try {
      // 1. Download input artifacts
      for (const input of manifest.inputs || []) {
        await this.downloadArtifact(input.artifactId, path.join(inputDir, input.filename));
      }

      // 2. Execute process
      const pythonBin = process.platform === "win32" ? "python" : "python3";
      const entrypointFile = manifest.entrypoint
        ? path.join(inputDir, manifest.entrypoint)
        : path.join(inputDir, "main.py");

      const scriptArgs = manifest.args || [];
      const args = [entrypointFile, ...scriptArgs];

      const envVars = {
        ...process.env,
        SHAREDOTS_TASK_ID: taskId,
        SHAREDOTS_JOB_ID: jobId,
        SHAREDOTS_INPUT_DIR: inputDir,
        SHAREDOTS_OUTPUT_PATH: outputPath,
        ...manifest.env,
      };

      const proc = spawn(pythonBin, args, {
        cwd: taskDir,
        env: envVars,
      });

      let stdoutLogs = "";
      let stderrLogs = "";

      proc.stdout.on("data", (chunk: Buffer) => {
        stdoutLogs += chunk.toString("utf8");
      });

      proc.stderr.on("data", (chunk: Buffer) => {
        stderrLogs += chunk.toString("utf8");
      });

      const exitCode = await new Promise<number>((resolve) => {
        proc.on("close", (code) => resolve(code ?? 0));
        proc.on("error", (err) => {
          stderrLogs += `\nExecution error: ${err.message}`;
          resolve(1);
        });
      });

      if (exitCode !== 0) {
        throw new Error(`Process exited with code ${exitCode}. Details: ${stderrLogs || stdoutLogs}`);
      }

      console.log(`[node-worker] Task ${taskId} compute completed successfully.`);

      // 3. Upload output artifact if exists
      const ulStartMs = Date.now();
      let outputRef: ArtifactRef | undefined;
      if (existsSync(outputPath)) {
        outputRef = await this.uploadArtifact(outputPath, manifest.outputFilename || "output.json", jobId);
      }
      const uploadMs = Date.now() - ulStartMs;
      const durationMs = Date.now() - taskStartMs;

      // 4. Send task.completed
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        const compEnv = createEnvelope("task.completed", this.workerId, {
          taskId,
          jobId,
          workerId: this.workerId,
          attempt,
          durationMs,
          downloadMs: 0,
          computeMs: Math.max(0, durationMs - uploadMs),
          uploadMs,
          output: outputRef,
          exitCode: 0,
        });
        this.ws.send(encodeEnvelope(compEnv));
      }

      console.log(`[node-worker] Task ${taskId} reported complete to coordinator.`);
    } catch (err: unknown) {
      console.error(`[node-worker] Task ${taskId} failed:`, err);
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        const failEnv = createEnvelope("task.failed", this.workerId, {
          taskId,
          jobId,
          workerId: this.workerId,
          attempt,
          code: "EXECUTION_FAILED",
          message: err instanceof Error ? err.message : String(err),
          retryable: false,
        });
        this.ws.send(encodeEnvelope(failEnv));
      }
    } finally {
      this.activeTasks.delete(taskId);
      this.pullNextTask();
    }
  }

  private async downloadArtifact(artifactId: string, destPath: string): Promise<void> {
    const { coordinator, token, roomId } = this.options;
    const url = `${coordinator}/api/artifacts/${artifactId}`;
    const ts = Math.floor(Date.now() / 1000);
    const sig = computeRequestSignature(token, "GET", `/api/artifacts/${artifactId}`, ts, roomId);

    const res = await fetch(url, {
      headers: {
        "x-sharedots-room": roomId,
        "x-sharedots-ts": String(ts),
        "x-sharedots-sig": sig,
      },
    });

    if (!res.ok) {
      throw new Error(`Failed to download artifact ${artifactId}: HTTP ${res.status}`);
    }

    const buf = Buffer.from(await res.arrayBuffer());
    writeFileSync(destPath, buf);
  }

  private async uploadArtifact(filePath: string, filename: string, jobId: string): Promise<ArtifactRef> {
    const { coordinator, token, roomId } = this.options;
    const buf = readFileSync(filePath);
    const sha = createHash("sha256").update(buf).digest("hex");
    const ts = Math.floor(Date.now() / 1000);

    const initPath = COORDINATOR_ROUTES.ARTIFACTS_INIT;
    const initSig = computeRequestSignature(token, "POST", initPath, ts, roomId);
    const initRes = await fetch(`${coordinator}${initPath}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-sharedots-room": roomId,
        "x-sharedots-ts": String(ts),
        "x-sharedots-sig": initSig,
      },
      body: JSON.stringify({ jobId, filename, sizeBytes: buf.byteLength, sha256: sha }),
    });

    if (!initRes.ok) {
      throw new Error(`Failed to init artifact upload: HTTP ${initRes.status}`);
    }
    const { artifactId } = (await initRes.json()) as { artifactId: string };

    const chunkPath = COORDINATOR_ROUTES.artifactChunk(artifactId, 0);
    const chunkSig = computeRequestSignature(token, "PUT", chunkPath, ts, roomId);
    await fetch(`${coordinator}${chunkPath}`, {
      method: "PUT",
      headers: {
        "x-sharedots-room": roomId,
        "x-sharedots-ts": String(ts),
        "x-sharedots-sig": chunkSig,
        "x-chunk-sha256": sha,
      },
      body: buf,
    });

    const finPath = COORDINATOR_ROUTES.artifactFinalize(artifactId);
    const finSig = computeRequestSignature(token, "POST", finPath, ts, roomId);
    const finRes = await fetch(`${coordinator}${finPath}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-sharedots-room": roomId,
        "x-sharedots-ts": String(ts),
        "x-sharedots-sig": finSig,
      },
      body: JSON.stringify({ totalChunks: 1, sha256: sha }),
    });

    if (!finRes.ok) {
      throw new Error(`Failed to finalize artifact upload: HTTP ${finRes.status}`);
    }
    return (await finRes.json()) as ArtifactRef;
  }

  public stop(): void {
    this.isRunning = false;
    this.cleanup();
  }

  private cleanup(): void {
    if (this.heartbeatTimer) {
      clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }
}

// Auto-run if invoked directly via CLI (e.g. node dist/node-worker.js)
const argv1 = (process.argv[1] || "").replace(/\\/g, "/");
if (argv1.endsWith("node-worker.js") || argv1.endsWith("node-worker.ts")) {
  const args = process.argv.slice(2);
  let coordinator = process.env.SHAREDOTS_COORDINATOR || "https://sharedots.onrender.com";
  let roomId = process.env.SHAREDOTS_ROOM_ID || "";
  let token = process.env.SHAREDOTS_TOKEN || "";

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--coordinator" && args[i + 1]) coordinator = args[++i]!;
    if (args[i] === "--room-id" && args[i + 1]) roomId = args[++i]!;
    if (args[i] === "--token" && args[i + 1]) token = args[++i]!;
  }

  if (!roomId || !token) {
    console.error("Usage: node-worker --coordinator <url> --room-id <room> --token <token>");
    process.exit(1);
  }

  const worker = new NodeWorkerDaemon({ coordinator, roomId, token });
  void worker.start();

  process.on("SIGINT", () => {
    worker.stop();
    process.exit(0);
  });
  process.on("SIGTERM", () => {
    worker.stop();
    process.exit(0);
  });
}
