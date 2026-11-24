import { spawn } from "node:child_process";
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

export interface LocalWorkerConfig {
  coordinator: string;
  roomId: string;
  token: string;
  joinedAt: string;
}

export function getHomeDir(): string {
  const dir = process.env.SHAREDOTS_HOME
    ? resolve(process.env.SHAREDOTS_HOME)
    : join(homedir(), ".sharedots");
  mkdirSync(dir, { recursive: true });
  return dir;
}

export function configPath(): string {
  return join(getHomeDir(), "worker-config.json");
}

export function pidPath(): string {
  return join(getHomeDir(), "worker.pid");
}

export function logPath(): string {
  return join(getHomeDir(), "worker.log");
}

export function readConfig(): LocalWorkerConfig | null {
  const p = configPath();
  if (!existsSync(p)) return null;
  try {
    return JSON.parse(readFileSync(p, "utf8")) as LocalWorkerConfig;
  } catch {
    return null;
  }
}

export function writeConfig(cfg: LocalWorkerConfig): void {
  writeFileSync(configPath(), `${JSON.stringify(cfg, null, 2)}\n`, "utf8");
}

export function resolveDaemonBinary(): string | null {
  if (process.env.SHAREDOTS_DAEMON_BIN && existsSync(process.env.SHAREDOTS_DAEMON_BIN)) {
    return process.env.SHAREDOTS_DAEMON_BIN;
  }
  const exe = process.platform === "win32" ? "sharedots-daemon.exe" : "sharedots-daemon";
  const repoRoot = resolve(__dirname, "../../..");
  const appDataNpm = process.env.APPDATA ? join(process.env.APPDATA, "npm", exe) : null;
  const candidates = [
    join(__dirname, "..", "bin", exe),
    join(__dirname, "bin", exe),
    join(getHomeDir(), "bin", exe),
    ...(appDataNpm ? [appDataNpm] : []),
    join(repoRoot, "target", "release", exe),
    join(repoRoot, "target", "debug", exe),
    join(process.cwd(), "target", "release", exe),
    join(process.cwd(), "target", "debug", exe),
  ];
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  return null;
}

export function resolveNodeWorkerScript(): string | null {
  const candidates = [
    join(__dirname, "node-worker.js"),
    join(__dirname, "..", "dist", "node-worker.js"),
    join(__dirname, "node-worker.ts"),
    join(__dirname, "..", "src", "node-worker.ts"),
  ];
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  return null;
}

export function isProcessRunning(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

export interface StartDaemonOptions {
  coordinator: string;
  roomId: string;
  token: string;
  cpuLimit?: string | number;
  memoryLimit?: string | number;
  gpu?: boolean;
  foreground?: boolean;
}

export function startDaemonProcess(options: StartDaemonOptions): { pid?: number; foreground: boolean } {
  const nativeBin = resolveDaemonBinary();
  const nodeWorker = resolveNodeWorkerScript();
  const home = getHomeDir();

  const useNodeWorker = !nativeBin;
  const bin = useNodeWorker ? process.execPath : nativeBin;
  const initialArgs = useNodeWorker && nodeWorker ? [nodeWorker] : [];

  const args = [
    ...initialArgs,
    "--coordinator",
    options.coordinator,
    "--room-id",
    options.roomId,
    "--token",
    options.token,
    "--state-dir",
    join(home, "state"),
    "--work-dir",
    join(home, "work"),
  ];

  if (options.cpuLimit !== undefined) {
    args.push("--cpu-limit", String(options.cpuLimit));
  }
  if (options.memoryLimit !== undefined) {
    args.push("--memory-limit", String(options.memoryLimit));
  }
  if (options.gpu === true) {
    args.push("--gpu");
  }

  if (options.foreground === true) {
    const child = spawn(bin, args, { stdio: "inherit" });
    child.on("exit", (code) => process.exit(code ?? 0));
    return { pid: child.pid, foreground: true };
  }

  const logFd = openSync(logPath(), "a");
  const child = spawn(bin, args, {
    detached: true,
    stdio: ["ignore", logFd, logFd],
  });
  child.on("error", (err) => {
    console.error(`Failed to spawn daemon process (${bin}): ${err.message}`);
  });
  child.unref();
  closeSync(logFd);

  if (child.pid) {
    writeFileSync(pidPath(), String(child.pid), "utf8");
  }
  return { pid: child.pid, foreground: false };
}

export function stopDaemonProcess(): { stopped: boolean; pid?: number } {
  const pPath = pidPath();
  if (!existsSync(pPath)) {
    return { stopped: false };
  }
  try {
    const pid = Number.parseInt(readFileSync(pPath, "utf8").trim(), 10);
    if (Number.isFinite(pid) && isProcessRunning(pid)) {
      try {
        process.kill(pid, "SIGTERM");
      } catch {
        // ignore
      }
      rmSync(pPath, { force: true });
      return { stopped: true, pid };
    }
  } catch {
    // ignore
  }
  rmSync(pPath, { force: true });
  return { stopped: false };
}
