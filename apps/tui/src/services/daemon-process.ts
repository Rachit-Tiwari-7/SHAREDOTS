import { ChildProcess, spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { computeRequestSignature } from "@sharedots/protocol";

export type DaemonStatus = "STOPPED" | "SPAWNING" | "RUNNING" | "DETACHED";

export interface DaemonLaunchOptions {
  coordinator: string;
  roomId: string;
  token: string;
  cpuLimitPercent?: number;
  memoryLimitMb?: number;
  cacheMaxMb?: number;
  gpu?: boolean;
  stateDir?: string;
  workDir?: string;
  workerId?: string;
  heartbeatIntervalSec?: number;
}

export interface DaemonInfo {
  status: DaemonStatus;
  pid: number | null;
  workerId: string | null;
  startedAt: number | null;
  binaryPath: string | null;
  lastError: string | null;
}

export type DaemonLogListener = (line: string, level: "INFO" | "WARN" | "ERROR" | "DEBUG") => void;

function getSharedotsHome(): string {
  const dir = process.env.SHAREDOTS_HOME
    ? path.resolve(process.env.SHAREDOTS_HOME)
    : path.join(os.homedir(), ".sharedots");
  mkdirSync(dir, { recursive: true });
  return dir;
}

export function resolveDaemonBinary(): string {
  if (process.env.SHAREDOTS_DAEMON_BIN && existsSync(process.env.SHAREDOTS_DAEMON_BIN)) {
    return process.env.SHAREDOTS_DAEMON_BIN;
  }

  const isWin = process.platform === "win32";
  const exe = isWin ? "sharedots-daemon.exe" : "sharedots-daemon";

  // Check known repo and package locations
  const cwd = process.cwd();
  const home = getSharedotsHome();
  const appDataNpm = process.env.APPDATA ? path.join(process.env.APPDATA, "npm", exe) : null;
  const candidates = [
    path.join(__dirname, "..", "bin", exe),
    path.join(__dirname, "bin", exe),
    path.join(home, "bin", exe),
    ...(appDataNpm ? [appDataNpm] : []),
    path.resolve(__dirname, "../../../packages/cli/bin", exe),
    path.resolve(__dirname, "../../packages/cli/bin", exe),
    path.join(cwd, "packages", "cli", "bin", exe),
    path.join(cwd, "target", "release", exe),
    path.join(cwd, "target", "debug", exe),
    path.join(cwd, "..", "target", "release", exe),
    path.join(cwd, "..", "target", "debug", exe),
    path.join(cwd, "..", "..", "target", "release", exe),
    path.join(cwd, "..", "..", "target", "debug", exe),
  ];

  for (const cand of candidates) {
    if (existsSync(cand)) return path.resolve(cand);
  }

  return exe; // PATH fallback
}

export function resolveNodeWorkerScript(): string | null {
  const candidates = [
    path.resolve(__dirname, "node-worker.js"),
    path.resolve(__dirname, "..", "dist", "node-worker.js"),
    path.resolve(__dirname, "../../../packages/cli/dist/node-worker.js"),
    path.resolve(__dirname, "../../packages/cli/dist/node-worker.js"),
    path.resolve(__dirname, "../../../packages/cli/src/node-worker.ts"),
    path.resolve(__dirname, "../../packages/cli/src/node-worker.ts"),
    path.join(process.cwd(), "packages", "cli", "dist", "node-worker.js"),
    path.join(process.cwd(), "packages", "cli", "src", "node-worker.ts"),
  ];
  for (const c of candidates) {
    if (existsSync(c)) return path.resolve(c);
  }
  return null;
}

export function buildDaemonArgs(opts: DaemonLaunchOptions): string[] {
  const home = getSharedotsHome();
  const stateDir = opts.stateDir || path.join(home, "state");
  const workDir = opts.workDir || path.join(home, "work");

  const args: string[] = [
    "--coordinator",
    opts.coordinator,
    "--room-id",
    opts.roomId,
    "--token",
    opts.token,
    "--state-dir",
    stateDir,
    "--work-dir",
    workDir,
  ];

  if (opts.cpuLimitPercent !== undefined && opts.cpuLimitPercent > 0) {
    args.push("--cpu-limit", String(opts.cpuLimitPercent));
  }

  if (opts.memoryLimitMb !== undefined && opts.memoryLimitMb > 0) {
    args.push("--memory-limit", String(opts.memoryLimitMb));
  }

  if (opts.cacheMaxMb !== undefined && opts.cacheMaxMb > 0) {
    args.push("--cache-max-mb", String(opts.cacheMaxMb));
  }

  if (opts.gpu) {
    args.push("--gpu");
  }

  if (opts.workerId) {
    args.push("--worker-id", opts.workerId);
  }

  if (opts.heartbeatIntervalSec) {
    args.push("--heartbeat-sec", String(opts.heartbeatIntervalSec));
  }

  return args;
}

export class DaemonSupervisor {
  private child: ChildProcess | null = null;
  private status: DaemonStatus = "STOPPED";
  private pid: number | null = null;
  private workerId: string | null = null;
  private startedAt: number | null = null;
  private binaryPath: string | null = null;
  private lastError: string | null = null;
  private readonly listeners = new Set<DaemonLogListener>();
  private readonly statusListeners = new Set<(info: DaemonInfo) => void>();
  private activeLaunchOpts: DaemonLaunchOptions | null = null;
  private pendingRemoteLogs: Array<{ ts: number; source: string; level: string; workerId?: string; line: string }> = [];
  private logFlushTimer: NodeJS.Timeout | null = null;

  constructor() {
    this.checkExistingProcess();
  }

  private checkExistingProcess(): void {
    const home = getSharedotsHome();
    const pidFile = path.join(home, "worker.pid");
    if (existsSync(pidFile)) {
      try {
        const raw = readFileSync(pidFile, "utf8").trim();
        const existingPid = parseInt(raw, 10);
        if (Number.isFinite(existingPid)) {
          // Check if alive
          try {
            process.kill(existingPid, 0);
            this.pid = existingPid;
            this.status = "DETACHED";
            this.startedAt = Date.now();
          } catch {
            // Stale pid file
            rmSync(pidFile, { force: true });
          }
        }
      } catch {
        // Ignore read errors
      }
    }
  }

  onLog(listener: DaemonLogListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  onStatusChange(listener: (info: DaemonInfo) => void): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  private notifyStatus(): void {
    const info = this.getInfo();
    for (const l of this.statusListeners) {
      try {
        l(info);
      } catch {
        // ignore
      }
    }
  }

  private emitLog(line: string): void {
    if (!line.trim()) return;
    let level: "INFO" | "WARN" | "ERROR" | "DEBUG" = "INFO";
    const lower = line.toLowerCase();
    if (lower.includes("error") || lower.includes("fail") || lower.includes("panic")) {
      level = "ERROR";
    } else if (lower.includes("warn")) {
      level = "WARN";
    } else if (lower.includes("debug") || lower.includes("trace")) {
      level = "DEBUG";
    }

    // Try extracting worker_id if reported
    const widMatch = /worker_id[=:]\s*([a-zA-Z0-9_-]+)/i.exec(line);
    if (widMatch && widMatch[1]) {
      this.workerId = widMatch[1];
    }

    for (const l of this.listeners) {
      try {
        l(line, level);
      } catch {
        // ignore
      }
    }

    this.pendingRemoteLogs.push({
      ts: Date.now(),
      source: "daemon",
      level,
      workerId: this.workerId || undefined,
      line,
    });
    if (this.pendingRemoteLogs.length > 200) {
      this.pendingRemoteLogs.splice(0, this.pendingRemoteLogs.length - 200);
    }
    this.scheduleRemoteLogFlush();
  }

  private scheduleRemoteLogFlush(): void {
    if (this.logFlushTimer || !this.activeLaunchOpts) return;
    this.logFlushTimer = setTimeout(() => {
      this.logFlushTimer = null;
      void this.flushRemoteLogs();
    }, 1500);
    this.logFlushTimer.unref();
  }

  private async flushRemoteLogs(): Promise<void> {
    if (!this.activeLaunchOpts || this.pendingRemoteLogs.length === 0) return;
    const batch = this.pendingRemoteLogs.splice(0, 50);
    const { coordinator, roomId, token } = this.activeLaunchOpts;
    try {
      const ts = Math.floor(Date.now() / 1000);
      const pathname = "/api/daemon-logs";
      const sig = computeRequestSignature(token, "POST", pathname, ts, roomId);
      await fetch(`${coordinator.replace(/\/+$/, "")}${pathname}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-sharedots-room": roomId,
          "x-sharedots-ts": String(ts),
          "x-sharedots-sig": sig,
        },
        body: JSON.stringify({ logs: batch }),
      });
    } catch {
      // Coordinator may be offline or an older build without /api/daemon-logs
    }
  }

  getInfo(): DaemonInfo {
    return {
      status: this.status,
      pid: this.pid,
      workerId: this.workerId,
      startedAt: this.startedAt,
      binaryPath: this.binaryPath,
      lastError: this.lastError,
    };
  }

  async start(options: DaemonLaunchOptions): Promise<DaemonInfo> {
    if (this.status === "RUNNING" || this.status === "SPAWNING") {
      return this.getInfo();
    }

    // Terminate any previous detached daemon tracked in worker.pid so stale rooms do not keep looping
    if (this.status === "DETACHED" && this.pid) {
      await this.stop();
    }

    this.activeLaunchOpts = options;
    this.status = "SPAWNING";
    this.lastError = null;
    this.notifyStatus();

    let bin = resolveDaemonBinary();
    let args = buildDaemonArgs(options);

    if (!existsSync(bin)) {
      const nodeWorker = resolveNodeWorkerScript();
      if (nodeWorker) {
        this.emitLog(`[supervisor] Native daemon binary not found, launching embedded Node worker: ${nodeWorker}`);
        bin = process.execPath;
        args = [nodeWorker, ...args];
      }
    }

    this.binaryPath = bin;

    try {
      this.emitLog(`[supervisor] Spawning daemon binary: ${bin}`);
      this.emitLog(`[supervisor] Args: ${args.join(" ")}`);

      const child = spawn(bin, args, {
        stdio: ["ignore", "pipe", "pipe"],
        env: {
          ...process.env,
          RUST_LOG: process.env.RUST_LOG || "info",
        },
      });

      this.child = child;
      this.pid = child.pid || null;
      this.status = "RUNNING";
      this.startedAt = Date.now();
      this.notifyStatus();

      // Write PID file for cross-process awareness
      if (this.pid) {
        const home = getSharedotsHome();
        writeFileSync(path.join(home, "worker.pid"), String(this.pid), "utf8");
      }

      let stdoutBuf = "";
      child.stdout?.on("data", (chunk: Buffer) => {
        stdoutBuf += chunk.toString();
        const lines = stdoutBuf.split(/\r?\n/);
        stdoutBuf = lines.pop() || "";
        for (const line of lines) {
          this.emitLog(line);
        }
      });

      let stderrBuf = "";
      child.stderr?.on("data", (chunk: Buffer) => {
        stderrBuf += chunk.toString();
        const lines = stderrBuf.split(/\r?\n/);
        stderrBuf = lines.pop() || "";
        for (const line of lines) {
          this.emitLog(line);
        }
      });

      child.on("error", (err) => {
        this.lastError = err.message;
        this.status = "STOPPED";
        this.pid = null;
        this.emitLog(`[supervisor] Daemon error: ${err.message}`);
        this.notifyStatus();
      });

      child.on("exit", (code, signal) => {
        const home = getSharedotsHome();
        rmSync(path.join(home, "worker.pid"), { force: true });

        if (this.status !== "DETACHED") {
          this.status = "STOPPED";
          this.pid = null;
          this.child = null;
          this.emitLog(`[supervisor] Daemon exited with code ${code ?? 0} (signal ${signal || "none"})`);
          this.notifyStatus();
        }
      });

      return this.getInfo();
    } catch (err: unknown) {
      this.status = "STOPPED";
      this.pid = null;
      this.lastError = err instanceof Error ? err.message : String(err);
      this.emitLog(`[supervisor] Failed to spawn daemon: ${this.lastError}`);
      this.notifyStatus();
      throw err;
    }
  }

  async stop(): Promise<void> {
    if (this.child) {
      this.emitLog("[supervisor] Stopping daemon subprocess...");
      try {
        if (process.platform === "win32" && this.child.pid) {
          try {
            process.kill(this.child.pid, "SIGTERM");
          } catch {
            this.child.kill();
          }
        } else {
          this.child.kill("SIGTERM");
        }
      } catch {
        // ignore
      }
      this.child = null;
    } else if (this.pid && this.status === "DETACHED") {
      try {
        process.kill(this.pid, "SIGTERM");
      } catch {
        // ignore
      }
    }

    const home = getSharedotsHome();
    rmSync(path.join(home, "worker.pid"), { force: true });

    this.status = "STOPPED";
    this.pid = null;
    this.startedAt = null;
    this.notifyStatus();
  }

  async restart(options: DaemonLaunchOptions): Promise<DaemonInfo> {
    await this.stop();
    // Brief settle period
    await new Promise((r) => setTimeout(r, 400));
    return this.start(options);
  }

  detach(): DaemonInfo {
    if (this.child && this.child.pid) {
      this.child.unref();
      this.status = "DETACHED";
      this.emitLog(`[supervisor] Daemon process detached with PID ${this.child.pid}`);
      this.child = null;
      this.notifyStatus();
    }
    return this.getInfo();
  }
}
